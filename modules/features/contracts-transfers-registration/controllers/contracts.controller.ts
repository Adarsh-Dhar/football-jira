import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /contracts"),
  create: pending("POST /contracts"),
  get: pending("GET /contracts/:id"),
  update: pending("PATCH /contracts/:id"),
  approve: pending("POST /contracts/:id/approve"),
};
