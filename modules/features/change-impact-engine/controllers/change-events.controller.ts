import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /change-events"),
  create: pending("POST /change-events"),
  get: pending("GET /change-events/:id"),
  update: pending("PATCH /change-events/:id"),
};
