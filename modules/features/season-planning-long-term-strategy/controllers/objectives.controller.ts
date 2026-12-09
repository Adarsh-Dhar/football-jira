import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /objectives"),
  create: pending("POST /objectives"),
  get: pending("GET /objectives/:id"),
  update: pending("PATCH /objectives/:id"),
  approve: pending("POST /objectives/:id/approve"),
};
