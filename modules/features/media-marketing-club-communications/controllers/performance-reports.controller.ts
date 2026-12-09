import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /performance-reports"),
  create: pending("POST /performance-reports"),
  get: pending("GET /performance-reports/:id"),
  update: pending("PATCH /performance-reports/:id"),
};
