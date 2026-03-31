const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:       { type: String, required: true },
  amount:      { type: Number, required: true },
  category:    { type: String, required: true },
  date:        { type: Date, default: Date.now },
  description: { type: String },
  paymentMode: { type: String, enum: ['cash','card','upi','netbanking','other'], default: 'upi' },
  tags:        [{ type: String }],
  isRecurring: { type: Boolean, default: false },
  aiCategory:  { type: String },
  aiInsight:   { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Expense', expenseSchema);
