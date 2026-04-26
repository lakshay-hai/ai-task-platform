const router = require('express').Router();
const { createClient } = require('redis');
const Task = require('../models/Task');
const auth = require('../middleware/auth');

let redisClient;
(async () => {
  redisClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
  redisClient.on('error', err => console.error('Redis error:', err));
  await redisClient.connect();
})();

// Create task
router.post('/', auth, async (req, res) => {
  try {
    const { title, inputText, operation } = req.body;
    if (!title || !inputText || !operation)
      return res.status(400).json({ error: 'All fields required' });

    const task = await Task.create({
      user: req.userId, title, inputText, operation, status: 'pending'
    });

    // Push job to Redis queue
    await redisClient.lPush('task_queue', JSON.stringify({
      taskId: task._id.toString(),
      inputText,
      operation
    }));

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all tasks for user
router.get('/', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .select('-__v');
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single task
router.get('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
