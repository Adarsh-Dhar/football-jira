import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /access-passes"),
  create: pending("POST /access-passes"),
  get: pending("GET /access-passes/:id"),
  update: pending("PATCH /access-passes/:id"),
  approve: pending("POST /access-passes/:id/approve"),
};
