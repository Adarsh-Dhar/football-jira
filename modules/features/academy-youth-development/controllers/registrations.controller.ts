import { pending } from "./pending.ts";

export const registrationsController = {
  listRegistrations: pending("GET /registrations"),
  createRegistration: pending("POST /registrations"),
  getRegistration: pending(
    "GET /registrations/:registrationId",
  ),
  updateRegistration: pending(
    "PATCH /registrations/:registrationId",
  ),
  submitRegistration: pending(
    "POST /registrations/:registrationId/submit",
  ),
  approveRegistration: pending(
    "POST /registrations/:registrationId/approve",
  ),
  rejectRegistration: pending(
    "POST /registrations/:registrationId/reject",
  ),
  renewRegistration: pending(
    "POST /registrations/:registrationId/renew",
  ),
  getExpiry: pending(
    "GET /registrations/:registrationId/expiry",
  ),
  checkEligibility: pending(
    "GET /registrations/eligibility",
  ),
  reconcileExternal: pending(
    "POST /registrations/:registrationId/reconcile",
  ),
};
