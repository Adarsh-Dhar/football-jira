import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /treatment-plans"),
  create: pending("POST /treatment-plans"),
  get: pending("GET /treatment-plans/:id"),
  update: pending("PATCH /treatment-plans/:id"),
};
