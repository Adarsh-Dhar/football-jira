import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /family-support"),
  create: pending("POST /family-support"),
  get: pending("GET /family-support/:id"),
  update: pending("PATCH /family-support/:id"),
};
