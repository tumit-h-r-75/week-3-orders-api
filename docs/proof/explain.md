# Making a slow query fast with an index

**Query:** a customer's latest 20 orders. This is what
`GET /v1/orders?customerId=42&sort=-createdAt&limit=20` runs.

```sql
SELECT id, status, total_cents, created_at
FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

**Data:** 101,005 orders (1,000 from the seed + 100,000 from `npm run seed:big`),
200 customers, so about 500 orders per customer.

Full output: [explain-before.txt](explain-before.txt) and [explain-after.txt](explain-after.txt)
(`npm run explain`, PostgreSQL 17 in Docker on my laptop).

## Before: no index on customer_id

```
Limit
  ->  Sort  (Sort Method: top-N heapsort)
        ->  Seq Scan on orders
              Filter: (customer_id = 42)
              Rows Removed by Filter: 100497
Buffers: shared hit=749
Execution Time: 10.045 ms
```

Postgres read the **whole table** (Seq Scan), threw away 100,497 rows to keep 508,
then sorted those 508 to get the newest 20.

## The fix

Migration `20261217090821_add_orders_customer_created_at_index`:

```sql
CREATE INDEX "orders_customer_id_created_at_idx" ON "orders"("customer_id", "created_at");
```

(in `schema.prisma`: `@@index([customerId, createdAt])`)

Column order matters. `customer_id` comes first because the query filters on it with `=`;
inside one customer the index is already sorted by `created_at`, so the newest orders
can be read straight off the end of the index. An index on `(created_at, customer_id)`
would not help this query much.

## After

```
Limit
  ->  Incremental Sort  (Presorted Key: created_at)
        ->  Index Scan Backward using orders_customer_id_created_at_idx on orders
              Index Cond: (customer_id = 42)
              rows=21
Buffers: shared hit=31 read=4
Execution Time: 0.948 ms
```

| | Before | After |
| --- | --- | --- |
| Plan | Seq Scan + Sort | Index Scan Backward |
| Rows looked at | 101,005 | 21 |
| Buffers (8 kB pages) | 749 | 35 |
| Execution time | 10.0 ms | 0.95 ms (about 10x faster) |

The gap grows with the table: a Seq Scan gets slower with every new order, the index
scan stays about the same.

**Something I noticed:** the plan still has a small "Incremental Sort" step. That's because
the query also sorts by `id DESC` (the tie-breaker that keeps pages stable) and `id` is not
in the index. It only sorts the 21 rows it already got in `created_at` order, so it costs
almost nothing. `(customer_id, created_at, id)` would remove it, but a bigger index costs
more on every insert, so I left it.

## The cost of an index

Every insert into `orders` now also writes to this index, and it takes disk space.
That's why I added an index for a query the API really runs, not for every column.
`status` alone has only 4 values and is not indexed.

## Offset vs cursor pagination (same file)

Page 4,500 of 20 orders, newest first:

| | Plan | Execution time |
| --- | --- | --- |
| `ORDER BY id DESC OFFSET 89980 LIMIT 20` | Index Scan Backward on orders_pkey, **90,000 rows read** then thrown away | 28.0 ms |
| `WHERE id < 11027 ORDER BY id DESC LIMIT 20` | Index Scan Backward with Index Cond, **20 rows read** | 0.08 ms |

OFFSET still has to walk past every skipped row, so deep pages get slower and slower.
The cursor version jumps straight to the right place in the primary key index.
That's why `GET /v1/orders?paginate=cursor` exists. Offset is still fine for the first few
pages and when the UI needs page numbers and a total.
