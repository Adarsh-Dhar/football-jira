import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /matchweeks"),
  create: pending("POST /matchweeks"),
  get: pending("GET /matchweeks/:id"),
  update: pending("PATCH /matchweeks/:id"),
};
