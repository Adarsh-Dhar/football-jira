import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /announcements"),
  create: pending("POST /announcements"),
  get: pending("GET /announcements/:id"),
  update: pending("PATCH /announcements/:id"),
  approve: pending("POST /announcements/:id/approve"),
  publish: pending("POST /announcements/:id/publish"),
};
