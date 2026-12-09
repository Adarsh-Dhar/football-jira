import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /seasons"),
  create: pending("POST /seasons"),
  get: pending("GET /seasons/:id"),
  update: pending("PATCH /seasons/:id"),
};
