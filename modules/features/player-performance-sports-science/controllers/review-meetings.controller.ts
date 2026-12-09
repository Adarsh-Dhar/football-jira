import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /review-meetings"),
  create: pending("POST /review-meetings"),
  get: pending("GET /review-meetings/:id"),
  update: pending("PATCH /review-meetings/:id"),
};
