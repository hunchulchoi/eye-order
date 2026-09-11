CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE clinics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  status text NOT NULL CHECK (status IN ('ACTIVE', 'SUSPENDED')),
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  login_id text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('HQ', 'CLINIC')),
  clinic_id uuid REFERENCES clinics(id) ON DELETE RESTRICT,
  status text NOT NULL CHECK (status IN ('ACTIVE', 'SUSPENDED')),
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((role = 'HQ' AND clinic_id IS NULL) OR (role = 'CLINIC' AND clinic_id IS NOT NULL))
);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('LENS', 'SOLUTION')),
  name text NOT NULL,
  sale_status text NOT NULL CHECK (sale_status IN ('ACTIVE', 'SUSPENDED')),
  option_profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (type, name)
);

CREATE TABLE clinic_product_prices (
  clinic_id uuid NOT NULL REFERENCES clinics(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  updated_by uuid REFERENCES accounts(id) ON DELETE RESTRICT,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (clinic_id, product_id)
);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no text NOT NULL UNIQUE,
  clinic_id uuid NOT NULL REFERENCES clinics(id) ON DELETE RESTRICT,
  type text NOT NULL CHECK (type IN ('LENS', 'SOLUTION')),
  category text NOT NULL DEFAULT 'ORDER' CHECK (category IN ('ORDER', 'EXCHANGE')),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name_snapshot text NOT NULL,
  customer_name text,
  delivery_type text NOT NULL CHECK (delivery_type IN ('CLINIC', 'DIRECT')),
  memo text NOT NULL DEFAULT '' CHECK (char_length(memo) <= 500),
  status text NOT NULL CHECK (status IN ('SUBMITTED', 'CONFIRMED', 'READY', 'SHIPPED', 'CANCELLED')),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  exchange_original_order_id uuid REFERENCES orders(id) ON DELETE RESTRICT,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  is_demo boolean NOT NULL DEFAULT true
);
CREATE INDEX orders_clinic_submitted_idx ON orders (clinic_id, submitted_at DESC);
CREATE INDEX orders_clinic_status_submitted_idx ON orders (clinic_id, status, submitted_at DESC);

CREATE TABLE lens_eyes (
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  side text NOT NULL CHECK (side IN ('R', 'L')),
  base_curve numeric(3, 1) NOT NULL CHECK (base_curve IN (8.0, 8.5, 9.0)),
  power numeric(3, 1) NOT NULL CHECK (power IN (-1.0, 0.0, 1.0)),
  diameter numeric(4, 1) NOT NULL CHECK (diameter IN (10.0, 10.5, 11.0)),
  color text NOT NULL CHECK (color IN ('CLEAR', 'BLUE')),
  engraving text NOT NULL DEFAULT '' CHECK (char_length(engraving) <= 20),
  PRIMARY KEY (order_id, side)
);

CREATE TABLE solution_details (
  order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE RESTRICT,
  box_quantity integer NOT NULL CHECK (box_quantity BETWEEN 1 AND 999)
);

CREATE TABLE order_deliveries (
  order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE RESTRICT,
  delivery_type text NOT NULL CHECK (delivery_type IN ('CLINIC', 'DIRECT')),
  recipient text,
  contact text,
  address text,
  CHECK (delivery_type = 'CLINIC' OR (recipient IS NOT NULL AND contact IS NOT NULL AND address IS NOT NULL))
);

CREATE TABLE shipments (
  order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE RESTRICT,
  carrier text NOT NULL,
  tracking_no text NOT NULL,
  shipped_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  actor_id uuid REFERENCES accounts(id) ON DELETE RESTRICT,
  actor_role text NOT NULL CHECK (actor_role IN ('HQ', 'CLINIC', 'SYSTEM')),
  action text NOT NULL,
  from_status text,
  to_status text,
  reason text,
  request_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_events_order_created_idx ON order_events (order_id, created_at);

CREATE TABLE order_corrections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  actor_id uuid NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  reason text NOT NULL,
  changed_fields jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE idempotency_records (
  clinic_id uuid NOT NULL REFERENCES clinics(id) ON DELETE RESTRICT,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 128),
  request_digest text NOT NULL,
  result_reference text,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (clinic_id, key)
);
