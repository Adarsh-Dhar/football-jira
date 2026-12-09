import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /card-events"),
  create: pending("POST /card-events"),
  get: pending("GET /card-events/:id"),
  update: pending("PATCH /card-events/:id"),
};
