import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /delegations"),
  create: pending("POST /delegations"),
  get: pending("GET /delegations/:id"),
  update: pending("PATCH /delegations/:id"),
  approve: pending("POST /delegations/:id/approve"),
  reject: pending("POST /delegations/:id/reject"),
};
