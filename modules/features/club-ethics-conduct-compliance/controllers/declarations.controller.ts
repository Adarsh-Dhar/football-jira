import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /declarations"),
  create: pending("POST /declarations"),
  get: pending("GET /declarations/:id"),
  update: pending("PATCH /declarations/:id"),
};
