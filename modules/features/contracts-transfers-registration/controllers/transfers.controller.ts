import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /transfers"),
  create: pending("POST /transfers"),
  get: pending("GET /transfers/:id"),
  update: pending("PATCH /transfers/:id"),
  approve: pending("POST /transfers/:id/approve"),
};
