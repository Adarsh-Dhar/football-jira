import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /audit-actions"),
  create: pending("POST /audit-actions"),
  get: pending("GET /audit-actions/:id"),
  update: pending("PATCH /audit-actions/:id"),
};
