import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /inspections"),
  create: pending("POST /inspections"),
  get: pending("GET /inspections/:id"),
  update: pending("PATCH /inspections/:id"),
};
