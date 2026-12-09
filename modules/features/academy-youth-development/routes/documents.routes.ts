// documents routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /players/:playerId/documents
//   POST   /players/:playerId/documents
//   GET    /documents/:documentId
//   PATCH  /documents/:documentId
//   POST   /documents/:documentId/verify
//   POST   /documents/:documentId/replace
//   GET    /players/:playerId/documents/expiry
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
