import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /mentoring"),
  create: pending("POST /mentoring"),
  get: pending("GET /mentoring/:id"),
  update: pending("PATCH /mentoring/:id"),
};
