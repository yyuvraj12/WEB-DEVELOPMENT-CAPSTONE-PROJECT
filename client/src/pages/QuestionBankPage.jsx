import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

const emptyForm = {
  text: '',
  option0: '',
  option1: '',
  option2: '',
  option3: '',
  correctOptionIndex: 0,
  subject: '',
  difficulty: 'medium',
  marks: 2,
  explanation: '',
};

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filterSubject, setFilterSubject] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadQuestions = async () => {
    try {
      const params = new URLSearchParams();
      if (filterSubject.trim()) params.set('subject', filterSubject.trim());
      if (filterDifficulty) params.set('difficulty', filterDifficulty);
      const data = await apiFetch(`/questions?${params.toString()}`);
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [filterSubject, filterDifficulty]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    const payload = {
      text: form.text,
      options: [form.option0, form.option1, form.option2, form.option3],
      correctOptionIndex: Number(form.correctOptionIndex),
      subject: form.subject,
      difficulty: form.difficulty,
      marks: Number(form.marks),
      explanation: form.explanation,
    };

    try {
      if (editingId) {
        await apiFetch(`/questions/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess('Question updated.');
      } else {
        await apiFetch('/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess('Question added to bank.');
      }
      setForm(emptyForm);
      setEditingId(null);
      loadQuestions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (q) => {
    setEditingId(q._id);
    setForm({
      text: q.text,
      option0: q.options[0] || '',
      option1: q.options[1] || '',
      option2: q.options[2] || '',
      option3: q.options[3] || '',
      correctOptionIndex: q.correctOptionIndex,
      subject: q.subject,
      difficulty: q.difficulty,
      marks: q.marks,
      explanation: q.explanation || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await apiFetch(`/questions/${id}`, { method: 'DELETE' });
      loadQuestions();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Question Bank</h1>
          <p className="page-subtitle">Create, edit, and organize multiple-choice questions for your exams.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
          {editingId ? 'Edit Question' : 'Add New Question'}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Question Text</label>
            <textarea
              className="textarea"
              rows={2}
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
              placeholder="Enter the question prompt..."
              required
            />
          </div>

          <div className="grid-2" style={{ gap: '12px' }}>
            {[0, 1, 2, 3].map((idx) => (
              <div className="form-group" key={idx}>
                <label className="form-label">Option {String.fromCharCode(65 + idx)}</label>
                <input
                  className="input"
                  value={form[`option${idx}`]}
                  onChange={(e) => setForm({ ...form, [`option${idx}`]: e.target.value })}
                  required
                />
              </div>
            ))}
          </div>

          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Correct Option</label>
              <select
                className="select"
                value={form.correctOptionIndex}
                onChange={(e) => setForm({ ...form, correctOptionIndex: Number(e.target.value) })}
              >
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </select>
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

            <div className="form-group">
              <label className="form-label">Difficulty</label>
              <select
                className="select"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Marks</label>
              <input
                type="number"
                min={1}
                className="input"
                value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Explanation (shown after submission)</label>
            <input
              className="input"
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              placeholder="Optional explanation for the correct answer"
            />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Question' : 'Add Question'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Questions ({questions.length})</h2>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ width: '190px' }}
              placeholder="Filter by subject..."
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
            />
            <select
              className="select"
              style={{ width: '150px' }}
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Loading questions...</p>
        ) : questions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No questions match the current filter.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {questions.map((q) => (
              <div key={q._id} style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="badge badge-primary">{q.subject}</span>
                    <span className="badge badge-neutral">{q.difficulty}</span>
                    <span className="badge badge-success">{q.marks} marks</span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(q)}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(q._id)}>
                      Delete
                    </button>
                  </div>
                </div>
                <p style={{ fontWeight: 600, marginBottom: '8px' }}>{q.text}</p>
                <div className="grid-2" style={{ gap: '6px', fontSize: '0.86rem' }}>
                  {q.options.map((opt, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        background: idx === q.correctOptionIndex ? 'var(--success-soft)' : 'var(--surface-alt)',
                        color: idx === q.correctOptionIndex ? 'var(--success)' : 'var(--text)',
                        fontWeight: idx === q.correctOptionIndex ? 600 : 400,
                      }}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
