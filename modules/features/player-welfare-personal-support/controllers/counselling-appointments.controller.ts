import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /counselling-appointments"),
  create: pending("POST /counselling-appointments"),
  get: pending("GET /counselling-appointments/:id"),
  update: pending("PATCH /counselling-appointments/:id"),
};
