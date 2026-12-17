# The product catalog in PostgreSQL vs MongoDB

I built the product part of the shop twice: with Prisma on PostgreSQL (`prisma/schema.prisma`)
and with Mongoose on MongoDB (`mongo/models.ts`, demo output in `docs/proof/mongo-demo.txt`).

## Same data, two shapes

**PostgreSQL:** three tables and a join to read a product with its categories.

```
products (id, sku, name, price_cents, stock, ...)
categories (id, name, slug)
product_categories (product_id, category_id)    -- many-to-many
```

**MongoDB:** one document per product. Variants and specs are inside it, the category is an id.

```json
{
  "sku": "TSH-BASIC",
  "name": "Basic cotton T-shirt",
  "priceCents": 45000,
  "category": "6b23a6fe96c431d92f441826",
  "specs": { "material": "100% cotton", "fit": "regular" },
  "variants": [
    { "sku": "TSH-BLK-M", "color": "black", "size": "M", "stock": 12 },
    { "sku": "TSH-WHT-M", "color": "white", "size": "M", "stock": 7 }
  ]
}
```

## Embed or reference?

| Data | Choice | Why |
| --- | --- | --- |
| variants (color/size/stock) | embedded | always shown with the product, nobody else uses them, small list |
| specs | embedded `Map` | every product type has different keys (a T-shirt has `material`, earbuds have `battery`); in SQL this would be extra columns or a JSONB column |
| category | reference (`ObjectId`, `ref: 'Category'`) | shared by many products; renaming a category should change one document, not every product |
| orders (if I moved them) | reference the customer, embed the items | items belong to one order; customers are shared |

Rule I used: embed what you read together and what belongs to one parent; reference what is
shared or grows without limit.

## What was the same and what was different

| | Prisma + PostgreSQL | Mongoose + MongoDB |
| --- | --- | --- |
| Schema | in the database, changed with migrations | in the app (Mongoose); the database accepts any shape |
| Validation | DTOs + NOT NULL / UNIQUE / CHECK in the DB | Mongoose validators (`min`, `required`, `enum`) before saving |
| Relations | foreign keys, `include` | `ref` + `populate()` (an extra query, no foreign key check) |
| "Only sell if in stock" | `UPDATE ... WHERE stock >= qty` | `updateOne({ variants: { $elemMatch: { sku, stock: { $gte: 1 } } } }, { $inc: { 'variants.$.stock': -1 } })` |
| Reports | SQL: JOIN, GROUP BY, window functions | aggregation pipeline: `$unwind`, `$group`, `$lookup` |
| Changing the shape | new migration | just write the new field (old documents don't have it) |
| Transactions across many records | normal, everywhere | possible (needs a replica set), but the design tries to keep one change in one document |

## When I would use which

- **PostgreSQL:** orders, payments, stock, anything with relations and money where all-or-nothing
  transactions and constraints matter. That's why the Orders API uses it.
- **MongoDB:** data whose shape changes a lot or differs per item (product catalog with very
  different specs, CMS content, event logs), read as one whole document.
- **Redis:** not a main database. Fast temporary data in memory: caching a product page,
  sessions, rate limit counters, job queues (BullMQ). I only read about it this week, I
  haven't used it yet (it comes in Week 8).
