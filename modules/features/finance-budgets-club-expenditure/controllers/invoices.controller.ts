import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /invoices"),
  create: pending("POST /invoices"),
  get: pending("GET /invoices/:id"),
  update: pending("PATCH /invoices/:id"),
  approve: pending("POST /invoices/:id/approve"),
  reject: pending("POST /invoices/:id/reject"),
};
