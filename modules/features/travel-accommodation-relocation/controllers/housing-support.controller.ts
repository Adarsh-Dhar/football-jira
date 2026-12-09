import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /housing-support"),
  create: pending("POST /housing-support"),
  get: pending("GET /housing-support/:id"),
  update: pending("PATCH /housing-support/:id"),
};
