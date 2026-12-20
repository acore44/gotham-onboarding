-- Moves "Get CIPP'd" back to Phase 4 (just before the first match) and adds
-- the SportsYou team code to that to-do's wording.
-- Paste into the SQL editor (Vercel Storage → your database → Query), turn
-- off Read-only, and click Run. Ticks are kept; running it twice is harmless.
UPDATE items SET
  phase    = CASE WHEN id = 'cipp' THEN 'Phase 4 · The finish line' ELSE phase END,
  position = CASE WHEN id = 'cipp' THEN 210 ELSE position END,
  text     = CASE WHEN id = 'sportsyou' THEN 'Create a SportsYou account (Team code: TQ38-VSCW)' ELSE text END,
  updated_at = now()
WHERE id IN ('cipp', 'sportsyou');
