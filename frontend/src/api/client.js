const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('sportnexus_token');
}

export function setStoredToken(token) {
  if (token) localStorage.setItem('sportnexus_token', token);
  else localStorage.removeItem('sportnexus_token');
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const authToken = token !== undefined ? token : getStoredToken();
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Lỗi kết nối máy chủ (${res.status})`);
  }
  return data;
}
