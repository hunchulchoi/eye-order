import 'server-only';

import { databasePool } from './database';

export const minimumCharacters = 2;
export const maximumResults = 10;

export type HqSearchSuggestion = { kind: 'ORDER' | 'CLINIC' | 'PRODUCT'; id: string; label: string; detail: string; href: string };

function normalizedQuery(value: string | null) {
  const query = value?.replaceAll(/\s+/g, '') ?? '';
  if ([...query].length < minimumCharacters || [...query].length > 100) throw new Error('VALIDATION_ERROR');
  return query;
}

export async function findHqSuggestions(url: URL): Promise<HqSearchSuggestion[]> {
  const query = normalizedQuery(url.searchParams.get('q'));
  const pool = databasePool();
  const result = await pool.query<HqSearchSuggestion>(
    `WITH candidate_orders AS (
       SELECT 'ORDER'::text AS kind, o.id::text AS id, o.order_no AS label,
              c.name || ' · ' || o.product_name_snapshot AS detail,
              '/admin/orders/' || o.id::text AS href,
              greatest(similarity(o.order_no, $1), similarity(c.name, $1), similarity(p.name, $1)) AS rank
       FROM orders o JOIN clinics c ON c.id = o.clinic_id JOIN products p ON p.id = o.product_id
       WHERE left(lower(o.order_no), char_length(lower($1))) = lower($1)
          OR left(regexp_replace(lower(c.name), '\\s', '', 'g'), char_length(lower($1))) = lower($1)
          OR left(regexp_replace(lower(p.name), '\\s', '', 'g'), char_length(lower($1))) = lower($1)
          OR left(korean_initials(c.name), char_length($1)) = $1
          OR left(korean_initials(p.name), char_length($1)) = $1
          OR (char_length($1) >= 3 AND (o.order_no % $1 OR c.name % $1 OR p.name % $1))
     ), candidate_clinics AS (
       SELECT 'CLINIC'::text AS kind, c.id::text AS id, c.name AS label, c.code AS detail,
              '/admin/orders?q=' || $1 AS href, similarity(c.name, $1) AS rank
       FROM clinics c
       WHERE left(regexp_replace(lower(c.name), '\\s', '', 'g'), char_length(lower($1))) = lower($1)
          OR left(korean_initials(c.name), char_length($1)) = $1
          OR (char_length($1) >= 3 AND c.name % $1)
     ), candidate_products AS (
       SELECT 'PRODUCT'::text AS kind, p.id::text AS id, p.name AS label,
              CASE WHEN p.type = 'LENS' THEN '렌즈' ELSE '용액' END AS detail,
              '/admin/orders?q=' || $1 AS href, similarity(p.name, $1) AS rank
       FROM products p
       WHERE left(regexp_replace(lower(p.name), '\\s', '', 'g'), char_length(lower($1))) = lower($1)
          OR left(korean_initials(p.name), char_length($1)) = $1
          OR (char_length($1) >= 3 AND p.name % $1)
     )
     SELECT kind, id, label, detail, href FROM (
       SELECT * FROM candidate_orders UNION ALL SELECT * FROM candidate_clinics UNION ALL SELECT * FROM candidate_products
     ) candidates
     ORDER BY rank DESC, label ASC
     LIMIT $2`, [query, maximumResults],
  );
  return result.rows as HqSearchSuggestion[];
}
