import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /catering-orders"),
  create: pending("POST /catering-orders"),
  get: pending("GET /catering-orders/:id"),
  update: pending("PATCH /catering-orders/:id"),
};
