const express = require('express');
const Question = require('../models/Question');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('teacher', 'admin'));

// GET /api/questions
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.subject) filter.subject = new RegExp(req.query.subject.trim(), 'i');
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;
    if (req.query.search) filter.text = new RegExp(req.query.search.trim(), 'i');

    const questions = await Question.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ questions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/questions
router.post('/', async (req, res) => {
  try {
    const { text, options, correctOptionIndex, subject, difficulty, marks, explanation } = req.body;
    const question = await Question.create({
      text,
      options,
      correctOptionIndex: Number(correctOptionIndex),
      subject,
      difficulty: difficulty || 'medium',
      marks: Number(marks) || 1,
      explanation: explanation || '',
      createdBy: req.user._id,
    });
    const populated = await question.populate('createdBy', 'name email role');
    res.status(201).json({ question: populated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/questions/:id
router.put('/:id', async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });

    if (req.user.role !== 'admin' && String(question.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the creator or an admin can edit this question' });
    }

    const fields = ['text', 'options', 'correctOptionIndex', 'subject', 'difficulty', 'marks', 'explanation'];
    for (const key of fields) {
      if (req.body[key] !== undefined) question[key] = req.body[key];
    }

    await question.save();
    const populated = await question.populate('createdBy', 'name email role');
    res.json({ question: populated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/questions/:id
router.delete('/:id', async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });

    if (req.user.role !== 'admin' && String(question.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the creator or an admin can delete this question' });
    }

    await question.deleteOne();
    res.json({ message: 'Question deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
