import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /roles"),
  create: pending("POST /roles"),
  get: pending("GET /roles/:id"),
  update: pending("PATCH /roles/:id"),
};
