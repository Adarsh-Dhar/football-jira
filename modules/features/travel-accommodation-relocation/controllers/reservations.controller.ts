import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /reservations"),
  create: pending("POST /reservations"),
  get: pending("GET /reservations/:id"),
  update: pending("PATCH /reservations/:id"),
  approve: pending("POST /reservations/:id/approve"),
  reject: pending("POST /reservations/:id/reject"),
};
