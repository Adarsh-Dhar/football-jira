import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /deadlines"),
  create: pending("POST /deadlines"),
  get: pending("GET /deadlines/:id"),
  update: pending("PATCH /deadlines/:id"),
};
