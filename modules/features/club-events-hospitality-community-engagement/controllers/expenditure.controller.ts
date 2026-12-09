import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /expenditure"),
  create: pending("POST /expenditure"),
  get: pending("GET /expenditure/:id"),
  update: pending("PATCH /expenditure/:id"),
};
