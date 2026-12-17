-- 005_marketplace_rbac_and_moderation.sql
-- Non-destructive migration introducing RBAC, seller profiles, normalized product
-- lifecycle/media/releases/submissions, email verification columns, and audit logs.
-- Preserves all existing users, user_sessions, store_products (renamed to products),
-- and store_orders data and foreign keys.

-- 1. Extend users with email verification fields
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ NULL;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_verification_token_hash CHAR(64) NULL;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_verification_expires_at TIMESTAMPTZ NULL;

-- 2. Roles & User Roles (multi-role RBAC)
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO roles (name, description) VALUES
  ('customer', 'Regular registered user able to browse, purchase, and apply to become a seller'),
  ('seller', 'Approved third-party software publisher able to submit and manage own products'),
  ('admin', 'Authorized VisualSec administrator able to publish official products and moderate submissions')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role_id
  ON user_roles (role_id);

-- Backfill existing users with customer role
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN roles r
WHERE r.name = 'customer'
ON CONFLICT DO NOTHING;

-- 3. Seller Profiles (separate from users table)
CREATE TABLE IF NOT EXISTS seller_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  publisher_name VARCHAR(140) NOT NULL,
  account_type VARCHAR(24) NOT NULL DEFAULT 'individual'
    CHECK (account_type IN ('individual', 'business')),
  company_name VARCHAR(160) NOT NULL DEFAULT '',
  contact_email VARCHAR(254) NOT NULL,
  contact_number VARCHAR(40) NOT NULL DEFAULT '',
  country_region VARCHAR(100) NOT NULL DEFAULT 'Philippines',
  website_url VARCHAR(500) NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  agreement_accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  review_feedback TEXT NOT NULL DEFAULT '',
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  is_official_company BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_seller_profiles_official_singleton
  ON seller_profiles (is_official_company)
  WHERE is_official_company = TRUE;

CREATE INDEX IF NOT EXISTS idx_seller_profiles_status
  ON seller_profiles (status, created_at DESC);

-- Seed company-controlled official publisher profile for VisualSec
INSERT INTO seller_profiles (
  user_id, publisher_name, account_type, company_name, contact_email,
  contact_number, country_region, website_url, description,
  agreement_accepted_at, status, is_official_company
)
SELECT
  NULL,
  'VisualSec',
  'business',
  'Visual Security System Information Technology Solutions',
  'support@visualsec.solutions',
  '+63 956 188 6605',
  'Philippines',
  'https://visualsec.solutions',
  'Official software products developed and maintained by VisualSec.',
  NOW(),
  'approved',
  TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM seller_profiles WHERE is_official_company = TRUE
);

-- 4. Product Categories
CREATE TABLE IF NOT EXISTS product_categories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO product_categories (slug, name, sort_order) VALUES
  ('iptv-media', 'IPTV & Media', 1),
  ('isp-billing', 'ISP & Billing', 2),
  ('ai-automation', 'AI & Automation', 3),
  ('network-security', 'Network Security', 4),
  ('developer-tools', 'Developer Tools', 5),
  ('utilities', 'Utilities', 6),
  ('other', 'Other', 7)
ON CONFLICT (slug) DO NOTHING;

-- 5. Non-destructively rename store_products -> products (if not already renamed)
-- PostgreSQL automatically preserves existing data, sequences, and store_orders FK.
DO $$
BEGIN
  IF to_regclass('public.products') IS NULL
     AND to_regclass('public.store_products') IS NOT NULL THEN
    ALTER TABLE store_products RENAME TO products;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(140) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  publisher VARCHAR(120) NOT NULL,
  is_official BOOLEAN NOT NULL DEFAULT FALSE,
  category VARCHAR(80) NOT NULL,
  platform VARCHAR(100) NOT NULL DEFAULT 'Cross-Platform',
  version VARCHAR(40) NOT NULL DEFAULT '1.0.0',
  subtitle VARCHAR(220) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  icon_url VARCHAR(500) NOT NULL DEFAULT '',
  download_url VARCHAR(500) NOT NULL DEFAULT '',
  website_url VARCHAR(500) NOT NULL DEFAULT '',
  contact_email VARCHAR(254) NOT NULL DEFAULT '',
  license_type VARCHAR(80) NOT NULL DEFAULT 'Authorized License',
  cta_label VARCHAR(100) NOT NULL DEFAULT 'Inquire About Solution',
  licensing_heading VARCHAR(160) NOT NULL DEFAULT 'Software licensing',
  licensing_description TEXT NOT NULL DEFAULT '',
  price_centavos INTEGER NOT NULL DEFAULT 49900,
  currency VARCHAR(8) NOT NULL DEFAULT 'PHP',
  downloads_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Extend products with ownership, attribution, lifecycle, technical, pricing, and support fields
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS seller_profile_id INTEGER NULL REFERENCES seller_profiles(id) ON DELETE SET NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS owner_user_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS category_id INTEGER NULL REFERENCES product_categories(id) ON DELETE SET NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS publisher_type VARCHAR(24) NOT NULL DEFAULT 'third_party';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'published';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS pricing_model VARCHAR(16) NOT NULL DEFAULT 'paid';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS supported_os JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS system_requirements TEXT NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS release_notes TEXT NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS documentation_url VARCHAR(500) NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS documentation_notes TEXT NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS support_email VARCHAR(254) NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS support_website_url VARCHAR(500) NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS cover_image_url VARCHAR(500) NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS review_feedback TEXT NOT NULL DEFAULT '';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS copyright_confirmed_at TIMESTAMPTZ NULL;

-- Add check constraints idempotently
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_status_check'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT products_status_check
      CHECK (status IN ('draft', 'pending_review', 'changes_requested', 'approved', 'published', 'rejected', 'suspended', 'archived'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_publisher_type_check'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT products_publisher_type_check
      CHECK (publisher_type IN ('official', 'third_party'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_pricing_model_check'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT products_pricing_model_check
      CHECK (pricing_model IN ('free', 'paid'));
  END IF;
END $$;

-- Backfill existing official products cleanly
UPDATE products p
SET
  publisher_type = CASE WHEN p.is_official THEN 'official' ELSE 'third_party' END,
  seller_profile_id = CASE
    WHEN p.is_official AND p.seller_profile_id IS NULL THEN
      (SELECT id FROM seller_profiles WHERE is_official_company = TRUE LIMIT 1)
    ELSE p.seller_profile_id
  END,
  category_id = COALESCE(
    p.category_id,
    (SELECT c.id FROM product_categories c WHERE c.name = p.category LIMIT 1)
  ),
  published_at = CASE
    WHEN p.status = 'published' AND p.published_at IS NULL THEN p.created_at
    ELSE p.published_at
  END
WHERE p.seller_profile_id IS NULL
   OR p.category_id IS NULL
   OR (p.is_official AND p.publisher_type <> 'official')
   OR (p.status = 'published' AND p.published_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_products_status_official
  ON products (status, is_official DESC, created_at DESC, id ASC);

CREATE INDEX IF NOT EXISTS idx_products_owner_user_id
  ON products (owner_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_seller_profile_id
  ON products (seller_profile_id);

-- 6. Product Media (logo, cover, screenshots)
CREATE TABLE IF NOT EXISTS product_media (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  media_type VARCHAR(24) NOT NULL CHECK (media_type IN ('logo', 'cover', 'screenshot')),
  file_url VARCHAR(500) NOT NULL,
  alt_text VARCHAR(200) NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_media_product_id
  ON product_media (product_id, media_type, sort_order);

-- 7. Product Releases (quarantined and approved software files)
CREATE TABLE IF NOT EXISTS product_releases (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  version VARCHAR(40) NOT NULL,
  release_notes TEXT NOT NULL DEFAULT '',
  original_filename VARCHAR(255) NOT NULL DEFAULT '',
  storage_zone VARCHAR(24) NOT NULL DEFAULT 'quarantine'
    CHECK (storage_zone IN ('quarantine', 'approved', 'external', 'license_kit')),
  storage_filename VARCHAR(255) NOT NULL DEFAULT '',
  external_url VARCHAR(500) NOT NULL DEFAULT '',
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  sha256_hash CHAR(64) NOT NULL DEFAULT '',
  scan_status VARCHAR(24) NOT NULL DEFAULT 'pending_scan'
    CHECK (scan_status IN ('pending_scan', 'clean', 'flagged', 'scanner_unavailable')),
  scan_details TEXT NOT NULL DEFAULT '',
  release_status VARCHAR(32) NOT NULL DEFAULT 'draft'
    CHECK (release_status IN ('draft', 'pending_review', 'changes_requested', 'approved', 'published', 'rejected', 'suspended', 'archived')),
  uploaded_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_releases_product_id
  ON product_releases (product_id, created_at DESC);

-- 8. Product Submissions (review history, admin feedback & seller notifications)
CREATE TABLE IF NOT EXISTS product_submissions (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  release_id INTEGER NULL REFERENCES product_releases(id) ON DELETE SET NULL,
  submitted_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  submission_type VARCHAR(32) NOT NULL DEFAULT 'initial'
    CHECK (submission_type IN ('initial', 'resubmission', 'new_release', 'security_update')),
  status VARCHAR(32) NOT NULL
    CHECK (status IN ('draft', 'pending_review', 'changes_requested', 'approved', 'published', 'rejected', 'suspended', 'archived')),
  admin_feedback TEXT NOT NULL DEFAULT '',
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  seller_notified_at TIMESTAMPTZ NULL,
  seller_read_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_submissions_product_id
  ON product_submissions (product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_submissions_status
  ON product_submissions (status, created_at DESC);

-- 9. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_user_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(40) NOT NULL,
  target_id VARCHAR(64) NOT NULL DEFAULT '',
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor
  ON audit_logs (actor_user_id, created_at DESC);
