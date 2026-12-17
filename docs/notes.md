# Week 3 notes

Short answers to the end-of-week questions, in my own words, plus things I want to remember.

## Why does creating an order need one transaction?

Creating an order is several writes: lower stock for each product, insert the order, insert
the items. If the app crashes or one product is out of stock halfway, without a transaction
the first product's stock is already lowered but there is no order. Stock is "sold" to nobody.
In a transaction either everything is saved or nothing is (atomicity).
`scripts/transaction-demo.ts` step 2 shows the broken version without a transaction.

Inside the transaction I lower stock with a conditional update
(`UPDATE products SET stock = stock - 2 WHERE id = 1 AND stock >= 2`). If it updates 0 rows
there isn't enough stock, I throw, and Prisma rolls back. Because the check and the change
are one statement, two people buying the last item can't both win.

Products are updated in id order, so two orders with the same products lock the rows in the
same order and can't wait for each other forever (deadlock).

## How do you find and fix an N+1 query?

Turn on query logging (`PRISMA_LOG_QUERIES=true`) and load one page. If one request runs
1 query for the list and then 1 more per row (51 queries for 50 orders), that's N+1.
Fix: load the relation for the whole page at once with `include` / `select` of the relation
(Prisma then runs `WHERE id IN (...)`) or a JOIN. My orders list went from 51 queries to 2.

## When is cursor pagination better than offset?

`OFFSET 90000` still reads and throws away 90,000 rows, so deep pages get slow, and if new
rows are inserted while someone is paging, rows shift and they see duplicates or miss some.
A cursor (`WHERE id < last_seen_id ORDER BY id DESC LIMIT 20`) jumps straight there using the
index, so every page is equally fast: 28 ms vs 0.08 ms on 101k rows. Good for infinite scroll
and feeds. Offset is still fine when the UI needs page numbers and a total, and nobody goes
to page 4,500.

## When would I pick MongoDB instead of PostgreSQL?

When the data is a self-contained document whose shape differs a lot between items (a
product catalog where every category has different specs, CMS content, logs) and is usually
read as a whole. For orders, money and stock I'd keep PostgreSQL: relations, constraints and
transactions matter more there. More in `docs/mongodb-vs-postgres.md`.

## Other things to remember

- `201` for create, `204` for delete without body, `409` conflict, `422` validation.
- `PUT`/`DELETE` are idempotent, `POST` is not. An `Idempotency-Key` makes a POST safe to retry.
- Adding a field to a response is safe; renaming or removing one breaks clients -> new version.
- `include` adds a relation, `select` picks exactly the fields (and can also pick relations).
- `prisma migrate dev` makes and applies migrations locally; `prisma migrate deploy` only
  applies committed ones (servers).
- `$queryRaw` with `${value}` sends parameters, safe. `$queryRawUnsafe` with string
  concatenation is how SQL injection happens.
- Composite index `(customer_id, created_at)`: equality column first, then the sort column.
  Indexes make writes slower, so only for real queries.
- Prisma 7 needs a driver adapter (`@prisma/adapter-pg`); pool size is the pg `max` option,
  the old `?connection_limit=` URL option is gone.
- Nest 12 projects are ESM: imports end in `.js`, and the Prisma generator needs
  `moduleFormat = "esm"`.
- class-validator: nested arrays need `@ValidateNested({ each: true })` and `@Type(() => ...)`,
  otherwise nothing inside is checked. `@IsOptional()` lets `null` through.
