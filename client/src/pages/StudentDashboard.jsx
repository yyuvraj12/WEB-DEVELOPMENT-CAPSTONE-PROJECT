import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadExams = async () => {
      try {
        const data = await apiFetch('/exams');
        setExams(data.exams || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadExams();
  }, []);

  const completedCount = exams.filter((e) => e.myAttempt?.status === 'submitted').length;
  const passedCount = exams.filter((e) => e.myAttempt?.passed).length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          <p className="page-subtitle">
            Browse published timed examinations. Questions are randomized per student and evaluated on the server.
          </p>
        </div>
        <Link to="/history" className="btn btn-secondary">
          View Attempt History
        </Link>
      </div>

      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-label">Available Exams</div>
          <div className="stat-value">{exams.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{completedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Passed</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{passedCount}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading available exams...</div>
      ) : exams.length === 0 ? (
        <div className="card">No published exams are available right now.</div>
      ) : (
        <div className="grid-2">
          {exams.map((exam) => {
            const attempt = exam.myAttempt;
            const isSubmitted = attempt?.status === 'submitted';
            const isInProgress = attempt?.status === 'in_progress';

            return (
              <div key={exam._id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span className="badge badge-primary">{exam.subject}</span>
                    {isSubmitted ? (
                      <span className={`badge ${attempt.passed ? 'badge-success' : 'badge-danger'}`}>
                        {attempt.passed ? 'Passed' : 'Failed'} ({attempt.score}/{attempt.totalMarks})
                      </span>
                    ) : isInProgress ? (
                      <span className="badge badge-warning">In Progress</span>
                    ) : (
                      <span className="badge badge-neutral">Not Attempted</span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '6px' }}>{exam.title}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {exam.description || 'Timed multiple-choice examination.'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--text-muted)', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                  <span>Duration: <strong>{exam.durationMinutes} min</strong></span>
                  <span>Questions: <strong>{exam.questionCount}</strong></span>
                  <span>Total Marks: <strong>{exam.totalMarks}</strong></span>
                  <span>Pass: <strong>{exam.passingMarks}</strong></span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  {isSubmitted ? (
                    <Link to={`/results/${attempt._id}`} className="btn btn-secondary">
                      View Result ({attempt.percentage}%)
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => navigate(`/exams/${exam._id}/attempt`)}
                    >
                      {isInProgress ? 'Resume Exam' : 'Start Timed Exam'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
