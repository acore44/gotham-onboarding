-- Gotham Knights RFC onboarding: database tables.
--
-- How to use: open your Neon database's SQL Editor, paste this whole file
-- and click Run. It is safe to run more than once: it never deletes data
-- and never overwrites to-dos that leaders have already edited.

-- Players. Their email (lower case) is their ID.
CREATE TABLE IF NOT EXISTS players (
  email      text PRIMARY KEY CHECK (email = lower(email)),
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Checklist items (to-dos, plus the occasional tip).
-- id is permanent: rewording an item keeps its id, so nobody loses ticks.
-- position sets the order. hidden = true hides it from players.
CREATE TABLE IF NOT EXISTS items (
  id          text PRIMARY KEY,
  position    integer NOT NULL,
  hidden      boolean NOT NULL DEFAULT false,
  kind        text NOT NULL DEFAULT 'task' CHECK (kind IN ('task', 'tip')),
  phase       text NOT NULL,
  text        text NOT NULL,
  category    text NOT NULL CHECK (category IN ('setup', 'kit', 'skill', 'know', 'connect', 'match')),
  required    boolean NOT NULL DEFAULT false,  -- counts toward "match-ready"
  milestone   boolean NOT NULL DEFAULT false,  -- shows a gold star
  link1_url   text,
  link1_label text,
  link2_url   text,
  link2_label text,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Progress: one row for each item a player has ticked, and when.
-- Unticking removes the row.
CREATE TABLE IF NOT EXISTS progress (
  player_email text NOT NULL REFERENCES players(email) ON DELETE CASCADE,
  item_id      text NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  ticked_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_email, item_id)
);

-- Starting list: the to-dos from the design preview.
INSERT INTO items (id, position, kind, phase, text, category, required, milestone, link1_url, link1_label, link2_url, link2_label) VALUES
('practice',   10, 'task', 'Phase 1 · Getting oriented', 'Come to your first practice', 'skill', false, true, NULL, NULL, NULL, NULL),
('waiver',     20, 'task', 'Phase 1 · Getting oriented', 'Complete the club waiver', 'setup', true, false, NULL, NULL, NULL, NULL),
('whatsapp',   30, 'task', 'Phase 1 · Getting oriented', 'Add your photo and name to your WhatsApp profile', 'connect', false, false, NULL, NULL, NULL, NULL),
('sportsyou',  40, 'task', 'Phase 1 · Getting oriented', 'Create a SportsYou account (Team code: TQ38-VSCW)', 'setup', true, false, 'https://sportsyou.com/', 'Open', NULL, NULL),
('rugby101',   50, 'task', 'Phase 1 · Getting oriented', 'Learn the basics of rugby: Rugby 101', 'know', false, false, 'https://www.youtube.com/watch?v=qZp4KvIhBJk', 'Watch', NULL, NULL),
('cleats',     60, 'task', 'Phase 1 · Getting oriented', 'Buy cleats', 'setup', true, true, 'https://www.joesnewbalanceoutlet.com/men/shoes/cleats/', 'Shop', NULL, NULL),
('tip-cleats', 65, 'tip',  'Phase 1 · Getting oriented', 'Cleats: 442s and Tekelas are great options. Otherwise, standard soccer cleats work well.', 'setup', false, false, NULL, NULL, NULL, NULL),
('mouthguard', 70, 'task', 'Phase 1 · Getting oriented', 'Buy a mouthguard', 'setup', true, true, NULL, NULL, NULL, NULL),
('social',     80, 'task', 'Phase 1 · Getting oriented', 'Go to your first Gotham social', 'connect', false, true, NULL, NULL, NULL, NULL),
('dues',       90, 'task', 'Phase 1 · Getting oriented', 'Pay your dues ($225)', 'setup', true, true, NULL, NULL, NULL, NULL),
('tip-dues',   95, 'tip',  'Phase 1 · Getting oriented', 'Financial help: Gotham is committed to making rugby accessible for its members. If you need financial assistance, please reach out to our Treasurer or President.', 'setup', false, false, NULL, NULL, NULL, NULL),
('bridge',    100, 'task', 'Phase 1 · Getting oriented', 'Download the Bridge workout app (unlocks once your dues are paid)', 'skill', false, false, NULL, NULL, NULL, NULL),
('shorts',    110, 'task', 'Phase 2 · Learning the game and your role', 'Buy rugby shorts', 'kit', false, false, NULL, NULL, NULL, NULL),
('positions', 120, 'task', 'Phase 2 · Learning the game and your role', 'Learn the 15 positions in 10 minutes', 'know', false, false, 'https://www.youtube.com/watch?v=KguWIJlviXg', 'Watch', NULL, NULL),
('pass',      130, 'task', 'Phase 2 · Learning the game and your role', 'Perfect your rugby pass', 'skill', false, false, 'https://www.youtube.com/watch?v=TVdt5quioaI', 'Watch', 'https://www.youtube.com/watch?v=vp_ulER6RKQ', 'Progression'),
('tackling',  140, 'task', 'Phase 2 · Learning the game and your role', 'Learn why tackling matters', 'skill', false, false, 'https://www.youtube.com/watch?v=uQ9iQe_-aWw', 'Watch', 'https://www.youtube.com/watch?v=VPz3QGBpSEo', 'Progression'),
('ruck',      150, 'task', 'Phase 2 · Learning the game and your role', 'Understand the basics of a ruck', 'know', false, false, 'https://www.youtube.com/watch?v=jNL6IFo0RYY', 'Watch', NULL, NULL),
('cohort',    160, 'task', 'Phase 2 · Learning the game and your role', 'Connect with a member of your cohort outside practice', 'connect', false, false, NULL, NULL, NULL, NULL),
('playbook',  170, 'task', 'Phase 3 · Building confidence and connection', 'Read the Gotham playbook', 'know', false, false, NULL, NULL, NULL, NULL),
('fullmatch', 180, 'task', 'Phase 3 · Building confidence and connection', 'Watch your first full rugby match', 'know', false, false, 'https://www.youtube.com/watch?v=RQUy1eyns_Y', 'Watch', 'https://docs.google.com/document/d/1nabnbKVwBuLSrA5dBOYjuWcMKhLXsCgOODXkYHlOO9c/edit?usp=sharing', 'Bingo card'),
('tip-watch', 190, 'tip',  'Phase 3 · Building confidence and connection', 'Where to watch: Create a Peacock account to stream international matches, or search YouTube for full matches and highlights.', 'know', false, false, NULL, NULL, NULL, NULL),
('veteran',   200, 'task', 'Phase 3 · Building confidence and connection', 'Ask a veteran player about their first rugby match', 'connect', false, false, NULL, NULL, NULL, NULL),
('cipp',      210, 'task', 'Phase 4 · The finish line', 'Get CIPP''d before your first game', 'setup', true, true, 'https://drive.google.com/file/d/1oXusX21RFSYCeoWVfM-YSdXbVS1w8Vql/view?usp=sharing', 'Instructions', NULL, NULL),
('tip-cipp',  215, 'tip',  'Phase 4 · The finish line', 'Financial help: Gotham is committed to making rugby accessible for its members. If you need financial assistance, please reach out to our Treasurer or President.', 'setup', false, false, NULL, NULL, NULL, NULL),
('firstmatch',220, 'task', 'Phase 4 · The finish line', 'Play your first match and stay for the Third Half', 'match', true, true, NULL, NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;
