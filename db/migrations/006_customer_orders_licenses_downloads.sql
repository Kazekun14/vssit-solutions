-- 006_customer_orders_licenses_downloads.sql
-- Non-destructive migration adding account-bound orders, order_items, payments,
-- licenses, license_activations, and downloads tables with integer minor-unit
-- monetary columns and immutable users.id foreign keys.

-- 1. Extend products with licensing cadence and multi-seat metadata
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS billing_interval VARCHAR(24) NOT NULL DEFAULT 'one_time';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS supports_multiple_licenses BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS max_activations INTEGER NOT NULL DEFAULT 1;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS licensing_scheme VARCHAR(40) NOT NULL DEFAULT 'visualsec_standard';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_billing_interval_check'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT products_billing_interval_check
      CHECK (billing_interval IN ('one_time', 'annual', 'monthly'));
  END IF;
END $$;

-- Preserve product-specific licensing scheme metadata on official products
UPDATE products
SET licensing_scheme = CASE slug
  WHEN 'starstream-server' THEN 'starstream_encrypted_iso'
  WHEN 'starstream-iptv' THEN 'starstream_app_license'
  WHEN 'radiust' THEN 'radiust_isp_license'
  WHEN 'visiondns' THEN 'visiondns_turnkey_license'
  WHEN 'ai-swarm' THEN 'ai_swarm_consultancy_license'
  ELSE licensing_scheme
END
WHERE is_official = TRUE;

-- 2. Orders (account-bound to immutable users.id)
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_reference VARCHAR(40) NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded', 'expired')),
  subtotal_centavos INTEGER NOT NULL CHECK (subtotal_centavos >= 0),
  discount_centavos INTEGER NOT NULL DEFAULT 0 CHECK (discount_centavos >= 0),
  tax_centavos INTEGER NOT NULL DEFAULT 0 CHECK (tax_centavos >= 0),
  total_centavos INTEGER NOT NULL CHECK (total_centavos >= 0),
  currency VARCHAR(8) NOT NULL DEFAULT 'PHP',
  billing_name VARCHAR(120) NOT NULL DEFAULT '',
  billing_company VARCHAR(160) NOT NULL DEFAULT '',
  billing_phone VARCHAR(40) NOT NULL DEFAULT '',
  idempotency_key VARCHAR(128) NULL UNIQUE,
  paid_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_created
  ON orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_status
  ON orders (status, created_at DESC);

-- 3. Order Items (preserves exact price & product details at time of purchase)
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name_snapshot VARCHAR(160) NOT NULL,
  publisher_name_snapshot VARCHAR(140) NOT NULL,
  license_type_snapshot VARCHAR(80) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  unit_price_centavos INTEGER NOT NULL CHECK (unit_price_centavos >= 0),
  total_price_centavos INTEGER NOT NULL CHECK (total_price_centavos >= 0),
  currency VARCHAR(8) NOT NULL DEFAULT 'PHP',
  is_renewal BOOLEAN NOT NULL DEFAULT FALSE,
  renewed_license_id INTEGER NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_order_items_product_id
  ON order_items (product_id);

-- 4. Payments (server-verified transactions with idempotency protection)
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider VARCHAR(40) NOT NULL DEFAULT 'local_sandbox',
  payment_method VARCHAR(32) NOT NULL
    CHECK (payment_method IN ('gcash', 'card', 'bank_transfer')),
  payment_account_hint VARCHAR(80) NOT NULL DEFAULT '',
  amount_centavos INTEGER NOT NULL CHECK (amount_centavos >= 0),
  currency VARCHAR(8) NOT NULL DEFAULT 'PHP',
  status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'failed', 'cancelled', 'refunded', 'expired')),
  provider_reference VARCHAR(120) NOT NULL DEFAULT '',
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  failure_reason TEXT NOT NULL DEFAULT '',
  verified_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order_id
  ON payments (order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payments_user_id
  ON payments (user_id, created_at DESC);

-- 5. Licenses (one unique entitlement per verified order item)
CREATE TABLE IF NOT EXISTS licenses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  order_item_id INTEGER NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE RESTRICT,
  license_key VARCHAR(64) NOT NULL UNIQUE,
  license_type VARCHAR(80) NOT NULL,
  licensing_scheme VARCHAR(40) NOT NULL DEFAULT 'visualsec_standard',
  status VARCHAR(24) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expired', 'suspended', 'revoked')),
  max_activations INTEGER NOT NULL DEFAULT 1 CHECK (max_activations >= 1),
  issued_version VARCHAR(40) NOT NULL DEFAULT '1.0.0',
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NULL,
  restriction_reason TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_licenses_user_product
  ON licenses (user_id, product_id, issued_at DESC);

-- 6. License Activations (supports seat/device tracking where applicable)
CREATE TABLE IF NOT EXISTS license_activations (
  id SERIAL PRIMARY KEY,
  license_id INTEGER NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
  device_identifier VARCHAR(120) NOT NULL,
  device_label VARCHAR(120) NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'deactivated')),
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMPTZ NULL,
  UNIQUE (license_id, device_identifier)
);

CREATE INDEX IF NOT EXISTS idx_license_activations_license_id
  ON license_activations (license_id, status);

-- 7. Downloads (authorized download audit history per user, product, release, license)
CREATE TABLE IF NOT EXISTS downloads (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  release_id INTEGER NULL REFERENCES product_releases(id) ON DELETE SET NULL,
  license_id INTEGER NULL REFERENCES licenses(id) ON DELETE SET NULL,
  version_downloaded VARCHAR(40) NOT NULL DEFAULT '',
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  user_agent VARCHAR(300) NOT NULL DEFAULT '',
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_downloads_user_product
  ON downloads (user_id, product_id, downloaded_at DESC);
