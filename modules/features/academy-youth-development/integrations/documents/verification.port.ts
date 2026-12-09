import {
  ContractOnlyProvider,
} from "../common/provider-port.ts";

export interface DocumentVerificationRequest {
  documentId: string;
  documentType: string;
  subjectReference: string;
  callbackUrl?: string;
}

export interface DocumentVerificationResult {
  providerReference: string;

  status:
    | "pending"
    | "verified"
    | "rejected"
    | "manual_review"
    | "unavailable";

  checkedAt?: string;
}

export interface DocumentVerificationPort {
  submit(
    request: DocumentVerificationRequest,
  ): Promise<DocumentVerificationResult>;

  getStatus(
    providerReference: string,
  ): Promise<DocumentVerificationResult>;
}

export class UnconfiguredDocumentVerificationProvider
  extends ContractOnlyProvider
  implements DocumentVerificationPort
{
  readonly provider = "document-verification";

  async submit(
    _request: DocumentVerificationRequest,
  ): Promise<DocumentVerificationResult> {
    throw new Error(
      "Select a document-verification provider and implement its approved API contract",
    );
  }

  async getStatus(
    _providerReference: string,
  ): Promise<DocumentVerificationResult> {
    throw new Error(
      "Select a document-verification provider and implement its approved API contract",
    );
  }
}
