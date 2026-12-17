-- 001_store_products.sql
-- Play Store-style Product Marketplace table for VSSIT Solutions

CREATE TABLE IF NOT EXISTS store_products (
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
  downloads_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_products_official_created
  ON store_products (is_official DESC, created_at DESC, id ASC);

CREATE INDEX IF NOT EXISTS idx_store_products_category
  ON store_products (category);
