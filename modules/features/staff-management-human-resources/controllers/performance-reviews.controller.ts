import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /performance-reviews"),
  create: pending("POST /performance-reviews"),
  get: pending("GET /performance-reviews/:id"),
  update: pending("PATCH /performance-reviews/:id"),
};
