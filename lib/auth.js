// The two kinds of sign-in check.
import { createHash, timingSafeEqual } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { HttpError } from './http.js';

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

// ---- Leaders: Google sign-in ---------------------------------------------
let client;
let verifier = async (idToken) => {
  const audience = process.env.GOOGLE_CLIENT_ID;
  if (!audience) throw new HttpError(500, 'GOOGLE_CLIENT_ID is not set on the server.');
  client ??= new OAuth2Client();
  // Checks Google's signature, that the token was made for OUR client ID,
  // and that it hasn't expired.
  const ticket = await client.verifyIdToken({ idToken, audience });
  return ticket.getPayload();
};

// Used only by the automated tests.
export function setGoogleVerifierForTests(fn) {
  verifier = fn;
}

// Returns the leader's email, or throws 401 (not signed in / expired)
// or 403 (signed in, but not a gkrfc.com account).
export async function requireLeader(request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) throw new HttpError(401, 'Please sign in with Google.');
  let payload;
  try {
    payload = await verifier(token);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(401, 'Your Google sign-in has expired. Please sign in again.');
  }
  if (!payload || payload.hd !== LEADER_DOMAIN || payload.email_verified !== true) {
    throw new HttpError(403, `Only @${LEADER_DOMAIN} Google accounts can open the leadership view.`);
  }
  return payload.email;
}
