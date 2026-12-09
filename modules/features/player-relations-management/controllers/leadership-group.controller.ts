import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /leadership-group"),
  create: pending("POST /leadership-group"),
  get: pending("GET /leadership-group/:id"),
  update: pending("PATCH /leadership-group/:id"),
};
