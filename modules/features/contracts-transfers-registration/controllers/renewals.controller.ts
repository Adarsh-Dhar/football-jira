import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /renewals"),
  create: pending("POST /renewals"),
  get: pending("GET /renewals/:id"),
  update: pending("PATCH /renewals/:id"),
};
