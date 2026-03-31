const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth');

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', icon: '🍽️', color: '#f59e0b' },
  { name: 'Transport',     icon: '🚗', color: '#3b82f6' },
  { name: 'Shopping',      icon: '🛍️', color: '#8b5cf6' },
  { name: 'Entertainment', icon: '🎬', color: '#ec4899' },
  { name: 'Health',        icon: '💊', color: '#10b981' },
  { name: 'Utilities',     icon: '💡', color: '#f97316' },
  { name: 'Education',     icon: '📚', color: '#06b6d4' },
  { name: 'Travel',        icon: '✈️', color: '#6366f1' },
  { name: 'Salary',        icon: '💰', color: '#22c55e' },
  { name: 'Other',         icon: '📦', color: '#6b7280' },
];

router.get('/', authMiddleware, (req, res) => {
  res.json(DEFAULT_CATEGORIES);
});

module.exports = router;
