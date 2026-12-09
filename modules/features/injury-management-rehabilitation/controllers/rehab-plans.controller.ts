import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /rehab-plans"),
  create: pending("POST /rehab-plans"),
  get: pending("GET /rehab-plans/:id"),
  update: pending("PATCH /rehab-plans/:id"),
};
