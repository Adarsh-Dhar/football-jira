# Medical Systems

- Port: `integrations/medical/ports.ts`

## Purpose

Interface for external medical/physio systems (injury,
clearance status). Only references and status flags are stored
in the Academy DB — full medical records stay in the external
system per `security/data-protection.md`.

## Related

- Staff credential verification:
  `integrations/staff-verification/ports.ts`.
- Analytics: `integrations/analytics/ports.ts`.
- Operations: `integrations/operations/ports.ts`.
