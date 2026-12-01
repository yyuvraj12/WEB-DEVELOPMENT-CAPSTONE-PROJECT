require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Question = require('./models/Question');
const Exam = require('./models/Exam');
const Attempt = require('./models/Attempt');

const seedData = async () => {
  await connectDB();

  await Promise.all([
    Attempt.deleteMany({}),
    Exam.deleteMany({}),
    Question.deleteMany({}),
    User.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Dr. Ananya Sharma',
    email: 'admin@examportal.edu',
    password: 'password123',
    role: 'admin',
    department: 'Administration',
  });

  const teacher1 = await User.create({
    name: 'Prof. Vikram Mehta',
    email: 'teacher@examportal.edu',
    password: 'password123',
    role: 'teacher',
    department: 'Computer Science',
  });

  const student1 = await User.create({
    name: 'Aarav Patel',
    email: 'student@examportal.edu',
    password: 'password123',
    role: 'student',
    department: 'Computer Science',
  });

  const student2 = await User.create({
    name: 'Priya Nair',
    email: 'priya@examportal.edu',
    password: 'password123',
    role: 'student',
    department: 'Computer Science',
  });

  const student3 = await User.create({
    name: 'Rohan Verma',
    email: 'rohan@examportal.edu',
    password: 'password123',
    role: 'student',
    department: 'Information Technology',
  });

  const questionsData = [
    // Web Development / MERN
    {
      text: 'Which HTTP status code indicates that a resource was successfully created on the server?',
      options: ['200 OK', '201 Created', '204 No Content', '400 Bad Request'],
      correctOptionIndex: 1,
      subject: 'Web Development',
      difficulty: 'easy',
      marks: 2,
      explanation: '201 Created indicates the request succeeded and a new resource was created.',
      createdBy: teacher1._id,
    },
    {
      text: 'In Express.js, what is the purpose of middleware functions?',
      options: [
        'To compile React JSX into HTML',
        'To execute code, modify req/res objects, and pass control with next()',
        'To replace MongoDB schemas',
        'To bundle CSS files for production',
      ],
      correctOptionIndex: 1,
      subject: 'Web Development',
      difficulty: 'easy',
      marks: 2,
      explanation: 'Express middleware sits in the request-response cycle and calls next() to pass control.',
      createdBy: teacher1._id,
    },
    {
      text: 'Which React hook is best suited for sharing global authentication state without prop drilling?',
      options: ['useRef', 'useMemo', 'useContext', 'useLayoutEffect'],
      correctOptionIndex: 2,
      subject: 'Web Development',
      difficulty: 'medium',
      marks: 2,
      explanation: 'useContext consumes a React Context, making auth state accessible across the component tree.',
      createdBy: teacher1._id,
    },
    {
      text: 'Why is bcrypt preferred over plain SHA-256 for storing user passwords?',
      options: [
        'bcrypt is reversible so admins can recover passwords',
        'bcrypt uses a built-in salt and adaptive work factor to slow brute-force attacks',
        'SHA-256 cannot hash strings longer than 16 characters',
        'bcrypt compresses passwords to save MongoDB storage',
      ],
      correctOptionIndex: 1,
      subject: 'Web Development',
      difficulty: 'medium',
      marks: 2,
      explanation: 'bcrypt automatically salts passwords and uses a configurable cost factor.',
      createdBy: teacher1._id,
    },
    {
      text: 'In MongoDB aggregation pipelines, which stage groups documents by a specified key and computes accumulators like $avg and $max?',
      options: ['$match', '$unwind', '$group', '$project'],
      correctOptionIndex: 2,
      subject: 'Database Systems',
      difficulty: 'medium',
      marks: 2,
      explanation: '$group aggregates documents by _id and computes accumulator expressions.',
      createdBy: teacher1._id,
    },
    // Database Systems
    {
      text: 'What does a unique compound index { exam: 1, student: 1 } enforce in MongoDB?',
      options: [
        'Each student can only take one exam across the entire system',
        'A student can have at most one Attempt document per exam',
        'Exams are sorted alphabetically by student name',
        'Questions are automatically shuffled by MongoDB',
      ],
      correctOptionIndex: 1,
      subject: 'Database Systems',
      difficulty: 'hard',
      marks: 3,
      explanation: 'A unique compound index guarantees uniqueness for the (exam, student) pair.',
      createdBy: teacher1._id,
    },
    {
      text: 'Which Mongoose option ensures createdAt and updatedAt fields are managed automatically?',
      options: ['{ autoIndex: true }', '{ timestamps: true }', '{ strict: false }', '{ versionKey: true }'],
      correctOptionIndex: 1,
      subject: 'Database Systems',
      difficulty: 'easy',
      marks: 2,
      explanation: 'Setting { timestamps: true } in a Mongoose schema adds createdAt and updatedAt.',
      createdBy: teacher1._id,
    },
    {
      text: 'In JWT authentication, where should the token be sent on protected API requests?',
      options: [
        'In the Authorization: Bearer <token> header',
        'Inside the MongoDB connection string',
        'As a CSS custom property',
        'Inside the URL hash fragment',
      ],
      correctOptionIndex: 0,
      subject: 'Web Development',
      difficulty: 'easy',
      marks: 2,
      explanation: 'Standard REST APIs transmit JWTs via the Authorization Bearer header.',
      createdBy: teacher1._id,
    },
    // Data Structures
    {
      text: 'What is the worst-case time complexity of Fisher-Yates shuffle on an array of n elements?',
      options: ['O(n^2)', 'O(n log n)', 'O(n)', 'O(log n)'],
      correctOptionIndex: 2,
      subject: 'Algorithms',
      difficulty: 'medium',
      marks: 3,
      explanation: 'Fisher-Yates swaps each element once in a single pass, taking O(n) time.',
      createdBy: teacher1._id,
    },
    {
      text: 'Which data structure provides O(1) average-case lookup by key?',
      options: ['Linked List', 'Hash Map', 'Binary Search Tree', 'Stack'],
      correctOptionIndex: 1,
      subject: 'Algorithms',
      difficulty: 'easy',
      marks: 2,
      explanation: 'Hash maps compute a hash index to achieve O(1) average lookup.',
      createdBy: teacher1._id,
    },
  ];

  const questions = await Question.insertMany(questionsData);

  const mernQuestions = questions.slice(0, 5);
  const mernTotalMarks = mernQuestions.reduce((s, q) => s + q.marks, 0); // 10

  const csQuestions = questions.slice(5, 10);
  const csTotalMarks = csQuestions.reduce((s, q) => s + q.marks, 0); // 12

  const exam1 = await Exam.create({
    title: 'MERN Stack & REST APIs Midterm',
    description: 'Covers Express middleware, React Context, JWT auth, bcrypt, and MongoDB aggregation.',
    subject: 'Web Development',
    durationMinutes: 15,
    totalMarks: mernTotalMarks,
    passingMarks: 6,
    questions: mernQuestions.map((q) => q._id),
    shuffleQuestions: true,
    isPublished: true,
    createdBy: teacher1._id,
  });

  const exam2 = await Exam.create({
    title: 'Databases & Algorithms Assessment',
    description: 'Timed assessment on MongoDB indexing, Mongoose schemas, and algorithmic complexity.',
    subject: 'Algorithms',
    durationMinutes: 20,
    totalMarks: csTotalMarks,
    passingMarks: 7,
    questions: csQuestions.map((q) => q._id),
    shuffleQuestions: true,
    isPublished: true,
    createdBy: teacher1._id,
  });

  // Seed submitted attempts for exam1 so analytics & history have rich data
  const buildEvaluatedAnswers = (qList, pickedIndices) =>
    qList.map((q, idx) => {
      const selected = pickedIndices[idx];
      const isCorrect = selected === q.correctOptionIndex;
      return {
        question: q._id,
        selectedOptionIndex: selected,
        isCorrect,
        marksAwarded: isCorrect ? q.marks : 0,
      };
    });

  // Student 1 (Aarav) already completed exam1 (passed 8/10), but has NOT attempted exam2 yet!
  const s1Answers = buildEvaluatedAnswers(mernQuestions, [1, 1, 2, 0, 2]);
  const s1Score = s1Answers.reduce((s, a) => s + a.marksAwarded, 0);
  await Attempt.create({
    exam: exam1._id,
    student: student1._id,
    questionOrder: mernQuestions.map((q) => q._id),
    answers: s1Answers,
    score: s1Score,
    totalMarks: mernTotalMarks,
    percentage: (s1Score / mernTotalMarks) * 100,
    passed: s1Score >= exam1.passingMarks,
    status: 'submitted',
    startedAt: new Date(Date.now() - 3600 * 1000),
    expiresAt: new Date(Date.now() - 2700 * 1000),
    submittedAt: new Date(Date.now() - 3000 * 1000),
  });

  // Student 2 (Priya) scored 10/10 on exam1
  const s2Answers = buildEvaluatedAnswers(mernQuestions, [1, 1, 2, 1, 2]);
  const s2Score = s2Answers.reduce((s, a) => s + a.marksAwarded, 0);
  await Attempt.create({
    exam: exam1._id,
    student: student2._id,
    questionOrder: [...mernQuestions].reverse().map((q) => q._id),
    answers: s2Answers,
    score: s2Score,
    totalMarks: mernTotalMarks,
    percentage: (s2Score / mernTotalMarks) * 100,
    passed: s2Score >= exam1.passingMarks,
    status: 'submitted',
    startedAt: new Date(Date.now() - 7200 * 1000),
    expiresAt: new Date(Date.now() - 6300 * 1000),
    submittedAt: new Date(Date.now() - 6500 * 1000),
  });

  // Student 3 (Rohan) scored 4/10 on exam1 (failed)
  const s3Answers = buildEvaluatedAnswers(mernQuestions, [1, 0, 2, 0, 0]);
  const s3Score = s3Answers.reduce((s, a) => s + a.marksAwarded, 0);
  await Attempt.create({
    exam: exam1._id,
    student: student3._id,
    questionOrder: mernQuestions.map((q) => q._id),
    answers: s3Answers,
    score: s3Score,
    totalMarks: mernTotalMarks,
    percentage: (s3Score / mernTotalMarks) * 100,
    passed: s3Score >= exam1.passingMarks,
    status: 'submitted',
    startedAt: new Date(Date.now() - 5400 * 1000),
    expiresAt: new Date(Date.now() - 4500 * 1000),
    submittedAt: new Date(Date.now() - 4600 * 1000),
  });

  console.log('Seeded ExamPortal database successfully!');
  console.log('Demo Accounts (password: password123):');
  console.log(`  Admin:   ${admin.email}`);
  console.log(`  Teacher: ${teacher1.email}`);
  console.log(`  Student: ${student1.email}`);
  await mongoose.disconnect();
};

seedData().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
