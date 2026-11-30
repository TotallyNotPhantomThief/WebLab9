const BASE_URL = import.meta.env.VITE_API_URL;
export class ApiError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.details = details;
  }
}


export async function requestRaw(path, { method = 'GET', body, signal } = {}) {
  const options = { method, signal };

  
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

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
    throw new ApiError(message, details);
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