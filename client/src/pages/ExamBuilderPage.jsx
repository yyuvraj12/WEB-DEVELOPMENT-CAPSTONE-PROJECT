import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';

export default function ExamBuilderPage() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    durationMinutes: 15,
    passingMarks: 5,
    shuffleQuestions: true,
    isPublished: true,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadQuestions = async () => {
      try {
        const data = await apiFetch('/questions');
        setQuestions(data.questions || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadQuestions();
  }, []);

  const toggleQuestion = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalMarks = questions
    .filter((q) => selectedIds.includes(q._id))
    .reduce((sum, q) => sum + (q.marks || 1), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (selectedIds.length === 0) {
      setError('Select at least one question from the bank.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/exams', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          durationMinutes: Number(form.durationMinutes),
          passingMarks: Number(form.passingMarks),
          questions: selectedIds,
        }),
      });
      navigate('/teacher');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Builder</h1>
          <p className="page-subtitle">Configure exam duration, passing criteria, and select questions from your bank.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>Exam Details</h2>
          <div className="grid-2" style={{ gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Exam Title</label>
              <input
                className="input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Full-Stack Final Assessment"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Subject</label>
              <input
                className="input"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Web Development"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="textarea"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief instructions or syllabus covered..."
            />
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Duration (Minutes)</label>
              <input
                type="number"
                min={1}
                max={300}
                className="input"
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Computed Total Marks</label>
              <input className="input" value={totalMarks} disabled />
            </div>

            <div className="form-group">
              <label className="form-label">Passing Marks</label>
              <input
                type="number"
                min={0}
                max={totalMarks || 999}
                className="input"
                value={form.passingMarks}
                onChange={(e) => setForm({ ...form, passingMarks: e.target.value })}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginTop: '6px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={form.shuffleQuestions}
                onChange={(e) => setForm({ ...form, shuffleQuestions: e.target.checked })}
              />
              Randomise question order per student
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              />
              Publish immediately for students
            </label>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
              Select Questions ({selectedIds.length} selected · {totalMarks} marks)
            </h2>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating Exam...' : 'Create Exam'}
            </button>
          </div>

          {loading ? (
            <p>Loading question bank...</p>
          ) : questions.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No questions available. Add questions in the Question Bank first.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {questions.map((q) => {
                const checked = selectedIds.includes(q._id);
                return (
                  <label
                    key={q._id}
                    className={`option-card ${checked ? 'selected' : ''}`}
                    style={{ marginBottom: 0, justifyContent: 'space-between' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleQuestion(q._id)}
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{q.text}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {q.subject} · {q.difficulty}
                        </div>
                      </div>
                    </div>
                    <span className="badge badge-primary">{q.marks} marks</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
