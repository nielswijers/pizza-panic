import { ORDER_STATUSES, PIZZAS } from "@pizza-panic/shared";
import { drizzle } from "drizzle-orm/node-postgres";
import { couriers, orderItems, orders } from "./schema.ts";

const db = drizzle(
  process.env.DATABASE_URL ?? "postgres://pizza:pizza@localhost:5432/pizza_panic",
  { casing: "snake_case" },
);

const NAMES = ["Anna", "Bram", "Chloé", "Daan", "Emma", "Finn", "Sanne", "Jesse", "Lotte", "Milan"];
const STREETS = ["Dorpsstraat", "Kerkstraat", "Molenweg", "Stationsplein", "Hoofdstraat"];
const CITIES = ["Amsterdam", "Utrecht", "Rotterdam", "Haarlem", "Amersfoort"];

const pick = <T>(items: ReadonlyArray<T>): T => items[Math.floor(Math.random() * items.length)];
const int = (max: number) => Math.floor(Math.random() * max);

const COURIERS = [
  "Jan",
  "Piet",
  "Klaas",
  "Henk",
  "Sander",
  "Ruud",
  "Joost",
  "Mohamed",
  "Thijs",
  "Lars",
  "Noor",
  "Fleur",
];

const COUNT = 50;
const now = Date.now();

await db.transaction(async (tx) => {
  await tx
    .insert(couriers)
    .values(COURIERS.map((name) => ({ name })))
    .onConflictDoNothing();
  const courierIds = (await tx.select({ id: couriers.id }).from(couriers)).map(({ id }) => id);
  for (let index = 0; index < COUNT; index++) {
    const createdAt = new Date(now - int(48 * 60) * 60_000);
    const statusChangedAt = new Date(
      createdAt.getTime() + int(Math.max(1, (now - createdAt.getTime()) / 60_000)) * 60_000,
    );
    const status = pick(ORDER_STATUSES);
    const [order] = await tx
      .insert(orders)
      .values({
        customerName: `${pick(NAMES)} ${index + 1}`,
        phone: `06${String(10_000_000 + int(90_000_000))}`,
        street: `${pick(STREETS)} ${1 + int(120)}`,
        postalCode: `${1000 + int(9000)} ${String.fromCharCode(65 + int(26), 65 + int(26))}`,
        city: pick(CITIES),
        status,
        courierId: status === "on_the_way" || status === "delivered" ? pick(courierIds) : null,
        statusChangedAt,
        createdAt,
      })
      .returning({ id: orders.id });
    const pizzas = [...PIZZAS].sort(() => Math.random() - 0.5).slice(0, 1 + int(3));
    await tx
      .insert(orderItems)
      .values(pizzas.map((pizza) => ({ orderId: order.id, pizza, quantity: 1 + int(3) })));
  }
});

process.stdout.write(`Seeded ${COURIERS.length} couriers and ${COUNT} orders.\n`);
process.exit(0);
