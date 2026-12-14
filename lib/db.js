// Connection to the Neon Postgres database.
// DATABASE_URL is added to your Vercel project by the Neon integration.
import { neon } from '@neondatabase/serverless';

let sql;

export function db() {
  if (!sql) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    sql = neon(process.env.DATABASE_URL);
  }
  return sql;
}

// Used only by the automated tests, to swap in a stand-in database.
export function setDbForTests(fake) {
  sql = fake;
}
