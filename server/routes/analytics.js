const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Question = require('../models/Question');
const Exam = require('../models/Exam');
const Attempt = require('../models/Attempt');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('teacher', 'admin'));

// GET /api/analytics/overview
router.get('/overview', async (req, res) => {
  try {
    const [studentCount, teacherCount, questionCount, examCount, submittedCount] =
      await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'teacher' }),
        Question.countDocuments(),
        Exam.countDocuments(),
        Attempt.countDocuments({ status: 'submitted' }),
      ]);

    const examStats = await Attempt.aggregate([
      { $match: { status: 'submitted' } },
      {
        $group: {
          _id: '$exam',
          totalAttempts: { $sum: 1 },
          averageScore: { $avg: '$score' },
          highestScore: { $max: '$score' },
          lowestScore: { $min: '$score' },
          averagePercentage: { $avg: '$percentage' },
          passedCount: { $sum: { $cond: ['$passed', 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'exams',
          localField: '_id',
          foreignField: '_id',
          as: 'examInfo',
        },
      },
      { $unwind: '$examInfo' },
      {
        $project: {
          examId: '$_id',
          title: '$examInfo.title',
          subject: '$examInfo.subject',
          totalMarks: '$examInfo.totalMarks',
          passingMarks: '$examInfo.passingMarks',
          totalAttempts: 1,
          averageScore: { $round: ['$averageScore', 2] },
          highestScore: 1,
          lowestScore: 1,
          averagePercentage: { $round: ['$averagePercentage', 2] },
          passedCount: 1,
          passPercentage: {
            $round: [
              { $multiply: [{ $divide: ['$passedCount', '$totalAttempts'] }, 100] },
              2,
            ],
          },
        },
      },
      { $sort: { totalAttempts: -1 } },
    ]);

    res.json({
      counts: {
        students: studentCount,
        teachers: teacherCount,
        questions: questionCount,
        exams: examCount,
        submittedAttempts: submittedCount,
      },
      examStats,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/analytics/exam/:examId
router.get('/exam/:examId', async (req, res) => {
  try {
    const { examId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return res.status(400).json({ message: 'Invalid exam ID' });
    }

    const exam = await Exam.findById(examId).lean();
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    const objectExamId = new mongoose.Types.ObjectId(examId);

    const [summaryResult, questionAccuracy, attempts] = await Promise.all([
      Attempt.aggregate([
        { $match: { exam: objectExamId, status: 'submitted' } },
        {
          $group: {
            _id: '$exam',
            totalAttempts: { $sum: 1 },
            averageScore: { $avg: '$score' },
            highestScore: { $max: '$score' },
            lowestScore: { $min: '$score' },
            averagePercentage: { $avg: '$percentage' },
            passedCount: { $sum: { $cond: ['$passed', 1, 0] } },
          },
        },
        {
          $project: {
            _id: 0,
            totalAttempts: 1,
            averageScore: { $round: ['$averageScore', 2] },
            highestScore: 1,
            lowestScore: 1,
            averagePercentage: { $round: ['$averagePercentage', 2] },
            passedCount: 1,
            passPercentage: {
              $round: [
                { $multiply: [{ $divide: ['$passedCount', '$totalAttempts'] }, 100] },
                2,
              ],
            },
          },
        },
      ]),
      Attempt.aggregate([
        { $match: { exam: objectExamId, status: 'submitted' } },
        { $unwind: '$answers' },
        {
          $group: {
            _id: '$answers.question',
            attempts: { $sum: 1 },
            correctCount: { $sum: { $cond: ['$answers.isCorrect', 1, 0] } },
          },
        },
        {
          $lookup: {
            from: 'questions',
            localField: '_id',
            foreignField: '_id',
            as: 'questionInfo',
          },
        },
        { $unwind: '$questionInfo' },
        {
          $project: {
            questionId: '$_id',
            text: '$questionInfo.text',
            difficulty: '$questionInfo.difficulty',
            marks: '$questionInfo.marks',
            attempts: 1,
            correctCount: 1,
            accuracyPercentage: {
              $round: [
                { $multiply: [{ $divide: ['$correctCount', '$attempts'] }, 100] },
                2,
              ],
            },
          },
        },
        { $sort: { accuracyPercentage: 1 } },
      ]),
      Attempt.find({ exam: objectExamId, status: 'submitted' })
        .populate('student', 'name email department')
        .sort({ score: -1, submittedAt: 1 })
        .lean(),
    ]);

    const summary = summaryResult[0] || {
      totalAttempts: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      averagePercentage: 0,
      passedCount: 0,
      passPercentage: 0,
    };

    res.json({
      exam: {
        _id: exam._id,
        title: exam.title,
        subject: exam.subject,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
      },
      summary,
      questionAccuracy,
      attempts,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
