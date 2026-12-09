import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /travel-documents"),
  create: pending("POST /travel-documents"),
  get: pending("GET /travel-documents/:id"),
  update: pending("PATCH /travel-documents/:id"),
};
