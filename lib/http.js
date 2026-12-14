// Small helpers shared by every API function.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

// Wraps a handler so that any HttpError becomes a tidy JSON error reply,
// and anything unexpected is logged (visible in Vercel's Logs tab).
export function handle(fn) {
  return async (request) => {
    try {
      return await fn(request);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'Something went wrong on the server.' }, 500);
    }
  };
}

export async function readBody(request) {
  try {
    const body = await request.json();
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {}
  throw new HttpError(400, 'Request body must be JSON.');
}

export function cleanText(value, field, max) {
  const s = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!s) throw new HttpError(400, `${field} is required.`);
  if (s.length > max) throw new HttpError(400, `${field} must be ${max} characters or fewer.`);
  return s;
}

export function cleanEmail(value) {
  const s = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) || s.length > 254) {
    throw new HttpError(400, 'Please enter a valid email address.');
  }
  return s;
}

// Links must be ordinary web addresses (blocks "javascript:" tricks).
export function cleanUrl(value, field) {
  if (value == null || value === '') return null;
  const s = String(value).trim();
  let u;
  try {
    u = new URL(s);
  } catch {
    throw new HttpError(400, `${field} must be a full web address starting with https://`);
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') {
    throw new HttpError(400, `${field} must start with https://`);
  }
  if (s.length > 2000) throw new HttpError(400, `${field} is too long.`);
  return s;
}
