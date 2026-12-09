import {
  bearerHeaders,
  requestJson,
} from "../../common/http-client.ts";
import type { HealthCheckResult } from "../../common/provider-port.ts";

export interface DocuSignSigner {
  name: string;
  email: string;
  recipientId: string;
  routingOrder?: string;
}

export class DocuSignClient {
  constructor(
    private readonly config: {
      baseUri: string;
      accountId: string;
      accessToken: string;
    },
  ) {
    if (
      !config.baseUri ||
      !config.accountId ||
      !config.accessToken
    ) {
      throw new Error(
        "DocuSign baseUri, accountId and accessToken are required",
      );
    }
  }

  async sendPdfForSignature(input: {
    pdf: Buffer;
    fileName: string;
    emailSubject: string;
    signer: DocuSignSigner;
    customFields?: Record<string, string>;
  }): Promise<{
    envelopeId: string;
    status: string;
    statusDateTime?: string;
  }> {
    const base = this.config.baseUri.replace(
      /\/$/,
      "",
    );

    const account = encodeURIComponent(
      this.config.accountId,
    );

    return requestJson(
      `${base}/restapi/v2.1/accounts/${account}/envelopes`,
      {
        method: "POST",
        headers: {
          ...bearerHeaders(this.config.accessToken),
          "content-type": "application/json",
        },
        body: JSON.stringify({
          emailSubject: input.emailSubject,

          documents: [
            {
              documentBase64:
                input.pdf.toString("base64"),
              name: input.fileName,
              fileExtension: "pdf",
              documentId: "1",
            },
          ],

          recipients: {
            signers: [
              {
                email: input.signer.email,
                name: input.signer.name,
                recipientId:
                  input.signer.recipientId,
                routingOrder:
                  input.signer.routingOrder ?? "1",
              },
            ],
          },

          status: "sent",

          ...(input.customFields
            ? {
                customFields: {
                  textCustomFields: Object.entries(
                    input.customFields,
                  ).map(([name, value]) => ({
                    name,
                    value,
                  })),
                },
              }
            : {}),
        }),
      },
      {
        provider: "DocuSign",
      },
    );
  }

  getEnvelope(
    envelopeId: string,
  ): Promise<unknown> {
    const base = this.config.baseUri.replace(
      /\/$/,
      "",
    );

    return requestJson(
      `${base}/restapi/v2.1/accounts/${encodeURIComponent(
        this.config.accountId,
      )}/envelopes/${encodeURIComponent(envelopeId)}`,
      {
        headers: bearerHeaders(
          this.config.accessToken,
        ),
      },
      {
        provider: "DocuSign",
      },
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    const base = this.config.baseUri.replace(/\/$/, "");
    try {
      await requestJson(
        `${base}/restapi/v2.1/accounts/${encodeURIComponent(
          this.config.accountId,
        )}`,
        {
          headers: bearerHeaders(this.config.accessToken),
        },
        {
          provider: "DocuSign",
          timeoutMs: 5_000,
          retries: 0,
        },
      );
      return {
        provider: "docusign",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "docusign",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
