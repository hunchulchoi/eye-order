CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS orders_order_no_trgm_idx ON orders USING gin (order_no gin_trgm_ops);
CREATE INDEX IF NOT EXISTS clinics_name_trgm_idx ON clinics USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS products_name_trgm_idx ON products USING gin (name gin_trgm_ops);
