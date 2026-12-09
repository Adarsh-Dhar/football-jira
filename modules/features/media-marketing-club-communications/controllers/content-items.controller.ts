import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /content-items"),
  create: pending("POST /content-items"),
  get: pending("GET /content-items/:id"),
  update: pending("PATCH /content-items/:id"),
  approve: pending("POST /content-items/:id/approve"),
  publish: pending("POST /content-items/:id/publish"),
};
