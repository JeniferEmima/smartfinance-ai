const router = require('express').Router();
const Expense = require('../models/Expense');
const Bill = require('../models/Bill');
const { authMiddleware } = require('../middleware/auth');
const mongoose = require('mongoose');

router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const uid = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth()-1, 1);
    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [totalExpenses, monthExpenses, prevMonthExpenses, categoryBreakdown, recentExpenses,
           totalBills, paidBills, pendingBills, overdueCount, monthlyTrend] = await Promise.all([
      Expense.aggregate([{ $match: { user: uid } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { user: uid, date: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { user: uid, date: { $gte: prevMonthStart, $lte: prevMonthEnd } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { user: uid } }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }, { $limit: 6 }]),
      Expense.find({ user: uid }).sort({ date: -1 }).limit(5),
      Bill.countDocuments({ user: uid }),
      Bill.aggregate([{ $match: { user: uid, status: 'paid' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Bill.countDocuments({ user: uid, status: { $in: ['draft','sent'] } }),
      Bill.countDocuments({ user: uid, status: 'overdue' }),
      Expense.aggregate([
        { $match: { user: uid, date: { $gte: new Date(now.getFullYear(), now.getMonth()-5, 1) } } },
        { $group: { _id: { year: { $year: '$date' }, month: { $month: '$date' } }, total: { $sum: '$amount' } } },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);

    const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    res.json({
      totalExpenses: totalExpenses[0]?.total || 0,
      monthExpenses: monthExpenses[0]?.total || 0,
      prevMonthExpenses: prevMonthExpenses[0]?.total || 0,
      categoryBreakdown,
      recentExpenses,
      totalBills,
      paidBillsTotal: paidBills[0]?.total || 0,
      pendingBills,
      overdueCount,
      monthlyTrend: monthlyTrend.map(m => ({ month: MONTHS[m._id.month-1], total: m.total }))
    });
  } catch(e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
