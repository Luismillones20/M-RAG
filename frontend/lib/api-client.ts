// Thin fetch wrapper around the NestJS backend.
// Auth is a httpOnly cookie set by the backend (see FRONTEND_ARCHITECTURE.md) —
// `credentials: 'include'` is what makes the browser attach it. Requests never
// touch the token directly, so there is nothing here for XSS to steal.

const BASE_URL =
  typeof window === 'undefined'
    ? process.env.BACKEND_URL || 'http://localhost:3000'
    : '/api/backend';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;

  const url = `${BASE_URL}${path}`;
  console.log('[API]', rest.method || 'GET', url);

  const res = await fetch(url, {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  console.log('[API Response]', res.status, res.statusText);

  if (!res.ok) {
    let parsedBody: unknown;
    try {
      parsedBody = await res.json();
    } catch {
      parsedBody = undefined;
    }
    const message = extractErrorMessage(
      parsedBody,
      `La solicitud falló (error ${res.status}).`,
    );
    console.error('[API Error]', message);
    throw new ApiError(res.status, message, parsedBody);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json();
  console.log('[API Data]', data);
  return data as Promise<T>;
}

function extractErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback;
  const msg = (body as { message?: unknown; error?: unknown }).message;
  if (Array.isArray(msg)) return msg.filter((m) => typeof m === 'string').join('. ') || fallback;
  if (typeof msg === 'string' && msg.trim()) return msg;
  const err = (body as { error?: unknown }).error;
  if (typeof err === 'string' && err.trim()) return err;
  return fallback;
}

async function upload<T>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  if (!res.ok) {
    let parsedBody: unknown;
    try {
      parsedBody = await res.json();
    } catch {
      parsedBody = undefined;
    }
    const message = extractErrorMessage(
      parsedBody,
      `No se pudo subir el documento (error ${res.status}).`,
    );
    throw new ApiError(res.status, message, parsedBody);
  }

  return res.json() as Promise<T>;
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, formData: FormData) => upload<T>(path, formData),
};
