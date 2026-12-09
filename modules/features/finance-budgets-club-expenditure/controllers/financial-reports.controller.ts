import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /financial-reports"),
  create: pending("POST /financial-reports"),
  get: pending("GET /financial-reports/:id"),
  update: pending("PATCH /financial-reports/:id"),
};
