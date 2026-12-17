# Database schema

PostgreSQL 17, managed with Prisma migrations (`prisma/migrations`). Table and column
names are snake_case in the database (`order_items.unit_price_cents`) and camelCase in
TypeScript (`unitPriceCents`), mapped with `@@map` / `@map`.

```mermaid
erDiagram
  users ||--o| profiles : "has (1-1)"
  users ||--o{ orders : "places (1-many)"
  orders ||--|{ order_items : "contains"
  products ||--o{ order_items : "sold as"
  products ||--o{ product_categories : ""
  categories ||--o{ product_categories : ""

  users {
    int id PK
    text email UK
    text name
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "soft delete"
  }
  profiles {
    int id PK
    int user_id FK,UK
    text phone
    text address
  }
  categories {
    int id PK
    text name UK
    text slug UK
  }
  products {
    int id PK
    text sku UK
    text name
    int price_cents "CHECK > 0"
    int stock "CHECK >= 0"
    timestamptz deleted_at "soft delete"
  }
  product_categories {
    int product_id PK,FK
    int category_id PK,FK
  }
  orders {
    int id PK
    int customer_id FK
    OrderStatus status
    int total_cents "CHECK >= 0"
    text idempotency_key UK
    timestamptz created_at
  }
  order_items {
    int id PK
    int order_id FK
    int product_id FK
    int quantity "CHECK > 0"
    int unit_price_cents "price at order time"
  }
```

## Why it looks like this

**Relations.** One user has at most one profile (`profiles.user_id` is UNIQUE, so it is
one-to-one). One user has many orders. Products and categories are many-to-many, which
needs the join table `product_categories` with a composite primary key
`(product_id, category_id)`, so the same pair can't be added twice.

**Each fact stored once.** The customer's name lives only in `users`. An order points to
the customer with `customer_id`; it does not copy the name.

**One deliberate copy: the price.** `order_items.unit_price_cents` copies the product price
when the order is placed. If the product gets more expensive next month, old orders and
old revenue reports must not change. `orders.total_cents` is also stored instead of being
summed every time; it is written once in the same transaction as the items.

**Money in cents.** `price_cents INT` instead of a float: `0.1 + 0.2` problems can't happen
and Postgres returns plain numbers.

**Rules inside the database.** NOT NULL, UNIQUE (`email`, `sku`, `idempotency_key`), foreign
keys, and CHECK constraints (`price_cents > 0`, `stock >= 0`, `quantity > 0`). Prisma's
schema language can't express CHECK, so those are in a hand-written migration
(`20261217085459_add_check_constraints`). Even if the API had a bug, the database would
refuse a negative stock.

**Deleting.** Users and products are soft deleted (`deleted_at` is set, the row stays)
because old orders still point to them. The foreign keys from `orders` and `order_items`
are `ON DELETE RESTRICT`, so a hard delete of a customer with orders fails instead of
silently breaking history. Order items are `ON DELETE CASCADE` from their order.

**Audit fields.** `created_at` / `updated_at` on the main tables (`timestamptz`, stored in UTC).

## Migration history

| Migration | What changed |
| --- | --- |
| `20261217085445_init` | all tables, keys, relations |
| `20261217085459_add_check_constraints` | hand-written CHECK constraints |
| `20261217090200_add_order_idempotency_key` | `orders.idempotency_key` + unique index, for safe retries of `POST /orders` |
| `20261217090821_add_orders_customer_created_at_index` | composite index for "a customer's latest orders" (see `docs/proof/explain.md`) |

`npx prisma migrate dev` creates a migration from schema changes during development;
`npx prisma migrate deploy` only applies the committed migrations (that's what a server runs).
