import { pending } from "./pending.ts";

export const documentsController = {
  listDocuments: pending("GET /documents"),
  uploadDocument: pending("POST /documents/upload"),
  registerDocument: pending("POST /documents"),
  getDocument: pending("GET /documents/:documentId"),
  createDownloadUrl: pending(
    "POST /documents/:documentId/download-url",
  ),
  replaceDocument: pending(
    "PUT /documents/:documentId",
  ),
  verifyDocument: pending(
    "POST /documents/:documentId/verify",
  ),
  rejectDocument: pending(
    "POST /documents/:documentId/reject",
  ),
  recordExpiry: pending(
    "PATCH /documents/:documentId/expiry",
  ),
  getPlayerDocuments: pending(
    "GET /documents/players/:playerId",
  ),
  getVerificationHistory: pending(
    "GET /documents/:documentId/verification-history",
  ),
};
