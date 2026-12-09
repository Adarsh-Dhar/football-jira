import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /match-reports"),
  create: pending("POST /match-reports"),
  get: pending("GET /match-reports/:id"),
  update: pending("PATCH /match-reports/:id"),
};
