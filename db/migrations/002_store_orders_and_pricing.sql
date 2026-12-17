-- VSSIT Product Store: Paid pricing & payment-gated download orders
-- Applied automatically by lib/store.ts on first access and kept here for documentation.

ALTER TABLE store_products
  ADD COLUMN IF NOT EXISTS price_centavos INTEGER NOT NULL DEFAULT 49900;

ALTER TABLE store_products
  ADD COLUMN IF NOT EXISTS currency VARCHAR(8) NOT NULL DEFAULT 'PHP';

CREATE TABLE IF NOT EXISTS store_orders (
  id SERIAL PRIMARY KEY,
  order_reference VARCHAR(40) NOT NULL UNIQUE,
  product_id INTEGER NOT NULL REFERENCES store_products(id) ON DELETE CASCADE,
  buyer_name VARCHAR(120) NOT NULL,
  buyer_email VARCHAR(254) NOT NULL,
  payment_method VARCHAR(32) NOT NULL,
  payment_account_hint VARCHAR(80) NOT NULL DEFAULT '',
  amount_centavos INTEGER NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'PHP',
  status VARCHAR(24) NOT NULL DEFAULT 'paid',
  license_key VARCHAR(48) NOT NULL UNIQUE,
  download_token VARCHAR(96) NOT NULL UNIQUE,
  downloads_used INTEGER NOT NULL DEFAULT 0,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_orders_product_token
  ON store_orders (product_id, download_token);

CREATE INDEX IF NOT EXISTS idx_store_orders_buyer_email
  ON store_orders (buyer_email);
