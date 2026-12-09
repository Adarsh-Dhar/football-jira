# Document Storage

## S3-compatible storage

- Client: `integrations/documents/storage/s3-storage.client.ts`
  (`@aws-sdk/client-s3` + presigner).
- Env: `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`,
  `AWS_S3_ENDPOINT`, `AWS_S3_FORCE_PATH_STYLE`.
- Config: `config/storage.config.ts` — bucket, key prefix
  `academy/`, 25 MB limit, allowed MIME types, 15-minute
  signed URLs.

## E-signature — DocuSign

- Client: `integrations/documents/esignature/docusign.client.ts`
- Env: `DOCUSIGN_BASE_URI`, `DOCUSIGN_ACCOUNT_ID`,
  `DOCUSIGN_ACCESS_TOKEN`.
- Used by the contract workflow; envelope IDs stored on
  `contracts.signature_envelope_id`.

## Verification

- Port: `integrations/documents/verification.port.ts` —
  document verification (e.g. ID checks) behind an interface.
- Document lifecycle in `documents` table:
  uploaded → processing → verified/rejected → expired.
