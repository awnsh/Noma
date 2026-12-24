-- One row per typing test started, finished or shared (worker/index.ts).
-- The columns after `event` are filled in for finished tests only.
CREATE TABLE typing_events (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  typist_type TEXT,
  keyboard TEXT,
  extra INTEGER,
  wrong INTEGER,
  missed INTEGER,
  swapped INTEGER,
  letters INTEGER,
  wpm INTEGER
);

-- What `npm run stats` prints: one row per keyboard, mistakes per 100 letters.
CREATE VIEW typing_stats AS
SELECT
  coalesce(keyboard, '(' || event || ')') AS keyboard,
  count(*) AS tests,
  round(100.0 * sum(extra) / sum(letters), 2) AS extra,
  round(100.0 * sum(wrong) / sum(letters), 2) AS wrong,
  round(100.0 * sum(missed) / sum(letters), 2) AS missed,
  round(100.0 * sum(swapped) / sum(letters), 2) AS swapped,
  round(avg(wpm)) AS wpm
FROM typing_events
GROUP BY 1;
