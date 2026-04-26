import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';

const STATUS_COLOR = {
  pending: '#f59e0b',
  running: '#3b82f6',
  success: '#10b981',
  failed:  '#ef4444'
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { get, post }    = useApi();
  const navigate         = useNavigate();

  const [tasks,   setTasks]   = useState([]);
  const [form,    setForm]    = useState({ title: '', inputText: '', operation: 'uppercase' });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const fetchTasks = async () => {
    const data = await get('/tasks');
    if (Array.isArray(data)) setTasks(data);
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 3000); // poll every 3s
    return () => clearInterval(interval);
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const res = await post('/tasks', form);
    if (res._id) {
      setForm({ title: '', inputText: '', operation: 'uppercase' });
      fetchTasks();
    } else {
      setError(res.error || 'Failed to create task');
    }
    setLoading(false);
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.brand}>⚡ AI Task Platform</h1>
        <div style={styles.userInfo}>
          <span>👤 {user?.username}</span>
          <button style={styles.logoutBtn} onClick={logout}>Logout</button>
        </div>
      </header>

      <main style={styles.main}>
        {/* Create Task Form */}
        <section style={styles.card}>
          <h2 style={styles.cardTitle}>Create New Task</h2>
          <form onSubmit={handleCreate} style={styles.form}>
            <input
              style={styles.input}
              placeholder="Task title"
              value={form.title}
              onChange={e => setForm({...form, title: e.target.value})}
              required
            />
            <textarea
              style={{...styles.input, height: 80, resize: 'vertical'}}
              placeholder="Input text to process"
              value={form.inputText}
              onChange={e => setForm({...form, inputText: e.target.value})}
              required
            />
            <select
              style={styles.input}
              value={form.operation}
              onChange={e => setForm({...form, operation: e.target.value})}
            >
              <option value="uppercase">UPPERCASE</option>
              <option value="lowercase">lowercase</option>
              <option value="reverse">Reverse String</option>
              <option value="wordcount">Word Count</option>
            </select>
            {error && <p style={styles.error}>{error}</p>}
            <button style={styles.btn} disabled={loading}>
              {loading ? 'Creating...' : '▶ Run Task'}
            </button>
          </form>
        </section>

        {/* Task List */}
        <section style={styles.card}>
          <h2 style={styles.cardTitle}>My Tasks ({tasks.length})</h2>
          {tasks.length === 0 ? (
            <p style={{ color: '#888' }}>No tasks yet. Create one above!</p>
          ) : (
            <div style={styles.taskList}>
              {tasks.map(task => (
                <div
                  key={task._id}
                  style={styles.taskRow}
                  onClick={() => navigate(`/tasks/${task._id}`)}
                >
                  <div>
                    <strong>{task.title}</strong>
                    <span style={styles.opBadge}>{task.operation}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{
                      ...styles.statusBadge,
                      background: STATUS_COLOR[task.status] + '22',
                      color: STATUS_COLOR[task.status],
                      border: `1px solid ${STATUS_COLOR[task.status]}`
                    }}>
                      {task.status}
                    </span>
                    <span style={{ color: '#888', fontSize: 12 }}>→</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

const styles = {
  page:        { minHeight: '100vh', background: '#0f172a', color: '#e2e8f0', fontFamily: 'monospace' },
  header:      { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid #1e293b', background: '#0f172a' },
  brand:       { margin: 0, fontSize: 20, color: '#38bdf8' },
  userInfo:    { display: 'flex', alignItems: 'center', gap: 12 },
  logoutBtn:   { background: '#ef4444', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 6, cursor: 'pointer' },
  main:        { maxWidth: 800, margin: '32px auto', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 24 },
  card:        { background: '#1e293b', borderRadius: 12, padding: 24 },
  cardTitle:   { margin: '0 0 16px', color: '#38bdf8', fontSize: 18 },
  form:        { display: 'flex', flexDirection: 'column', gap: 12 },
  input:       { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, padding: '10px 14px', color: '#e2e8f0', fontSize: 14, outline: 'none' },
  btn:         { background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 8, padding: '12px', fontSize: 15, cursor: 'pointer', fontWeight: 'bold' },
  error:       { color: '#ef4444', margin: 0 },
  taskList:    { display: 'flex', flexDirection: 'column', gap: 10 },
  taskRow:     { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0f172a', borderRadius: 8, padding: '12px 16px', cursor: 'pointer', border: '1px solid #334155' },
  opBadge:     { marginLeft: 10, fontSize: 11, background: '#334155', padding: '2px 8px', borderRadius: 20, color: '#94a3b8' },
  statusBadge: { fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 'bold' }
};
