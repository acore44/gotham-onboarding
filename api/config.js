// GET /api/config
// Gives the web page the Google client ID it needs to show the
// "Sign in with Google" button. A client ID is public, not a secret.
import { json } from '../lib/http.js';

export function GET() {
  return json({ googleClientId: process.env.GOOGLE_CLIENT_ID || null });
}
