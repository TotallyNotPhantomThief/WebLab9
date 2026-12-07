const BASE_URL = import.meta.env.VITE_API_URL;
let authToken = null;
let unauthorizedHandler = null;
export function setAuthToken(token) {
  authToken = token;
}
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}
export class ApiError extends Error {
  constructor(message, details = [], status = 0) {
    super(message);
    this.name = 'ApiError';
    this.details = details;
    this.status = status;
  }
}

export async function requestRaw(path, { method = 'GET', body, signal } = {}) {
  const tokenWasSent = authToken !== null;
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (tokenWasSent) headers.Authorization = `Bearer ${authToken}`;
  const options = { method, signal, headers };
  if (body !== undefined) options.body = JSON.stringify(body);
  const response = await fetch(`${BASE_URL}${path}`, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let details = [];
    try {
      const data = await response.json();
      if (data.error) message = data.error;
      if (Array.isArray(data.details)) details = data.details;
    } catch {
    }
    if (response.status === 401 && tokenWasSent && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError(message, details, response.status);
  }
  if (response.status === 204) {
    return { data: null, headers: response.headers };
  }
  return { data: await response.json(), headers: response.headers };
}

export async function request(path, options) {
  const { data } = await requestRaw(path, options);
  return data;
}