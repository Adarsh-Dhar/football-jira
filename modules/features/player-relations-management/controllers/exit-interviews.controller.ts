import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /exit-interviews"),
  create: pending("POST /exit-interviews"),
  get: pending("GET /exit-interviews/:id"),
  update: pending("PATCH /exit-interviews/:id"),
};
