import { pending } from "./pending.ts";

export const guardianConsentsController = {
  createConsentRequest: pending("POST /consents"),
  listPlayerConsents: pending(
    "GET /consents/players/:playerId",
  ),
  getConsent: pending("GET /consents/:consentId"),
  updateConsent: pending("PATCH /consents/:consentId"),
  recordConsentApproval: pending(
    "POST /consents/:consentId/approve",
  ),
  recordConsentWithdrawal: pending(
    "POST /consents/:consentId/withdraw",
  ),
  getConsentHistory: pending(
    "GET /consents/:consentId/history",
  ),
  checkConsentValidity: pending(
    "GET /consents/check",
  ),
};
