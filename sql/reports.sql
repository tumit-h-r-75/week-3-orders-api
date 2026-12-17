-- Week 3 SQL practice on the shop data (run after `npx prisma db seed`).
-- npm run reports  ->  output saved in docs/proof/reports-output.txt
-- Cancelled orders are not revenue, so most queries skip them.

\echo '1) Monthly revenue in 2026 (GROUP BY + aggregates)'
SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') AS month,
       COUNT(*)                                            AS orders,
       (SUM(total_cents) / 100.0)::numeric(12,2)          AS revenue
FROM orders
WHERE status <> 'CANCELLED'
  AND created_at >= '2026-01-01' AND created_at < '2027-01-01'
GROUP BY 1
ORDER BY 1;

\echo '2) Top 5 customers by money spent (INNER JOIN + GROUP BY + HAVING)'
SELECT u.id, u.name,
       COUNT(o.id)             AS orders,
       (SUM(o.total_cents) / 100.0)::numeric(12,2) AS spent
FROM users u
JOIN orders o ON o.customer_id = u.id
WHERE o.status <> 'CANCELLED'
GROUP BY u.id, u.name
HAVING COUNT(o.id) >= 3
ORDER BY spent DESC
LIMIT 5;

\echo '3) Products that were never sold (LEFT JOIN, keep rows with no match)'
SELECT p.id, p.sku, p.name, p.stock
FROM products p
LEFT JOIN order_items oi ON oi.product_id = p.id
WHERE oi.id IS NULL
ORDER BY p.id;

\echo '4) Latest order of each customer (window function ROW_NUMBER), first 10 customers'
SELECT customer_id, order_id, status, created_at
FROM (
  SELECT o.customer_id,
         o.id AS order_id,
         o.status,
         o.created_at,
         ROW_NUMBER() OVER (PARTITION BY o.customer_id ORDER BY o.created_at DESC) AS rn
  FROM orders o
) ranked
WHERE rn = 1
ORDER BY customer_id
LIMIT 10;

\echo '5) Running revenue through the year (CTE + SUM() OVER)'
WITH monthly AS (
  SELECT date_trunc('month', created_at) AS month,
         SUM(total_cents)                AS revenue_cents
  FROM orders
  WHERE status <> 'CANCELLED'
    AND created_at >= '2026-01-01' AND created_at < '2027-01-01'
  GROUP BY 1
)
SELECT to_char(month, 'YYYY-MM')                          AS month,
       (revenue_cents / 100.0)::numeric(12,2)                          AS revenue,
       (SUM(revenue_cents) OVER (ORDER BY month) / 100.0)::numeric(12,2) AS running_total
FROM monthly
ORDER BY month;

\echo '6) Customers who spent more than the average customer (subquery)'
SELECT u.id, u.name, (SUM(o.total_cents) / 100.0)::numeric(12,2) AS spent
FROM users u
JOIN orders o ON o.customer_id = u.id AND o.status <> 'CANCELLED'
GROUP BY u.id, u.name
HAVING SUM(o.total_cents) > (
  SELECT AVG(per_customer) FROM (
    SELECT SUM(total_cents) AS per_customer
    FROM orders
    WHERE status <> 'CANCELLED'
    GROUP BY customer_id
  ) t
)
ORDER BY spent DESC
LIMIT 10;

\echo '7) Best selling product in each category (RANK over units sold)'
WITH sold AS (
  SELECT c.name AS category, p.name AS product, SUM(oi.quantity) AS units
  FROM order_items oi
  JOIN orders o              ON o.id = oi.order_id AND o.status <> 'CANCELLED'
  JOIN products p            ON p.id = oi.product_id
  JOIN product_categories pc ON pc.product_id = p.id
  JOIN categories c          ON c.id = pc.category_id
  GROUP BY c.name, p.name
)
SELECT category, product, units
FROM (
  SELECT *, RANK() OVER (PARTITION BY category ORDER BY units DESC) AS rnk
  FROM sold
) r
WHERE rnk = 1
ORDER BY category;
