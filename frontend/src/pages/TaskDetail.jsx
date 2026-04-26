import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';

const STATUS_COLOR = { pending: '#f59e0b', running: '#3b82f6', success: '#10b981', failed: '#ef4444' };

export default function TaskDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const { get }  = useApi();
  const [task, setTask] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      const data = await get(`/tasks/${id}`);
      if (data._id) setTask(data);
    };
    fetch();
    const interval = setInterval(fetch, 2000);
    return () => clearInterval(interval);
  }, [id]);

  if (!task) return <div style={styles.page}><p style={{ color: '#888', padding: 40 }}>Loading...</p></div>;

  const color = STATUS_COLOR[task.status];

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <button style={styles.back} onClick={() => navigate('/')}>← Back</button>
        <h1 style={styles.brand}>Task Detail</h1>
      </header>
      <main style={styles.main}>
        <div style={styles.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h2 style={styles.title}>{task.title}</h2>
              <span style={{ fontSize: 12, background: '#334155', padding: '2px 10px', borderRadius: 20, color: '#94a3b8' }}>
                {task.operation}
              </span>
            </div>
            <span style={{ ...styles.badge, background: color + '22', color, border: `1px solid ${color}` }}>
              {task.status.toUpperCase()}
            </span>
          </div>

          <div style={styles.section}>
            <h3 style={styles.label}>Input Text</h3>
            <pre style={styles.pre}>{task.inputText}</pre>
          </div>

          {task.result && (
            <div style={styles.section}>
              <h3 style={styles.label}>Result</h3>
              <pre style={{...styles.pre, background: '#052e16', border: '1px solid #10b981', color: '#86efac'}}>
                {task.result}
              </pre>
            </div>
          )}

          <div style={styles.section}>
            <h3 style={styles.label}>Logs</h3>
            <div style={styles.logBox}>
              {task.logs?.length === 0 && <span style={{ color: '#475569' }}>No logs yet...</span>}
              {task.logs?.map((log, i) => (
                <div key={i} style={styles.logLine}>
                  <span style={{ color: '#475569', fontSize: 11 }}>
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span style={{ color: '#94a3b8' }}> {log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

const styles = {
  page:    { minHeight: '100vh', background: '#0f172a', color: '#e2e8f0', fontFamily: 'monospace' },
  header:  { display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px', borderBottom: '1px solid #1e293b' },
  brand:   { margin: 0, color: '#38bdf8', fontSize: 18 },
  back:    { background: '#1e293b', color: '#94a3b8', border: '1px solid #334155', borderRadius: 6, padding: '6px 14px', cursor: 'pointer' },
  main:    { maxWidth: 800, margin: '32px auto', padding: '0 16px' },
  card:    { background: '#1e293b', borderRadius: 12, padding: 28, display: 'flex', flexDirection: 'column', gap: 20 },
  title:   { margin: '0 0 8px', fontSize: 22 },
  badge:   { fontSize: 12, padding: '4px 12px', borderRadius: 20, fontWeight: 'bold' },
  section: { display: 'flex', flexDirection: 'column', gap: 8 },
  label:   { margin: 0, color: '#38bdf8', fontSize: 13, letterSpacing: 1 },
  pre:     { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, padding: 14, margin: 0, color: '#e2e8f0', whiteSpace: 'pre-wrap', wordBreak: 'break-all' },
  logBox:  { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, padding: 14, maxHeight: 200, overflowY: 'auto' },
  logLine: { display: 'flex', gap: 8, padding: '2px 0', fontSize: 13, borderBottom: '1px solid #1e293b' }
};
