import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /calendars"),
  create: pending("POST /calendars"),
  get: pending("GET /calendars/:id"),
  update: pending("PATCH /calendars/:id"),
};
