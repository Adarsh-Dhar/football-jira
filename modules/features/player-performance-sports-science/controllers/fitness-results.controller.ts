import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /fitness-results"),
  create: pending("POST /fitness-results"),
  get: pending("GET /fitness-results/:id"),
  update: pending("PATCH /fitness-results/:id"),
};
