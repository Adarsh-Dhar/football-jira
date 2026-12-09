import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /disruptions"),
  create: pending("POST /disruptions"),
  get: pending("GET /disruptions/:id"),
  update: pending("PATCH /disruptions/:id"),
};
