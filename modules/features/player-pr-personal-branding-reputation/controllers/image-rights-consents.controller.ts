import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /image-rights-consents"),
  create: pending("POST /image-rights-consents"),
  get: pending("GET /image-rights-consents/:id"),
  update: pending("PATCH /image-rights-consents/:id"),
};
