const express = require('express');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/exams
router.get('/', protect, async (req, res) => {
  try {
    const isStaff = ['teacher', 'admin'].includes(req.user.role);
    const filter = isStaff ? {} : { isPublished: true };

    const exams = await Exam.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    if (!isStaff) {
      const myAttempts = await Attempt.find({ student: req.user._id }).lean();
      const attemptByExam = new Map(myAttempts.map((a) => [String(a.exam), a]));

      const enriched = exams.map((exam) => {
        const attempt = attemptByExam.get(String(exam._id));
        return {
          ...exam,
          questionCount: exam.questions.length,
          questions: undefined,
          myAttempt: attempt
            ? {
                _id: attempt._id,
                status: attempt.status,
                score: attempt.score,
                totalMarks: attempt.totalMarks,
                percentage: attempt.percentage,
                passed: attempt.passed,
                submittedAt: attempt.submittedAt,
                expiresAt: attempt.expiresAt,
              }
            : null,
        };
      });
      return res.json({ exams: enriched });
    }

    const attemptCounts = await Attempt.aggregate([
      { $match: { status: 'submitted' } },
      { $group: { _id: '$exam', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(attemptCounts.map((c) => [String(c._id), c.count]));

    const enriched = exams.map((exam) => ({
      ...exam,
      questionCount: exam.questions.length,
      attemptCount: countMap.get(String(exam._id)) || 0,
    }));

    res.json({ exams: enriched });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/exams/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const isStaff = ['teacher', 'admin'].includes(req.user.role);
    const query = Exam.findById(req.params.id).populate('createdBy', 'name email');
    if (isStaff) {
      query.populate('questions');
    }
    const exam = await query.lean();
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    if (!isStaff && !exam.isPublished) {
      return res.status(403).json({ message: 'This exam is not published' });
    }

    res.json({
      exam: {
        ...exam,
        questionCount: exam.questions.length,
        questions: isStaff ? exam.questions : undefined,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/exams
router.post('/', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const {
      title,
      description,
      subject,
      durationMinutes,
      passingMarks,
      questions,
      shuffleQuestions,
      isPublished,
    } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Select at least one question for the exam' });
    }

    const questionDocs = await Question.find({ _id: { $in: questions } });
    if (questionDocs.length !== questions.length) {
      return res.status(400).json({ message: 'One or more selected questions do not exist' });
    }

    const totalMarks = questionDocs.reduce((sum, q) => sum + (q.marks || 1), 0);
    const parsedPassing = Number(passingMarks);
    if (Number.isNaN(parsedPassing) || parsedPassing < 0 || parsedPassing > totalMarks) {
      return res.status(400).json({
        message: `Passing marks must be between 0 and total marks (${totalMarks})`,
      });
    }

    const exam = await Exam.create({
      title,
      description: description || '',
      subject,
      durationMinutes: Number(durationMinutes),
      totalMarks,
      passingMarks: parsedPassing,
      questions,
      shuffleQuestions: shuffleQuestions !== false,
      isPublished: isPublished !== false,
      createdBy: req.user._id,
    });

    res.status(201).json({ exam });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/exams/:id
router.put('/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    if (req.user.role !== 'admin' && String(exam.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the creator or an admin can edit this exam' });
    }

    const {
      title,
      description,
      subject,
      durationMinutes,
      passingMarks,
      questions,
      shuffleQuestions,
      isPublished,
    } = req.body;

    if (title !== undefined) exam.title = title;
    if (description !== undefined) exam.description = description;
    if (subject !== undefined) exam.subject = subject;
    if (durationMinutes !== undefined) exam.durationMinutes = Number(durationMinutes);
    if (typeof shuffleQuestions === 'boolean') exam.shuffleQuestions = shuffleQuestions;
    if (typeof isPublished === 'boolean') exam.isPublished = isPublished;

    if (Array.isArray(questions) && questions.length > 0) {
      const questionDocs = await Question.find({ _id: { $in: questions } });
      if (questionDocs.length !== questions.length) {
        return res.status(400).json({ message: 'One or more selected questions do not exist' });
      }
      exam.questions = questions;
      exam.totalMarks = questionDocs.reduce((sum, q) => sum + (q.marks || 1), 0);
    }

    if (passingMarks !== undefined) {
      const parsedPassing = Number(passingMarks);
      if (parsedPassing < 0 || parsedPassing > exam.totalMarks) {
        return res.status(400).json({
          message: `Passing marks must be between 0 and ${exam.totalMarks}`,
        });
      }
      exam.passingMarks = parsedPassing;
    }

    await exam.save();
    res.json({ exam });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/exams/:id
router.delete('/:id', protect, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    if (req.user.role !== 'admin' && String(exam.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the creator or an admin can delete this exam' });
    }

    await Attempt.deleteMany({ exam: exam._id });
    await exam.deleteOne();
    res.json({ message: 'Exam and associated attempts deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
