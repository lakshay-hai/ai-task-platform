const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:     { type: String, required: true },
  inputText: { type: String, required: true },
  operation: {
    type: String,
    required: true,
    enum: ['uppercase', 'lowercase', 'reverse', 'wordcount']
  },
  status: {
    type: String,
    enum: ['pending', 'running', 'success', 'failed'],
    default: 'pending'
  },
  result: { type: String, default: null },
  logs:   [{ message: String, timestamp: { type: Date, default: Date.now } }]
}, { timestamps: true });

// Indexes for performance
taskSchema.index({ user: 1, createdAt: -1 });
taskSchema.index({ status: 1 });

module.exports = mongoose.model('Task', taskSchema);
