import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /feedback-sessions"),
  create: pending("POST /feedback-sessions"),
  get: pending("GET /feedback-sessions/:id"),
  update: pending("PATCH /feedback-sessions/:id"),
};
