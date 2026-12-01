const express = require('express');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const shuffleArray = (items) => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const evaluateAttemptOnServer = async (attempt, exam, submittedAnswers = []) => {
  const answerMap = new Map(
    submittedAnswers.map((item) => [String(item.questionId), item.selectedOptionIndex])
  );

  const questions = await Question.find({ _id: { $in: attempt.questionOrder } }).lean();
  const questionMap = new Map(questions.map((q) => [String(q._id), q]));

  let score = 0;
  const evaluatedAnswers = attempt.questionOrder.map((qId) => {
    const q = questionMap.get(String(qId));
    const rawSelection = answerMap.get(String(qId));
    const selectedOptionIndex =
      typeof rawSelection === 'number' && rawSelection >= 0 && rawSelection <= 3
        ? rawSelection
        : null;

    const isCorrect = Boolean(q && selectedOptionIndex !== null && selectedOptionIndex === q.correctOptionIndex);
    const marksAwarded = isCorrect ? q.marks || 1 : 0;
    score += marksAwarded;

    return {
      question: qId,
      selectedOptionIndex,
      isCorrect,
      marksAwarded,
    };
  });

  const totalMarks = attempt.totalMarks || exam.totalMarks || 1;
  const percentage = Math.round((score / totalMarks) * 10000) / 100;
  const passed = score >= exam.passingMarks;

  attempt.answers = evaluatedAnswers;
  attempt.score = score;
  attempt.percentage = percentage;
  attempt.passed = passed;
  attempt.status = 'submitted';
  attempt.submittedAt = new Date();

  await attempt.save();
  return attempt;
};

// POST /api/attempts/start/:examId
router.post('/start/:examId', protect, authorize('student'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId);
    if (!exam || !exam.isPublished) {
      return res.status(404).json({ message: 'Exam not found or not published' });
    }

    let attempt = await Attempt.findOne({ exam: exam._id, student: req.user._id });

    if (attempt) {
      if (attempt.status === 'submitted') {
        return res.status(409).json({
          message: 'You have already submitted this exam',
          attemptId: attempt._id,
        });
      }

      // If in-progress attempt expired while away, finalize it on server
      if (Date.now() > attempt.expiresAt.getTime()) {
        await evaluateAttemptOnServer(attempt, exam, []);
        return res.status(409).json({
          message: 'Exam time has expired and your attempt was finalized',
          attemptId: attempt._id,
        });
      }
    } else {
      const orderedIds = exam.shuffleQuestions
        ? shuffleArray(exam.questions)
        : [...exam.questions];

      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + exam.durationMinutes * 60 * 1000);

      attempt = await Attempt.create({
        exam: exam._id,
        student: req.user._id,
        questionOrder: orderedIds,
        totalMarks: exam.totalMarks,
        startedAt,
        expiresAt,
      });
    }

    // Fetch questions in the student's specific randomized order WITHOUT correct answers
    const questions = await Question.find({ _id: { $in: attempt.questionOrder } })
      .select('_id text options subject difficulty marks')
      .lean();
    const qMap = new Map(questions.map((q) => [String(q._id), q]));
    const orderedQuestions = attempt.questionOrder
      .map((id) => qMap.get(String(id)))
      .filter(Boolean);

    res.json({
      attempt: {
        _id: attempt._id,
        exam: {
          _id: exam._id,
          title: exam.title,
          subject: exam.subject,
          durationMinutes: exam.durationMinutes,
          totalMarks: exam.totalMarks,
          passingMarks: exam.passingMarks,
          shuffleQuestions: exam.shuffleQuestions,
        },
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        status: attempt.status,
      },
      questions: orderedQuestions,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/attempts/:attemptId/submit
router.post('/:attemptId/submit', protect, authorize('student'), async (req, res) => {
  try {
    const attempt = await Attempt.findById(req.params.attemptId);
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });

    if (String(attempt.student) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only submit your own attempt' });
    }

    if (attempt.status === 'submitted') {
      return res.status(409).json({
        message: 'Answers can only be submitted once',
        attemptId: attempt._id,
      });
    }

    const exam = await Exam.findById(attempt.exam);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    // Allow a 15-second grace period for auto-submit network latency
    const graceDeadline = attempt.expiresAt.getTime() + 15000;
    const isLate = Date.now() > graceDeadline;

    const submittedAnswers = Array.isArray(req.body.answers) ? req.body.answers : [];
    await evaluateAttemptOnServer(attempt, exam, submittedAnswers);

    res.json({
      message: isLate
        ? 'Time expired; submitted answers evaluated'
        : 'Exam submitted and evaluated successfully',
      attemptId: attempt._id,
      score: attempt.score,
      totalMarks: attempt.totalMarks,
      percentage: attempt.percentage,
      passed: attempt.passed,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/attempts/my
router.get('/my', protect, authorize('student'), async (req, res) => {
  try {
    const attempts = await Attempt.find({ student: req.user._id })
      .populate('exam', 'title subject durationMinutes totalMarks passingMarks')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ attempts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/attempts/:attemptId
router.get('/:attemptId', protect, async (req, res) => {
  try {
    const attempt = await Attempt.findById(req.params.attemptId)
      .populate('exam', 'title description subject durationMinutes totalMarks passingMarks')
      .populate('student', 'name email department')
      .populate('answers.question', 'text options correctOptionIndex explanation marks subject difficulty')
      .lean();

    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });

    const isOwner = String(attempt.student._id) === String(req.user._id);
    const isStaff = ['teacher', 'admin'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({ message: 'Not authorized to view this result' });
    }

    if (attempt.status !== 'submitted') {
      return res.status(400).json({ message: 'This attempt has not been submitted yet' });
    }

    res.json({ attempt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
