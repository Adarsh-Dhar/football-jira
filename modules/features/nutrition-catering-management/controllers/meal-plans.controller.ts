import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /meal-plans"),
  create: pending("POST /meal-plans"),
  get: pending("GET /meal-plans/:id"),
  update: pending("PATCH /meal-plans/:id"),
};
