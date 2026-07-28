-- Sprint 28: operational order workspace. Additive commercial facts only.
ALTER TABLE "customer_order"
  ADD COLUMN "priority" text NOT NULL DEFAULT 'normal',
  ADD COLUMN "shipping_status" text NOT NULL DEFAULT 'not_ready',
  ADD COLUMN "tracking_number" text,
  ADD CONSTRAINT "customer_order_priority_check" CHECK ("priority" IN ('normal', 'high')),
  ADD CONSTRAINT "customer_order_shipping_status_check" CHECK ("shipping_status" IN ('not_ready', 'ready_for_pickup', 'prepared', 'shipped', 'completed'));

ALTER TABLE "customer_order_item"
  ADD COLUMN "base_price_minor" integer,
  ADD COLUMN "total_price_minor" integer,
  ADD COLUMN "required_at" timestamptz,
  ADD CONSTRAINT "customer_order_item_price_check" CHECK ("base_price_minor" IS NULL OR "base_price_minor" >= 0),
  ADD CONSTRAINT "customer_order_item_total_price_check" CHECK ("total_price_minor" IS NULL OR "total_price_minor" >= 0);

CREATE INDEX "customer_order_priority_created_idx" ON "customer_order" ("priority", "created_at" DESC);
CREATE INDEX "customer_order_item_fulfillment_idx" ON "customer_order_item" ("fulfillment_status", "required_at");
