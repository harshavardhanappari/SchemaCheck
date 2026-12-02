import { clearSession, loadSession } from './session.js';

// Thin fetch wrapper. A 400 from the API carries { fields }, which the form shows inline.
export class ApiError extends Error {
  constructor(message, { status, fields } = {}) {
    super(message);
    this.status = status;
    this.fields = fields ?? {};
  }
}

async function request(path, options = {}) {
  const session = loadSession();
  let res;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.token}` } : {}) }
    });
  } catch {
    throw new ApiError('network', { status: 0 });
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && session) {
    // The token expired or the server restarted: go back to the sign-in screen.
    clearSession();
    window.dispatchEvent(new Event('schemecheck:signed-out'));
  }
  if (!res.ok) throw new ApiError(body.error ?? 'Something went wrong', { status: res.status, fields: body.fields });
  return body;
}

export const api = {
  schemes: () => request('/schemes'),
  samples: () => request('/samples'),
  signIn: (role, pin) => request('/session', { method: 'POST', body: JSON.stringify({ role, pin }) }),
  applications: () => request('/applications'),
  history: (id) => request(`/applications/${id}/history`),
  check: (application) => request('/applications/check', { method: 'POST', body: JSON.stringify(application) }),
  submit: (id) => request(`/applications/${id}/submit`, { method: 'POST' })
};
