import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /social-budgets"),
  create: pending("POST /social-budgets"),
  get: pending("GET /social-budgets/:id"),
  update: pending("PATCH /social-budgets/:id"),
};
