-- "Come to your first practice" now counts toward match-ready, and is ticked
-- for every player who has already signed up (new sign-ups get it
-- automatically). Players can still untick it.
-- Paste into the SQL editor (Vercel Storage → your database → Query), turn
-- off Read-only, and click Run. Running it twice is harmless.
WITH made_required AS (
  UPDATE items SET required = true, updated_at = now()
  WHERE id = 'practice'
  RETURNING id
)
INSERT INTO progress (player_email, item_id)
SELECT p.email, r.id FROM players p CROSS JOIN made_required r
ON CONFLICT (player_email, item_id) DO NOTHING;
