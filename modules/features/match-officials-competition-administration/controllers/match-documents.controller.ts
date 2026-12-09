import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /match-documents"),
  create: pending("POST /match-documents"),
  get: pending("GET /match-documents/:id"),
  update: pending("PATCH /match-documents/:id"),
};
