import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /training-restrictions"),
  create: pending("POST /training-restrictions"),
  get: pending("GET /training-restrictions/:id"),
  update: pending("PATCH /training-restrictions/:id"),
};
