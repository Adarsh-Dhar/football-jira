import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /whistleblowing-reports"),
  create: pending("POST /whistleblowing-reports"),
  get: pending("GET /whistleblowing-reports/:id"),
  update: pending("PATCH /whistleblowing-reports/:id"),
};
