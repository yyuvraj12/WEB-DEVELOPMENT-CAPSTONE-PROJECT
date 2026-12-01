import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';

export default function AttemptHistoryPage() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await apiFetch('/attempts/my');
        setAttempts(data.attempts || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, []);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Attempt History</h1>
          <p className="page-subtitle">All your past and in-progress exam attempts.</p>
        </div>
        <Link to="/student" className="btn btn-secondary">
          Back to Exams
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <p>Loading attempt history...</p>
        ) : attempts.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>You have not attempted any exams yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Subject</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a._id}>
                    <td><strong>{a.exam?.title || 'Deleted Exam'}</strong></td>
                    <td><span className="badge badge-primary">{a.exam?.subject || '-'}</span></td>
                    <td>{a.status === 'submitted' ? `${a.score} / ${a.totalMarks}` : '-'}</td>
                    <td>{a.status === 'submitted' ? `${a.percentage}%` : '-'}</td>
                    <td>
                      {a.status === 'submitted' ? (
                        <span className={`badge ${a.passed ? 'badge-success' : 'badge-danger'}`}>
                          {a.passed ? 'Passed' : 'Failed'}
                        </span>
                      ) : (
                        <span className="badge badge-warning">In Progress</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {a.submittedAt ? new Date(a.submittedAt).toLocaleString() : 'Not submitted'}
                    </td>
                    <td>
                      {a.status === 'submitted' ? (
                        <Link to={`/results/${a._id}`} className="btn btn-secondary btn-sm">
                          View Result
                        </Link>
                      ) : (
                        <Link to={`/exams/${a.exam?._id}/attempt`} className="btn btn-primary btn-sm">
                          Resume
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
