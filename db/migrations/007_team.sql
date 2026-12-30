BEGIN;
INSERT INTO roles(name,description) VALUES ('staff','Editorial and support team'),('superadmin','Team access management') ON CONFLICT DO NOTHING;
ALTER TABLE users ADD COLUMN IF NOT EXISTS disabled_at timestamptz;
ALTER TABLE user_sessions ADD COLUMN IF NOT EXISTS team_login boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS contact_messages (
 id serial PRIMARY KEY, sender text NOT NULL, email text NOT NULL, phone text NOT NULL,
 message text NOT NULL, status text NOT NULL DEFAULT 'New' CHECK(status IN ('New','In progress','Resolved')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS editorial_posts (
 slug text PRIMARY KEY, article jsonb NOT NULL, published boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS site_copy (page text PRIMARY KEY, title text NOT NULL, intro text NOT NULL);
COMMIT;
