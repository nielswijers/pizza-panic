# PRD

## 1. One-liner

Pizza Panic helps Tony's pizzeria staff take orders and track them through the kitchen and delivery so that no pizza gets lost, stuck or arrives cold.

## 2. Problem

- Who has the problem: Tony, owner of a pizzeria with twelve couriers and four ovens, and his staff.
- What they do today: orders come in by phone and end up on sticky notes or in someone's memory.
- Why that's painful: orders get lost or forgotten, nobody sees where an order is stuck, and pizzas arrive late and cold.

## 3. Users

| User type   | Goal                                     | Can do                                                                        | Can't do                                            |
| ----------- | ---------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------- |
| Tony        | See at a glance where orders get stuck   | Create orders, view and filter all orders, change any status                  | —                                                   |
| Order taker | Enter phone orders quickly and correctly | Create orders, view and filter all orders, tell a calling customer the status | Change kitchen or delivery statuses                 |
| Kitchen     | Bake orders in the right order           | View orders to bake, put an order in an oven, mark it burned                  | Assign couriers, mark orders delivered              |
| Courier     | Deliver orders on time                   | Pick up a baked order, mark it delivered                                      | See other couriers' orders, change kitchen statuses |

## 4. Core user flows

1. **Take an order:** customer calls → order taker enters customer, pizzas and address → order is received.
2. **Bake an order:** kitchen sees the received order → puts it in a free oven → order is in the oven.
3. **Burn an order:** kitchen takes a burned pizza out → marks the order burned → order goes back into the oven queue.
4. **Deliver an order:** pizza comes out of the oven → an available courier picks it up → order is on the way → courier marks it delivered.
5. **Spot a stuck order:** Tony opens the overview → sees a flagged order → opens its detail page and changes the status.

## 5. Versions

### v1 MVP

- Create an order with a customer, one or more pizzas and a delivery address.
- An order moves through the statuses received, in the oven, on the way and delivered, or ends as burned.
- An overview of all orders that can be filtered by status.
- A detail page per order where the status can be changed.
- A signal on orders that stay too long in the same status.
- Orders are persisted and survive a page refresh.

### v2 Kitchen and delivery

- Status changes reach every open screen within a few seconds, without a manual refresh.
- A kitchen screen that shows the orders to bake and the orders in the oven.
- Four ovens: an order is baked in a specific oven, and an oven holds one order at a time. Orders wait in a queue when all ovens are busy.
- A burned order goes back into the oven queue to be baked again.
- Twelve couriers: an order that leaves is assigned to a courier, and a courier is either available or on the way.
- A courier screen where a courier sees their own orders and marks them as delivered.
- An overview for Tony with counts per status, stuck orders and the occupancy of ovens and couriers.

### v3 Improvements

- Sign-in with roles for Tony, order takers, the kitchen and couriers, so the "Can't do" column above is enforced.
- A history per order of every status change, with the time and who made it.
- Configurable thresholds per status for the stuck signal.
- An estimated delivery time per order, based on the oven queue and courier availability.
- A burned button with a funny message.
- Tests on the order status flow.
- Pagination and indexes so the overview stays fast at 10,000 orders per day.
- Deployment to Cloudflare with Alchemy.
