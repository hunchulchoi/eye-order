-- Orders contain demo delivery fields and expire after 30 days.  Audit events
-- are deliberately non-identifying and may remain for 90 days, so sever only
-- their order reference when the order is removed.
ALTER TABLE order_events ALTER COLUMN order_id DROP NOT NULL;
ALTER TABLE order_events DROP CONSTRAINT order_events_order_id_fkey;
ALTER TABLE order_events
  ADD CONSTRAINT order_events_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
