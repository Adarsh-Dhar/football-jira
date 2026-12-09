import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /audits"),
  create: pending("POST /audits"),
  get: pending("GET /audits/:id"),
  update: pending("PATCH /audits/:id"),
};
