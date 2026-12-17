import {
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  check,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const orderStatus = pgEnum("order_status", [
  "received",
  "in_oven",
  "on_the_way",
  "delivered",
  "burned",
]);

export const couriers = pgTable("couriers", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    customerName: text().notNull(),
    phone: text().notNull(),
    street: text().notNull(),
    postalCode: text().notNull(),
    city: text().notNull(),
    status: orderStatus().notNull().default("received"),
    /** Oven 1-4 while the order is in the oven, otherwise null. */
    oven: integer(),
    /** Courier who delivers the order while it is on the way, and who delivered it afterwards. */
    courierId: integer().references(() => couriers.id),
    statusChangedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index().on(table.status, table.statusChangedAt),
    index().on(table.courierId, table.status),
    uniqueIndex().on(table.oven),
    check("orders_oven_range", sql`${table.oven} between 1 and 4`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    pizza: text().notNull(),
    quantity: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orderId, table.pizza] }),
    check("order_items_quantity_positive", sql`${table.quantity} > 0`),
  ],
);
