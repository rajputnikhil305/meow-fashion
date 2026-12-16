import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE_URL =
  rawApiUrl === '/api' || rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

export const ASSET_BASE_URL = API_BASE_URL.startsWith('http')
  ? API_BASE_URL.replace(/\/api\/?$/, '')
  : '';

export const resolveImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('/uploads/')) {
    return `${ASSET_BASE_URL}${url}`;
  }
  return url;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

const clientGetCache = new Map();
const inFlightGets = new Map();
const PUBLIC_CACHE_TTL_MS = 8000;
const MAX_CACHE_ENTRIES = 120;

const isCacheablePublicGet = (url, config) => {
  if (!url || config?.forceRefresh || config?.params) return false;
  // Never cache individual product detail responses so admin price/cut-price edits appear immediately
  if (/^\/products\/[^/?]+$/.test(url)) return false;
  return (
    url.startsWith('/products') ||
    url.startsWith('/categories') ||
    url.startsWith('/settings') ||
    url.startsWith('/blog') ||
    url.startsWith('/reviews')
  );
};

export const clearApiCache = () => {
  clientGetCache.clear();
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'tmf_catalog_dirty') {
      clientGetCache.clear();
    }
  });
  window.addEventListener('focus', () => {
    clientGetCache.clear();
  });
}

api.interceptors.request.use((config) => {
  const isAdminEndpoint =
    config.url?.startsWith('/admin') || config.url?.startsWith('/auth/admin');
  const token = isAdminEndpoint
    ? localStorage.getItem('tmf_admin_token')
    : localStorage.getItem('tmf_token') || localStorage.getItem('tmf_admin_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      clientGetCache.clear();
      try {
        localStorage.setItem('tmf_catalog_dirty', String(Date.now()));
      } catch {
        // Ignore storage errors
      }
    }
    return response;
  },
  (error) => {
    const message =
      error?.response?.data?.message ||
      (error?.code === 'ECONNABORTED' ? 'Server took too long to respond. Please retry.' : error.message) ||
      'Something went wrong.';
    return Promise.reject({ ...error, message });
  }
);

const rawGet = api.get.bind(api);

api.get = (url, config = {}) => {
  if (!isCacheablePublicGet(url, config)) {
    return rawGet(url, config);
  }

  const cached = clientGetCache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.response);
  }

  if (inFlightGets.has(url)) {
    return inFlightGets.get(url);
  }

  const requestPromise = rawGet(url, config)
    .then((response) => {
      if (clientGetCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = clientGetCache.keys().next().value;
        if (oldest !== undefined) clientGetCache.delete(oldest);
      }
      clientGetCache.set(url, {
        response,
        expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS,
      });
      return response;
    })
    .finally(() => {
      inFlightGets.delete(url);
    });

  inFlightGets.set(url, requestPromise);
  return requestPromise;
};

export default api;
