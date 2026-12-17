ALTER TABLE "orders" ADD COLUMN "oven" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "orders_oven_index" ON "orders" USING btree ("oven");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_oven_range" CHECK ("orders"."oven" between 1 and 4);