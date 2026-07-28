-- Sprint 27: Customer workspace and internal-order foundation. Additive only.
-- Customer, order and production remain separate aggregates linked by explicit FKs.

CREATE TABLE "customer" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "full_name" text,
  "phone" text NOT NULL,
  "email" text,
  "city" text,
  "fulfillment_preference" text NOT NULL DEFAULT 'not_specified',
  "preferred_transport_company" text,
  "messenger_preference" text,
  "notes" text,
  "status" text NOT NULL DEFAULT 'active',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "archived_at" timestamptz,
  CONSTRAINT "customer_fulfillment_preference_check" CHECK ("fulfillment_preference" IN ('not_specified', 'pickup', 'shipping')),
  CONSTRAINT "customer_status_check" CHECK ("status" IN ('active', 'archived'))
);
CREATE INDEX "customer_phone_idx" ON "customer" ("phone");
CREATE INDEX "customer_active_updated_idx" ON "customer" ("status", "updated_at" DESC);

CREATE TABLE "customer_vehicle" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "customer_id" uuid NOT NULL REFERENCES "customer"("id") ON DELETE RESTRICT,
  "vehicle_body_id" uuid NOT NULL REFERENCES "vehicle_body"("id") ON DELETE RESTRICT,
  "registration_note" text,
  "notes" text,
  "is_primary" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "archived_at" timestamptz
);
CREATE UNIQUE INDEX "customer_vehicle_uq" ON "customer_vehicle" ("customer_id", "vehicle_body_id");

CREATE TABLE "customer_inquiry" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "customer_id" uuid NOT NULL REFERENCES "customer"("id") ON DELETE RESTRICT,
  "source" text NOT NULL,
  "status" text NOT NULL DEFAULT 'new',
  "context" text NOT NULL,
  "vehicle_body_id" uuid REFERENCES "vehicle_body"("id") ON DELETE RESTRICT,
  "sellable_item_id" uuid REFERENCES "sellable_item"("id") ON DELETE RESTRICT,
  "configuration_draft" jsonb,
  "assigned_to_subject" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "closed_at" timestamptz,
  CONSTRAINT "customer_inquiry_source_check" CHECK ("source" IN ('farpost', 'avito', 'website', 'phone', 'messenger', 'walk_in', 'manual')),
  CONSTRAINT "customer_inquiry_status_check" CHECK ("status" IN ('new', 'discussing', 'waiting_customer', 'quoted', 'closed_won', 'closed_lost'))
);
CREATE INDEX "customer_inquiry_customer_idx" ON "customer_inquiry" ("customer_id", "created_at" DESC);
CREATE INDEX "customer_inquiry_status_idx" ON "customer_inquiry" ("status", "created_at" DESC);

CREATE TABLE "customer_order" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "order_number" text NOT NULL,
  "customer_id" uuid NOT NULL REFERENCES "customer"("id") ON DELETE RESTRICT,
  "inquiry_id" uuid REFERENCES "customer_inquiry"("id") ON DELETE RESTRICT,
  "status" text NOT NULL DEFAULT 'draft',
  "fulfillment_method" text NOT NULL,
  "recipient_name" text,
  "recipient_phone" text NOT NULL,
  "destination_city" text,
  "transport_company" text,
  "customer_notes" text,
  "production_authorization_method" text,
  "production_authorized_by_subject" text,
  "production_authorized_at" timestamptz,
  "production_authorization_reason" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "cancelled_at" timestamptz,
  CONSTRAINT "customer_order_number_uq" UNIQUE ("order_number"),
  CONSTRAINT "customer_order_status_check" CHECK ("status" IN ('draft', 'awaiting_confirmation', 'confirmed', 'in_fulfillment', 'completed', 'cancelled')),
  CONSTRAINT "customer_order_fulfillment_check" CHECK ("fulfillment_method" IN ('pickup', 'transport_company')),
  CONSTRAINT "customer_order_authorization_check" CHECK ("production_authorization_method" IS NULL OR "production_authorization_method" IN ('payment_condition_met', 'owner_manual_override')),
  CONSTRAINT "customer_order_shipping_requirements" CHECK ("fulfillment_method" <> 'transport_company' OR ("recipient_name" IS NOT NULL AND "destination_city" IS NOT NULL AND "transport_company" IS NOT NULL))
);
CREATE INDEX "customer_order_customer_idx" ON "customer_order" ("customer_id", "created_at" DESC);
CREATE INDEX "customer_order_status_idx" ON "customer_order" ("status", "created_at" DESC);

CREATE TABLE "customer_order_item" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "customer_order_id" uuid NOT NULL REFERENCES "customer_order"("id") ON DELETE RESTRICT,
  "sellable_item_id" uuid NOT NULL REFERENCES "sellable_item"("id") ON DELETE RESTRICT,
  "selected_product_variant_id" uuid REFERENCES "product_variant"("id") ON DELETE RESTRICT,
  "production_group_id" uuid REFERENCES "production_group"("id") ON DELETE RESTRICT,
  "quantity" integer NOT NULL DEFAULT 1,
  "fulfillment_status" text NOT NULL DEFAULT 'unplanned',
  "accepted_configuration_snapshot" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "cancelled_at" timestamptz,
  CONSTRAINT "customer_order_item_quantity_check" CHECK ("quantity" > 0),
  CONSTRAINT "customer_order_item_fulfillment_check" CHECK ("fulfillment_status" IN ('unplanned', 'reserved', 'production_needed', 'in_production', 'ready', 'cancelled'))
);
CREATE INDEX "customer_order_item_order_idx" ON "customer_order_item" ("customer_order_id");
CREATE INDEX "customer_order_item_group_idx" ON "customer_order_item" ("production_group_id");

CREATE TABLE "customer_order_item_reservation" (
  "customer_order_item_id" uuid NOT NULL REFERENCES "customer_order_item"("id") ON DELETE RESTRICT,
  "inventory_reservation_id" uuid NOT NULL REFERENCES "inventory_reservation"("id") ON DELETE RESTRICT,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX "customer_order_item_reservation_uq" ON "customer_order_item_reservation" ("customer_order_item_id", "inventory_reservation_id");
CREATE UNIQUE INDEX "customer_order_item_active_reservation_uq" ON "customer_order_item_reservation" ("inventory_reservation_id");

CREATE TABLE "customer_timeline_event" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "customer_id" uuid NOT NULL REFERENCES "customer"("id") ON DELETE RESTRICT,
  "event_type" text NOT NULL,
  "actor_subject" text,
  "inquiry_id" uuid REFERENCES "customer_inquiry"("id") ON DELETE RESTRICT,
  "customer_order_id" uuid REFERENCES "customer_order"("id") ON DELETE RESTRICT,
  "production_group_id" uuid REFERENCES "production_group"("id") ON DELETE RESTRICT,
  "inventory_reservation_id" uuid REFERENCES "inventory_reservation"("id") ON DELETE RESTRICT,
  "payload" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "occurred_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "customer_timeline_event_type_check" CHECK ("event_type" IN ('customer_created', 'inquiry_created', 'reservation_created', 'production_started', 'shipment_recorded', 'cancellation_recorded', 'note_recorded'))
);
CREATE INDEX "customer_timeline_customer_idx" ON "customer_timeline_event" ("customer_id", "occurred_at" DESC);
