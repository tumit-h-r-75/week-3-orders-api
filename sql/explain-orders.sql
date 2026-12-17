-- The query behind GET /v1/orders?customerId=42&sort=-createdAt&limit=20
-- ("this customer's latest orders"). Run before and after the index migration.
\echo 'Customer 42, latest 20 orders'
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, status, total_cents, created_at
FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 20;

\echo 'Offset pagination, page 4500 (OFFSET 89980)'
EXPLAIN (ANALYZE)
SELECT id, status, total_cents, created_at
FROM orders
ORDER BY id DESC
OFFSET 89980 LIMIT 20;

-- the cursor is the id of the last row on the page before (page 4499)
SELECT id AS cursor FROM orders ORDER BY id DESC OFFSET 89979 LIMIT 1 \gset
\echo 'Cursor pagination, same rows (WHERE id < ' :cursor ')'
EXPLAIN (ANALYZE)
SELECT id, status, total_cents, created_at
FROM orders
WHERE id < :cursor
ORDER BY id DESC
LIMIT 20;
