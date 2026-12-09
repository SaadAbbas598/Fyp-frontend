// Single entry point for all backend calls. Components never call fetch directly,
// so switching from the mock API to Django only requires VITE_USE_MOCK=false.
import { API_BASE_URL, AUTH_SCHEME, USE_MOCK, TOKEN_KEY } from '../config';
import * as mock from './mock';
import { ApiError } from './errors';

export { ApiError };

export { TOKEN_KEY };

async function request(path, { method = 'GET', body, params } = {}) {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const url = new URL(API_BASE_URL.replace(/\/$/, '') + path);
  if (params) Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && url.searchParams.set(k, v));

  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `${AUTH_SCHEME} ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please check your connection and try again.', 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    const message =
      data?.detail || data?.message || data?.error ||
      (res.status === 401 ? 'Your session has expired. Please sign in again.' :
       res.status === 403 ? 'You do not have permission to perform this action.' :
       `The request could not be completed (error ${res.status}).`);
    throw new ApiError(message, res.status, data);
  }
  return data;
}

const real = {
  login: (username, password) => request('/auth/login/', { method: 'POST', body: { username, password } }),
  me: () => request('/auth/me/'),
  listModels: () => request('/models/'),
  analyze: (payload) => request('/analyze/', { method: 'POST', body: payload }),
  listPredictions: (filters) => request('/predictions/', { params: filters }),
  getPrediction: (id) => request(`/predictions/${id}/`),
  submitReview: (id, review) => request(`/predictions/${id}/review/`, { method: 'POST', body: review }),
  dashboardSummary: () => request('/dashboard/summary/'),
  evaluation: () => request('/evaluation/'),
  listUsers: () => request('/users/'),
  createUser: (user) => request('/users/', { method: 'POST', body: user }),
  updateUser: (id, patch) => request(`/users/${id}/`, { method: 'PATCH', body: patch }),
};

export const api = USE_MOCK ? mock.api : real;
