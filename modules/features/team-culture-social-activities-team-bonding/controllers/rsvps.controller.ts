import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /rsvps"),
  create: pending("POST /rsvps"),
  get: pending("GET /rsvps/:id"),
  update: pending("PATCH /rsvps/:id"),
};
