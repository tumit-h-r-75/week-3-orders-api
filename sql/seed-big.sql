-- Adds 100,000 extra orders (no items) so slow queries become visible.
-- Only for the index experiment; run `npx prisma db seed` to go back to clean data.
INSERT INTO orders (customer_id, status, total_cents, created_at, updated_at)
SELECT (random() * 199)::int + 1,
       (ARRAY['PENDING','PAID','PAID','SHIPPED','SHIPPED','CANCELLED'])[floor(random() * 6)::int + 1]::"OrderStatus",
       ((random() * 5000)::int + 5) * 100,
       timestamptz '2025-01-01' + random() * interval '700 days',
       now()
FROM generate_series(1, 100000);

-- refresh the planner's statistics after a big insert
ANALYZE orders;

SELECT COUNT(*) AS orders_now FROM orders;
