import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /interviews"),
  create: pending("POST /interviews"),
  get: pending("GET /interviews/:id"),
  update: pending("PATCH /interviews/:id"),
};
