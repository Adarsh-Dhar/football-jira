import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /loans"),
  create: pending("POST /loans"),
  get: pending("GET /loans/:id"),
  update: pending("PATCH /loans/:id"),
};
