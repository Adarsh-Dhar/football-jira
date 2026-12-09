import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /queries"),
  create: pending("POST /queries"),
  get: pending("GET /queries/:id"),
  update: pending("PATCH /queries/:id"),
};
