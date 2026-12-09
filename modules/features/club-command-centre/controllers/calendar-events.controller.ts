import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /calendar-events"),
  create: pending("POST /calendar-events"),
  get: pending("GET /calendar-events/:id"),
  update: pending("PATCH /calendar-events/:id"),
};
