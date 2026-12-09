import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /matchday-kit-plans"),
  create: pending("POST /matchday-kit-plans"),
  get: pending("GET /matchday-kit-plans/:id"),
  update: pending("PATCH /matchday-kit-plans/:id"),
};
