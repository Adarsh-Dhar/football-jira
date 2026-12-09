import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /expenditures"),
  create: pending("POST /expenditures"),
  get: pending("GET /expenditures/:id"),
  update: pending("PATCH /expenditures/:id"),
};
