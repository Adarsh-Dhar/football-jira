import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /emergency-procedures"),
  create: pending("POST /emergency-procedures"),
  get: pending("GET /emergency-procedures/:id"),
  update: pending("PATCH /emergency-procedures/:id"),
  approve: pending("POST /emergency-procedures/:id/approve"),
};
