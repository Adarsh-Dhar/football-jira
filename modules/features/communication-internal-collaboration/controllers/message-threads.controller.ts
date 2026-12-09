import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /message-threads"),
  create: pending("POST /message-threads"),
  get: pending("GET /message-threads/:id"),
  update: pending("PATCH /message-threads/:id"),
};
