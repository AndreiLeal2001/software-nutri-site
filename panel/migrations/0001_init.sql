-- One row per post: the working copy shown as a card on the board.
CREATE TABLE posts (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published', 'archived')),
  version INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'geral',
  cover_image_id TEXT,
  cover_alt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  refs TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(refs)),
  next_review_on TEXT,
  first_approved_on TEXT,
  -- Revision that should be on the site; NULL if never approved or taken down.
  live_revision_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL
) STRICT;

CREATE INDEX posts_by_status ON posts (status, updated_at DESC);

-- Immutable snapshot of what was approved. Publishing (P2) reads from here, never from the working copy.
CREATE TABLE revisions (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts (id),
  snapshot TEXT NOT NULL CHECK (json_valid(snapshot)),
  approved_at TEXT NOT NULL,
  approved_by TEXT NOT NULL
) STRICT;

CREATE INDEX revisions_by_post ON revisions (post_id, approved_at DESC);

-- Base64 text instead of BLOB: D1 returns BLOBs as arrays of numbers, too costly for the CPU limit.
CREATE TABLE images (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts (id),
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL
) STRICT;

CREATE INDEX images_by_post ON images (post_id);

-- Single row: the byline used on every post.
CREATE TABLE author (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT '',
  crn TEXT NOT NULL DEFAULT ''
) STRICT;

INSERT INTO author (id) VALUES (1);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  post_id TEXT,
  detail TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(detail))
) STRICT;

CREATE TRIGGER audit_log_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

CREATE TRIGGER revisions_no_update BEFORE UPDATE ON revisions
BEGIN SELECT RAISE(ABORT, 'revisions are immutable'); END;

CREATE TRIGGER revisions_no_delete BEFORE DELETE ON revisions
BEGIN SELECT RAISE(ABORT, 'revisions are immutable'); END;
