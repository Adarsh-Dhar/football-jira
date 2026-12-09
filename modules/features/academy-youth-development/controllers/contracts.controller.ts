import { pending } from "./pending.ts";

export const contractsController = {
  listAgreements: pending("GET /contracts"),
  createAgreement: pending("POST /contracts"),
  getAgreement: pending(
    "GET /contracts/:agreementId",
  ),
  updateAgreement: pending(
    "PATCH /contracts/:agreementId",
  ),
  submitForApproval: pending(
    "POST /contracts/:agreementId/submit",
  ),
  approveAgreement: pending(
    "POST /contracts/:agreementId/approve",
  ),
  rejectAgreement: pending(
    "POST /contracts/:agreementId/reject",
  ),
  sendForSignature: pending(
    "POST /contracts/:agreementId/send-for-signature",
  ),
  getSignatureStatus: pending(
    "GET /contracts/:agreementId/signature-status",
  ),
  recordRenewal: pending(
    "POST /contracts/:agreementId/renewals",
  ),
  terminateAgreement: pending(
    "POST /contracts/:agreementId/terminate",
  ),
};
