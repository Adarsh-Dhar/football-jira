import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /vehicles"),
  create: pending("POST /vehicles"),
  get: pending("GET /vehicles/:id"),
  update: pending("PATCH /vehicles/:id"),
};
