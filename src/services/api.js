const BASE_URL = 'https://modulo-logistica.fly.dev';

function getHeaders() {
  const userId = localStorage.getItem('repartidor_id');
  return {
    'x-user-id': userId || '',
    'x-user-role': 'repartidor',
    'Content-Type': 'application/json',
  };
}

async function request(method, path, body) {
  const opts = {
    method,
    headers: getHeaders(),
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE_URL}${path}`, opts);
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API error ${res.status}: ${err}`);
  }
  const text = await res.text();
  if (!text) return null;
  const parsed = JSON.parse(text);
  return parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
}

export const api = {
  get: (path) => request('GET', path),
  patch: (path, body) => request('PATCH', path, body),
  post: (path, body) => request('POST', path, body),
};

export default api;
