import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';

export default function Register() {
  const { login }  = useAuth();
  const { post }   = useApi();
  const navigate   = useNavigate();
  const [form, setForm]       = useState({ username: '', email: '', password: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await post('/auth/register', form);
    if (res.token) {
      login(res.token, res.user);
      navigate('/');
    } else {
      setError(res.error || 'Registration failed');
    }
    setLoading(false);
  };

  return (
    <div style={styles.page}>
      <div style={styles.box}>
        <h1 style={styles.title}>⚡ AI Task Platform</h1>
        <h2 style={styles.sub}>Create Account</h2>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input style={styles.input} placeholder="Username" value={form.username} onChange={e => setForm({...form, username: e.target.value})} required />
          <input style={styles.input} type="email"    placeholder="Email"    value={form.email}    onChange={e => setForm({...form, email: e.target.value})}    required />
          <input style={styles.input} type="password" placeholder="Password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
          {error && <p style={styles.error}>{error}</p>}
          <button style={styles.btn} disabled={loading}>{loading ? 'Registering...' : 'Register'}</button>
        </form>
        <p style={styles.link}>Already have an account? <Link to="/login" style={{ color: '#38bdf8' }}>Sign In</Link></p>
      </div>
    </div>
  );
}

const styles = {
  page:  { minHeight: '100vh', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'monospace' },
  box:   { background: '#1e293b', borderRadius: 16, padding: 40, width: '100%', maxWidth: 400 },
  title: { margin: '0 0 4px', color: '#38bdf8', fontSize: 22, textAlign: 'center' },
  sub:   { margin: '0 0 24px', color: '#94a3b8', fontSize: 16, textAlign: 'center', fontWeight: 'normal' },
  form:  { display: 'flex', flexDirection: 'column', gap: 12 },
  input: { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, padding: '12px 14px', color: '#e2e8f0', fontSize: 14, outline: 'none' },
  btn:   { background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 8, padding: 12, fontSize: 15, cursor: 'pointer', fontWeight: 'bold', marginTop: 4 },
  error: { color: '#ef4444', margin: 0, fontSize: 13 },
  link:  { color: '#94a3b8', textAlign: 'center', marginTop: 16, fontSize: 13 }
};
