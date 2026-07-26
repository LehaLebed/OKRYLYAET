-- Additive workspace metadata. Existing product and media ownership is unchanged.
ALTER TABLE "product" ADD COLUMN "seo_title" text;
ALTER TABLE "product" ADD COLUMN "seo_description" text;
ALTER TABLE "product" ADD COLUMN "compatibility_text" text;
ALTER TABLE "product" ADD COLUMN "faq_content" text;

ALTER TABLE "product_media" ADD COLUMN "media_role" text NOT NULL DEFAULT 'MAIN_PRODUCT';
ALTER TABLE "product_variant_media" ADD COLUMN "media_role" text NOT NULL DEFAULT 'MAIN_PRODUCT';
ALTER TABLE "bundle_media" ADD COLUMN "media_role" text NOT NULL DEFAULT 'PAIR';
