import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /appeal-deadlines"),
  create: pending("POST /appeal-deadlines"),
  get: pending("GET /appeal-deadlines/:id"),
  update: pending("PATCH /appeal-deadlines/:id"),
};
