import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /dependency-rules"),
  create: pending("POST /dependency-rules"),
  get: pending("GET /dependency-rules/:id"),
  update: pending("PATCH /dependency-rules/:id"),
};
