import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ResultPage() {
  const { attemptId } = useParams();
  const { user } = useAuth();
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadResult = async () => {
      try {
        const data = await apiFetch(`/attempts/${attemptId}`);
        setAttempt(data.attempt);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadResult();
  }, [attemptId]);

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading evaluation report...</div>
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Result not found'}</div>
      </div>
    );
  }

  const backPath = user?.role === 'student' ? '/student' : '/analytics';

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="badge badge-primary" style={{ marginBottom: '6px' }}>
            {attempt.exam?.subject}
          </span>
          <h1 className="page-title">{attempt.exam?.title} — Result</h1>
          <p className="page-subtitle">
            Student: <strong>{attempt.student?.name}</strong> ({attempt.student?.email}) · Submitted{' '}
            {new Date(attempt.submittedAt).toLocaleString()}
          </p>
        </div>
        <Link to={backPath} className="btn btn-secondary">
          {user?.role === 'student' ? 'Back to Exams' : 'Back to Analytics'}
        </Link>
      </div>

      <div className="grid-4" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-label">Score</div>
          <div className="stat-value">
            {attempt.score} / {attempt.totalMarks}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Percentage</div>
          <div className="stat-value">{attempt.percentage}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Passing Marks</div>
          <div className="stat-value">{attempt.exam?.passingMarks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Outcome</div>
          <div className="stat-value" style={{ color: attempt.passed ? 'var(--success)' : 'var(--danger)' }}>
            {attempt.passed ? 'PASSED' : 'FAILED'}
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '14px' }}>
        Question-by-Question Evaluation
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {attempt.answers.map((item, idx) => {
          const q = item.question;
          if (!q) return null;

          return (
            <div key={q._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span className="badge badge-neutral">Question {idx + 1}</span>
                <span className={`badge ${item.isCorrect ? 'badge-success' : 'badge-danger'}`}>
                  {item.isCorrect ? `Correct (+${item.marksAwarded})` : `Incorrect (0/${q.marks})`}
                </span>
              </div>

              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '12px' }}>{q.text}</h3>

              <div>
                {q.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === q.correctOptionIndex;
                  const isUserChoice = optIdx === item.selectedOptionIndex;
                  let cls = 'option-card';
                  if (isCorrectOpt) cls += ' correct';
                  else if (isUserChoice && !isCorrectOpt) cls += ' wrong';

                  return (
                    <div key={optIdx} className={cls} style={{ cursor: 'default' }}>
                      <span style={{ fontWeight: 700 }}>{String.fromCharCode(65 + optIdx)}.</span>
                      <span style={{ flex: 1 }}>{opt}</span>
                      {isCorrectOpt && <span className="badge badge-success">Correct Answer</span>}
                      {isUserChoice && !isCorrectOpt && <span className="badge badge-danger">Your Answer</span>}
                      {isUserChoice && isCorrectOpt && <span className="badge badge-primary">Your Answer</span>}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <p style={{ marginTop: '10px', fontSize: '0.88rem', color: 'var(--text-muted)', background: 'var(--surface-alt)', padding: '10px 12px', borderRadius: '8px' }}>
                  <strong>Explanation:</strong> {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
