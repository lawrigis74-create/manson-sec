// backend/models/Advance.js
const mongoose = require('mongoose');

const advanceSchema = new mongoose.Schema({
  staff: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  amount: { type: Number, required: true },
  reason: { type: String },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected'], 
    default: 'pending' 
  },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  dateRequested: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Advance', advanceSchema);