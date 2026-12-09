import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /admin-reports"),
  create: pending("POST /admin-reports"),
  get: pending("GET /admin-reports/:id"),
  update: pending("PATCH /admin-reports/:id"),
};
