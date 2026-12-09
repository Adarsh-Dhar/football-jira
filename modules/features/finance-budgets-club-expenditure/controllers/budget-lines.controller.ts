import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /budget-lines"),
  create: pending("POST /budget-lines"),
  get: pending("GET /budget-lines/:id"),
  update: pending("PATCH /budget-lines/:id"),
};
