import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /matchday-catering"),
  create: pending("POST /matchday-catering"),
  get: pending("GET /matchday-catering/:id"),
  update: pending("PATCH /matchday-catering/:id"),
};
