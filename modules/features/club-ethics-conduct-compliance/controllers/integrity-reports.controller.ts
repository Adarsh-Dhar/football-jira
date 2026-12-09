import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /integrity-reports"),
  create: pending("POST /integrity-reports"),
  get: pending("GET /integrity-reports/:id"),
  update: pending("PATCH /integrity-reports/:id"),
};
