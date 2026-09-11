CREATE TABLE export_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  filters jsonb NOT NULL,
  row_count integer NOT NULL CHECK (row_count BETWEEN 0 AND 10000),
  exported_at timestamptz NOT NULL DEFAULT now(),
  is_demo boolean NOT NULL DEFAULT true
);
CREATE INDEX export_audits_exported_at_idx ON export_audits (exported_at DESC);
