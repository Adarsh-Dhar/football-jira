import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /room-allocations"),
  create: pending("POST /room-allocations"),
  get: pending("GET /room-allocations/:id"),
  update: pending("PATCH /room-allocations/:id"),
};
