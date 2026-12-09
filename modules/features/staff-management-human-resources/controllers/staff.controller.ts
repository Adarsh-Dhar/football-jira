import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /staff"),
  create: pending("POST /staff"),
  get: pending("GET /staff/:id"),
  update: pending("PATCH /staff/:id"),
};
