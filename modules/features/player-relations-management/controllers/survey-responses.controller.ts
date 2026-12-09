import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /survey-responses"),
  create: pending("POST /survey-responses"),
  get: pending("GET /survey-responses/:id"),
  update: pending("PATCH /survey-responses/:id"),
};
