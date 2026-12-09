import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /accreditations"),
  create: pending("POST /accreditations"),
  get: pending("GET /accreditations/:id"),
  update: pending("PATCH /accreditations/:id"),
  approve: pending("POST /accreditations/:id/approve"),
};
