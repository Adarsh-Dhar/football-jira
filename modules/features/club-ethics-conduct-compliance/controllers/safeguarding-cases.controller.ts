import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /safeguarding-cases"),
  create: pending("POST /safeguarding-cases"),
  get: pending("GET /safeguarding-cases/:id"),
  update: pending("PATCH /safeguarding-cases/:id"),
};
