import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /categories"),
  create: pending("POST /categories"),
  get: pending("GET /categories/:id"),
  update: pending("PATCH /categories/:id"),
};
