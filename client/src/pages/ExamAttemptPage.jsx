import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';

const formatTime = (totalSeconds) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function ExamAttemptPage() {
  const { examId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submittedRef = useRef(false);

  useEffect(() => {
    const startOrResume = async () => {
      try {
        const data = await apiFetch(`/attempts/start/${examId}`, { method: 'POST' });
        setAttempt(data.attempt);
        setQuestions(data.questions || []);

        const saved = sessionStorage.getItem(`draft_${data.attempt._id}`);
        if (saved) {
          setAnswers(JSON.parse(saved));
        }

        const secs = Math.max(
          0,
          Math.floor((new Date(data.attempt.expiresAt).getTime() - Date.now()) / 1000)
        );
        setRemainingSeconds(secs);
      } catch (err) {
        if (err.status === 409 && err.data?.attemptId) {
          navigate(`/results/${err.data.attemptId}`, { replace: true });
          return;
        }
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    startOrResume();
  }, [examId, navigate]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (!attempt || submittedRef.current) return;
      if (!isAuto) {
        const unanswered = questions.length - Object.keys(answers).length;
        const msg =
          unanswered > 0
            ? `You have ${unanswered} unanswered question(s). Submit exam anyway? Answers cannot be changed after submission.`
            : 'Submit your exam now? Answers cannot be changed after submission.';
        if (!window.confirm(msg)) return;
      }

      submittedRef.current = true;
      setSubmitting(true);
      try {
        const payload = {
          answers: questions.map((q) => ({
            questionId: q._id,
            selectedOptionIndex:
              typeof answers[q._id] === 'number' ? answers[q._id] : null,
          })),
        };
        const res = await apiFetch(`/attempts/${attempt._id}/submit`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        sessionStorage.removeItem(`draft_${attempt._id}`);
        navigate(`/results/${res.attemptId}`, { replace: true });
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        setError(err.message);
      }
    },
    [attempt, answers, questions, navigate]
  );

  useEffect(() => {
    if (!attempt || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      handleSubmit(true);
      return;
    }

    const timer = setInterval(() => {
      const secs = Math.max(
        0,
        Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSeconds(secs);
      if (secs <= 0) {
        clearInterval(timer);
        handleSubmit(true);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [attempt, remainingSeconds, handleSubmit]);

  const selectOption = (questionId, optionIndex) => {
    const updated = { ...answers, [questionId]: optionIndex };
    setAnswers(updated);
    if (attempt) {
      sessionStorage.setItem(`draft_${attempt._id}`, JSON.stringify(updated));
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="card">Preparing your randomized exam session...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const isUrgent = remainingSeconds !== null && remainingSeconds <= 60;

  return (
    <div className="container">
      <div className="page-header" style={{ alignItems: 'center' }}>
        <div>
          <span className="badge badge-primary" style={{ marginBottom: '6px' }}>
            {attempt.exam.subject}
          </span>
          <h1 className="page-title">{attempt.exam.title}</h1>
          <p className="page-subtitle">
            Question {currentIndex + 1} of {questions.length} · Total Marks: {attempt.exam.totalMarks}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className={`timer-box ${isUrgent ? 'urgent' : ''}`}>
            {formatTime(remainingSeconds ?? 0)}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleSubmit(false)}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Exam'}
          </button>
        </div>
      </div>

      <div className="exam-layout">
        <div className="card">
          {currentQuestion && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span className="badge badge-neutral">
                  Question {currentIndex + 1} ({currentQuestion.marks} {currentQuestion.marks === 1 ? 'mark' : 'marks'})
                </span>
                <span className="badge badge-primary">{currentQuestion.difficulty}</span>
              </div>

              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '18px' }}>
                {currentQuestion.text}
              </h2>

              <div>
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = answers[currentQuestion._id] === idx;
                  return (
                    <div
                      key={idx}
                      role="button"
                      tabIndex={0}
                      className={`option-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => selectOption(currentQuestion._id, idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectOption(currentQuestion._id, idx);
                        }
                      }}
                    >
                      <input
                        type="radio"
                        name={`q_${currentQuestion._id}`}
                        checked={isSelected}
                        onChange={() => selectOption(currentQuestion._id, idx)}
                      />
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px', paddingTop: '14px', borderTop: '1px solid var(--border)' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => i - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={currentIndex === questions.length - 1}
                  onClick={() => setCurrentIndex((i) => i + 1)}
                >
                  Next Question
                </button>
              </div>
            </>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '8px' }}>
            Question Navigator
          </h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
            Answered {answeredCount} of {questions.length}
          </p>

          <div className="q-nav-grid">
            {questions.map((q, idx) => {
              const isAnswered = typeof answers[q._id] === 'number';
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q._id}
                  type="button"
                  className={`q-nav-btn ${isAnswered ? 'answered' : ''} ${isCurrent ? 'current' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
