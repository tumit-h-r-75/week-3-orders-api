-- Prisma's schema language has no CHECK constraints, so they are added by hand.
-- The database rejects bad rows even if a bug in the API lets them through.

ALTER TABLE "products"
  ADD CONSTRAINT "products_price_cents_positive" CHECK ("price_cents" > 0),
  ADD CONSTRAINT "products_stock_not_negative" CHECK ("stock" >= 0);

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_items_unit_price_positive" CHECK ("unit_price_cents" > 0);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_total_cents_not_negative" CHECK ("total_cents" >= 0);
