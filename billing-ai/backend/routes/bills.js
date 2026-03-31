const router = require('express').Router();
const Bill = require('../models/Bill');
const { authMiddleware } = require('../middleware/auth');

const genBillNo = () => 'BILL-' + Date.now().toString().slice(-8);

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const q = { user: req.user.id };
    if (status) q.status = status;
    const total = await Bill.countDocuments(q);
    const bills = await Bill.find(q).sort({ createdAt: -1 }).skip((page-1)*limit).limit(+limit);
    res.json({ bills, total, pages: Math.ceil(total/limit) });
  } catch(e) { res.status(500).json({ message: e.message }); }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const bill = await Bill.findOne({ _id: req.params.id, user: req.user.id });
    if (!bill) return res.status(404).json({ message: 'Not found' });
    res.json(bill);
  } catch(e) { res.status(500).json({ message: e.message }); }
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const billNo = genBillNo();
    const { items, taxRate = 18, discount = 0 } = req.body;
    const subtotal = items.reduce((s, i) => s + i.amount, 0);
    const taxAmount = (subtotal * taxRate) / 100;
    const total = subtotal + taxAmount - discount;
    const bill = await new Bill({ ...req.body, user: req.user.id, billNo, subtotal, taxAmount, total }).save();
    res.status(201).json(bill);
  } catch(e) { res.status(500).json({ message: e.message }); }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { items, taxRate = 18, discount = 0 } = req.body;
    if (items) {
      req.body.subtotal = items.reduce((s, i) => s + i.amount, 0);
      req.body.taxAmount = (req.body.subtotal * taxRate) / 100;
      req.body.total = req.body.subtotal + req.body.taxAmount - discount;
    }
    const bill = await Bill.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, req.body, { new: true });
    res.json(bill);
  } catch(e) { res.status(500).json({ message: e.message }); }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await Bill.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ message: 'Deleted' });
  } catch(e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
