// The two kinds of sign-in check.
import { createHash, timingSafeEqual } from 'node:crypto';
import { HttpError, cleanEmail } from './http.js';

export const LEADER_DOMAIN = 'gkrfc.com';

// ---- Players: the class code -------------------------------------------
// Compared ignoring capitals and spaces at either end, so "knights27 " works.
const digest = (s) => createHash('sha256').update(String(s).trim().toUpperCase()).digest();

export function requireClassCode(code) {
  const expected = process.env.CLASS_CODE;
  if (!expected) throw new HttpError(500, 'CLASS_CODE is not set on the server.');
  if (typeof code !== 'string' || !code.trim() || !timingSafeEqual(digest(code), digest(expected))) {
    throw new HttpError(401, "That class code isn't right. Check with a coach or captain.");
  }
}

// ---- Leaders: trusted email (MVP) ----------------------------------------
// MVP ONLY: anyone who types an email ending in @gkrfc.com is treated as a
// leader. Nothing proves they own that address. Before wider use, add a real
// check (a leader code, a sign-in link sent by email, or Google sign-in).
// The page sends the email in the "x-leader-email" header on every call.
// Returns the leader's email, or throws 401 (no email) or 403 (wrong domain).
export function requireLeader(request) {
  const raw = (request.headers.get('x-leader-email') || '').trim();
  if (!raw) throw new HttpError(401, 'Please enter your @' + LEADER_DOMAIN + ' email.');
  const email = cleanEmail(raw);
  if (!email.endsWith('@' + LEADER_DOMAIN)) {
    throw new HttpError(403, `Only @${LEADER_DOMAIN} emails can open the leadership view.`);
  }
  return email;
}
