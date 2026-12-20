-- Update for a database that was set up before 2026-12-20.
--
-- schema.sql never overwrites to-dos that already exist, so these changes
-- need this file. Open your Neon database's SQL Editor, paste this whole file
-- and click Run. It keeps everyone's ticks, and running it twice is harmless.

-- Cleats: plain "Buy cleats" with a link to Joe's New Balance Outlet.
UPDATE items SET text = 'Buy cleats',
       link1_url = 'https://www.joesnewbalanceoutlet.com/men/shoes/cleats/', link1_label = 'Shop',
       updated_at = now()
 WHERE id = 'cleats';

-- A tip right under cleats.
INSERT INTO items (id, position, kind, phase, text, category, required, milestone)
VALUES ('tip-cleats', 65, 'tip', 'Phase 1 · Getting oriented',
        'Cleats: 442s and Tekelas are great options. Otherwise, standard soccer cleats work well.',
        'kit', false, false)
ON CONFLICT (id) DO NOTHING;

-- Bridge is a workout app: a skill, not required setup.
UPDATE items SET text = 'Download the Bridge workout app (unlocks once your dues are paid)',
       category = 'skill', required = false, updated_at = now()
 WHERE id = 'bridge';

-- CIPP moves to the top of Phase 2, so it no longer reads as the last step.
UPDATE items SET phase = 'Phase 2 · Learning the game and your role', position = 105, updated_at = now()
 WHERE id = 'cipp';
