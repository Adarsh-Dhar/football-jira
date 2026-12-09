import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /bookings"),
  create: pending("POST /bookings"),
  get: pending("GET /bookings/:id"),
  update: pending("PATCH /bookings/:id"),
};
