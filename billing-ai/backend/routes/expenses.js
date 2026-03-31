const router = require('express').Router();
const Expense = require('../models/Expense');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { category, paymentMode, startDate, endDate, page = 1, limit = 10, search } = req.query;
    const q = { user: req.user.id };
    if (category) q.category = category;
    if (paymentMode) q.paymentMode = paymentMode;
    if (startDate || endDate) q.date = {};
    if (startDate) q.date.$gte = new Date(startDate);
    if (endDate) q.date.$lte = new Date(endDate);
    if (search) q.title = { $regex: search, $options: 'i' };
    const total = await Expense.countDocuments(q);
    const expenses = await Expense.find(q).sort({ date: -1 }).skip((page-1)*limit).limit(+limit);
    res.json({ expenses, total, pages: Math.ceil(total/limit) });
  } catch(e) { res.status(500).json({ message: e.message }); }
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const expense = await new Expense({ ...req.body, user: req.user.id }).save();
    res.status(201).json(expense);
  } catch(e) { res.status(500).json({ message: e.message }); }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const expense = await Expense.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, req.body, { new: true });
    if (!expense) return res.status(404).json({ message: 'Not found' });
    res.json(expense);
  } catch(e) { res.status(500).json({ message: e.message }); }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await Expense.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ message: 'Deleted' });
  } catch(e) { res.status(500).json({ message: e.message }); }
});

// Monthly summary aggregation
router.get('/summary/monthly', authMiddleware, async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const data = await Expense.aggregate([
      { $match: { user: new (require('mongoose')).Types.ObjectId(req.user.id), date: { $gte: new Date(`${year}-01-01`), $lte: new Date(`${year}-12-31`) } } },
      { $group: { _id: { month: { $month: '$date' }, category: '$category' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { '_id.month': 1 } }
    ]);
    res.json(data);
  } catch(e) { res.status(500).json({ message: e.message }); }
});

// Category breakdown
router.get('/summary/category', authMiddleware, async (req, res) => {
  try {
    const data = await Expense.aggregate([
      { $match: { user: new (require('mongoose')).Types.ObjectId(req.user.id) } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);
    res.json(data);
  } catch(e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
