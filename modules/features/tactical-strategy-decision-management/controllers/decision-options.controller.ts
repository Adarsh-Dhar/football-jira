import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /decision-options"),
  create: pending("POST /decision-options"),
  get: pending("GET /decision-options/:id"),
  update: pending("PATCH /decision-options/:id"),
};
