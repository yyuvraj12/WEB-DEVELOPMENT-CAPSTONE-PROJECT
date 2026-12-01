import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [ov, ex] = await Promise.all([apiFetch('/analytics/overview'), apiFetch('/exams')]);
      setOverview(ov);
      setExams(ex.exams || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTogglePublish = async (exam) => {
    try {
      await apiFetch(`/exams/${exam._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isPublished: !exam.isPublished }),
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteExam = async (examId) => {
    if (!window.confirm('Delete this exam and all its submitted attempts?')) return;
    try {
      await apiFetch(`/exams/${examId}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user?.role === 'admin' ? 'Admin & Faculty Dashboard' : 'Teacher Dashboard'}
          </h1>
          <p className="page-subtitle">Manage question banks, timed exams, and class performance analytics.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/questions" className="btn btn-secondary">
            Question Bank
          </Link>
          <Link to="/exams/create" className="btn btn-primary">
            + Create Exam
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {overview && (
        <div className="grid-4" style={{ marginBottom: '24px' }}>
          <div className="stat-card">
            <div className="stat-label">Students</div>
            <div className="stat-value">{overview.counts.students}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Questions</div>
            <div className="stat-value">{overview.counts.questions}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Exams</div>
            <div className="stat-value">{overview.counts.exams}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Submitted Attempts</div>
            <div className="stat-value">{overview.counts.submittedAttempts}</div>
          </div>
        </div>
      )}

      <div className="card">
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '14px' }}>All Examinations</h2>
        {loading ? (
          <p>Loading exams...</p>
        ) : exams.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No exams created yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Subject</th>
                  <th>Duration</th>
                  <th>Marks (Pass)</th>
                  <th>Questions</th>
                  <th>Attempts</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((exam) => (
                  <tr key={exam._id}>
                    <td><strong>{exam.title}</strong></td>
                    <td><span className="badge badge-primary">{exam.subject}</span></td>
                    <td>{exam.durationMinutes} min</td>
                    <td>{exam.totalMarks} ({exam.passingMarks})</td>
                    <td>{exam.questionCount}</td>
                    <td>{exam.attemptCount ?? 0}</td>
                    <td>
                      <span className={`badge ${exam.isPublished ? 'badge-success' : 'badge-neutral'}`}>
                        {exam.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <Link to={`/analytics?examId=${exam._id}`} className="btn btn-secondary btn-sm">
                          Analytics
                        </Link>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleTogglePublish(exam)}
                        >
                          {exam.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteExam(exam._id)}
                        >
                          Delete
                        </button>
                      </div>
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
