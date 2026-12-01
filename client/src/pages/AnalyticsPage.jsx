import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client';

export default function AnalyticsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [overview, setOverview] = useState(null);
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(searchParams.get('examId') || '');
  const [examAnalytics, setExamAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [ov, ex] = await Promise.all([apiFetch('/analytics/overview'), apiFetch('/exams')]);
        setOverview(ov);
        const examList = ex.exams || [];
        setExams(examList);

        if (!selectedExamId && examList.length > 0) {
          const preferred = ov.examStats?.[0]?.examId || examList[0]._id;
          setSelectedExamId(preferred);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (!selectedExamId) return;
    const loadExamAnalytics = async () => {
      try {
        const data = await apiFetch(`/analytics/exam/${selectedExamId}`);
        setExamAnalytics(data);
      } catch (err) {
        setError(err.message);
      }
    };
    loadExamAnalytics();
  }, [selectedExamId]);

  const handleSelectExam = (id) => {
    setSelectedExamId(id);
    setSearchParams({ examId: id });
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Class Performance Analysis</h1>
          <p className="page-subtitle">
            Server-side MongoDB aggregation metrics: average score, highest score, and pass percentage.
          </p>
        </div>

        {exams.length > 0 && (
          <select
            className="select"
            style={{ width: '280px' }}
            value={selectedExamId}
            onChange={(e) => handleSelectExam(e.target.value)}
          >
            {exams.map((ex) => (
              <option key={ex._id} value={ex._id}>
                {ex.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading analytics...</div>
      ) : (
        <>
          {examAnalytics && (
            <>
              <div className="grid-4" style={{ marginBottom: '24px' }}>
                <div className="stat-card">
                  <div className="stat-label">Total Attempts</div>
                  <div className="stat-value">{examAnalytics.summary.totalAttempts}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Average Score</div>
                  <div className="stat-value">
                    {examAnalytics.summary.averageScore} / {examAnalytics.exam.totalMarks}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {examAnalytics.summary.averagePercentage}% avg
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Highest Score</div>
                  <div className="stat-value" style={{ color: 'var(--primary)' }}>
                    {examAnalytics.summary.highestScore} / {examAnalytics.exam.totalMarks}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Pass Percentage</div>
                  <div className="stat-value" style={{ color: 'var(--success)' }}>
                    {examAnalytics.summary.passPercentage}%
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {examAnalytics.summary.passedCount} passed
                  </div>
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: '24px' }}>
                <div className="card">
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
                    Question Accuracy Breakdown
                  </h2>
                  {examAnalytics.questionAccuracy.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No submissions for this exam yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {examAnalytics.questionAccuracy.map((q) => (
                        <div key={q.questionId}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '6px', gap: '12px' }}>
                            <span style={{ fontWeight: 600 }}>{q.text}</span>
                            <span style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                              {q.accuracyPercentage}% ({q.correctCount}/{q.attempts})
                            </span>
                          </div>
                          <div className="progress-bar-bg">
                            <div
                              className="progress-bar-fill"
                              style={{
                                width: `${q.accuracyPercentage}%`,
                                background: q.accuracyPercentage >= 60 ? 'var(--success)' : 'var(--warning)',
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card">
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
                    Student Attempts ({examAnalytics.attempts.length})
                  </h2>
                  {examAnalytics.attempts.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No student submissions yet.</p>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Score</th>
                            <th>Result</th>
                            <th>Sheet</th>
                          </tr>
                        </thead>
                        <tbody>
                          {examAnalytics.attempts.map((a) => (
                            <tr key={a._id}>
                              <td>
                                <strong>{a.student?.name}</strong>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                  {a.student?.email}
                                </div>
                              </td>
                              <td>
                                {a.score}/{a.totalMarks} ({a.percentage}%)
                              </td>
                              <td>
                                <span className={`badge ${a.passed ? 'badge-success' : 'badge-danger'}`}>
                                  {a.passed ? 'Pass' : 'Fail'}
                                </span>
                              </td>
                              <td>
                                <Link to={`/results/${a._id}`} className="btn btn-secondary btn-sm">
                                  Inspect
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {overview?.examStats?.length > 0 && (
            <div className="card">
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
                Cross-Exam Aggregation Summary
              </h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Subject</th>
                      <th>Attempts</th>
                      <th>Avg Score</th>
                      <th>Highest</th>
                      <th>Pass %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.examStats.map((row) => (
                      <tr key={row.examId}>
                        <td><strong>{row.title}</strong></td>
                        <td><span className="badge badge-primary">{row.subject}</span></td>
                        <td>{row.totalAttempts}</td>
                        <td>{row.averageScore} / {row.totalMarks} ({row.averagePercentage}%)</td>
                        <td>{row.highestScore} / {row.totalMarks}</td>
                        <td>
                          <span className="badge badge-success">{row.passPercentage}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
