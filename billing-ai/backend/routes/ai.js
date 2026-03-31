const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const Expense = require('../models/Expense');
const Bill = require('../models/Bill');
const mongoose = require('mongoose');

// Groq API call helper
const groqChat = async (messages) => {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages,
      max_tokens: 1024,
      temperature: 0.7
    })
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices[0].message.content;
};

// AI Chat — full context-aware assistant
router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    const uid = new mongoose.Types.ObjectId(req.user.id);

    // Fetch live user data
    const [expenseSummary, billSummary, categoryBreakdown, recentExpenses] = await Promise.all([
      Expense.aggregate([
        { $match: { user: uid } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]),
      Bill.aggregate([
        { $match: { user: uid } },
        { $group: { _id: '$status', total: { $sum: '$total' }, count: { $sum: 1 } } }
      ]),
      Expense.aggregate([
        { $match: { user: uid } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } }, { $limit: 5 }
      ]),
      Expense.find({ user: uid }).sort({ date: -1 }).limit(10)
    ]);

    const systemPrompt = `You are SmartFinance AI — an intelligent financial assistant integrated into a Billing & Expense Manager app.

LIVE USER DATA:
- Total Expenses: Rs.${expenseSummary[0]?.total?.toLocaleString('en-IN') || 0} (${expenseSummary[0]?.count || 0} transactions)
- Top Categories: ${categoryBreakdown.map(c => `${c._id}: Rs.${c.total.toLocaleString('en-IN')}`).join(', ') || 'No data yet'}
- Recent Expenses: ${recentExpenses.map(e => `${e.title} - Rs.${e.amount} (${e.category})`).join(', ') || 'No expenses yet'}
- Bills: ${billSummary.map(b => `${b._id}: ${b.count} bills worth Rs.${b.total.toLocaleString('en-IN')}`).join(', ') || 'No bills yet'}

You can help users with:
1. Analyzing spending patterns and anomalies
2. Budget recommendations and savings tips
3. Category-wise expense breakdown analysis
4. Bill management advice
5. Tax saving suggestions (Indian context)
6. Smart financial planning

Always respond in a friendly, concise way. Use Rs. for currency. Give actionable advice.`;

    // Build messages array for Groq (OpenAI format)
    const messages = [
      { role: 'system', content: systemPrompt },
      // Add chat history
      ...history.slice(-10).map(h => ({
        role: h.role === 'assistant' ? 'assistant' : 'user',
        content: h.content
      })),
      { role: 'user', content: message }
    ];

    const reply = await groqChat(messages);
    res.json({ reply });
  } catch(e) {
    console.error('Groq error:', e);
    res.status(500).json({ message: 'AI error', error: e.message });
  }
});

// AI auto-categorize expense
router.post('/categorize', authMiddleware, async (req, res) => {
  try {
    const { title, amount, description } = req.body;

    const messages = [
      {
        role: 'system',
        content: 'You are a financial categorization assistant. Always respond with valid JSON only. No markdown, no backticks, no explanation.'
      },
      {
        role: 'user',
        content: `Categorize this expense:
Title: "${title}"
Amount: Rs.${amount}
Description: "${description || 'N/A'}"

Available categories: Food & Dining, Transport, Shopping, Entertainment, Health, Utilities, Education, Travel, Salary, Other

Respond with this exact JSON format:
{"category": "category name here", "insight": "one short helpful sentence about this expense", "tags": ["tag1", "tag2"]}`
      }
    ];

    const text = await groqChat(messages);
    const clean = text.replace(/```json|```/g, '').trim();
    const data = JSON.parse(clean);
    res.json(data);
  } catch(e) {
    console.error('Categorize error:', e);
    res.status(500).json({ category: 'Other', insight: 'Could not analyze', tags: [] });
  }
});

// AI bill summary
router.post('/bill-summary', authMiddleware, async (req, res) => {
  try {
    const { clientName, items, total } = req.body;
    const itemList = items.map(i => `${i.description} x${i.quantity} @ Rs.${i.rate}`).join(', ');

    const messages = [
      { role: 'system', content: 'You are a professional invoice assistant. Write concise, professional invoice summaries.' },
      { role: 'user', content: `Write a 1-sentence professional summary for this invoice:
Client: ${clientName}
Items: ${itemList}
Total: Rs.${total}
Keep it under 20 words. No quotes in response.` }
    ];

    const summary = await groqChat(messages);
    res.json({ summary: summary.trim() });
  } catch(e) {
    console.error('Bill summary error:', e);
    res.status(500).json({ message: 'AI summary failed', error: e.message });
  }
});

// AI monthly spending analysis
router.post('/analyze', authMiddleware, async (req, res) => {
  try {
    const uid = new mongoose.Types.ObjectId(req.user.id);
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [monthData, categoryData] = await Promise.all([
      Expense.aggregate([
        { $match: { user: uid, date: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]),
      Expense.aggregate([
        { $match: { user: uid, date: { $gte: monthStart } } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } }
      ])
    ]);

    const messages = [
      { role: 'system', content: 'You are a personal finance advisor for Indian users. Give practical, actionable advice.' },
      { role: 'user', content: `Analyze this monthly spending and give exactly 3 savings tips:
Total spent: Rs.${monthData[0]?.total || 0} in ${monthData[0]?.count || 0} transactions
Categories: ${categoryData.map(c => `${c._id}: Rs.${c.total}`).join(', ') || 'No data yet'}

Format: 3 bullet points starting with •
Each tip must be under 15 words. Focus on Indian context.` }
    ];

    const analysis = await groqChat(messages);
    res.json({ analysis });
  } catch(e) {
    console.error('Analysis error:', e);
    res.status(500).json({ message: 'AI analysis failed', error: e.message });
  }
});

module.exports = router;
