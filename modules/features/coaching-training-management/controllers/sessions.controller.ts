import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /sessions"),
  create: pending("POST /sessions"),
  get: pending("GET /sessions/:id"),
  update: pending("PATCH /sessions/:id"),
};
