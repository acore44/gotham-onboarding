-- 1. Cleats and mouthguard (and the cleats tip) move from "Kit" to "Required
--    setup", since the app no longer has a separate Kit filter.
-- 2. Adds a "Financial help" tip just under "Pay your dues" and under
--    "Get CIPP'd".
-- Paste into the SQL editor (Vercel Storage → your database → Query), turn
-- off Read-only, and click Run. Ticks are kept; running it twice is harmless.
WITH moved AS (
  UPDATE items SET category = 'setup', updated_at = now()
  WHERE id IN ('cleats', 'mouthguard', 'tip-cleats')
  RETURNING id
)
INSERT INTO items (id, position, kind, phase, text, category)
SELECT v.id, i.position + 5, 'tip', i.phase,
       'Financial help: Gotham is committed to making rugby accessible for its members. If you need financial assistance, please reach out to our Treasurer or President.',
       'setup'
FROM (VALUES ('tip-dues', 'dues'), ('tip-cipp', 'cipp')) AS v(id, under)
JOIN items i ON i.id = v.under
ON CONFLICT (id) DO NOTHING;
