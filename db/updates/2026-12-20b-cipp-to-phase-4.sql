-- Moves "Get CIPP'd" back to Phase 4, just before "Play your first match".
-- Paste into the SQL editor (Vercel Storage → your database → Query), turn
-- off Read-only, and click Run. Ticks are kept; running it twice is harmless.
UPDATE items SET phase = 'Phase 4 · The finish line', position = 210, updated_at = now() WHERE id = 'cipp';
