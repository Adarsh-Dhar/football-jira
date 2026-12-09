import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /document-versions"),
  create: pending("POST /document-versions"),
  get: pending("GET /document-versions/:id"),
  update: pending("PATCH /document-versions/:id"),
};
