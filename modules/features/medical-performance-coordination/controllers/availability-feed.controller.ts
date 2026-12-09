import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /availability-feed"),
  create: pending("POST /availability-feed"),
  get: pending("GET /availability-feed/:id"),
  update: pending("PATCH /availability-feed/:id"),
};
