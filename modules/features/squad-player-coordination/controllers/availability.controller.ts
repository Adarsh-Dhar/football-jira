import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /availability"),
  create: pending("POST /availability"),
  get: pending("GET /availability/:id"),
  update: pending("PATCH /availability/:id"),
};
