import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /events"),
  create: pending("POST /events"),
  get: pending("GET /events/:id"),
  update: pending("PATCH /events/:id"),
};
