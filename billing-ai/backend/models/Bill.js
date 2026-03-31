const mongoose = require('mongoose');

const billSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  billNo:     { type: String, unique: true },
  clientName: { type: String, required: true },
  clientEmail:{ type: String },
  clientPhone:{ type: String },
  items: [{
    description: { type: String, required: true },
    quantity:    { type: Number, required: true },
    rate:        { type: Number, required: true },
    amount:      { type: Number, required: true },
  }],
  subtotal:   { type: Number, required: true },
  taxRate:    { type: Number, default: 18 },
  taxAmount:  { type: Number, default: 0 },
  discount:   { type: Number, default: 0 },
  total:      { type: Number, required: true },
  status:     { type: String, enum: ['draft','sent','paid','overdue'], default: 'draft' },
  dueDate:    { type: Date },
  notes:      { type: String },
  aiSummary:  { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Bill', billSchema);
