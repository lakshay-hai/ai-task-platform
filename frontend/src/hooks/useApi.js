import { useAuth } from '../context/AuthContext';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function useApi() {
  const { token } = useAuth();

  const headers = () => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  });

  const get = (path) =>
    fetch(`${BASE}${path}`, { headers: headers() }).then(r => r.json());

  const post = (path, body) =>
    fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body)
    }).then(r => r.json());

  return { get, post };
}
