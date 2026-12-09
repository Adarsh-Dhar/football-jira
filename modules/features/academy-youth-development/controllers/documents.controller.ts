import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getDocumentService,
  type DocumentListQuery,
  type RegisterDocumentInput,
  type UploadedFileInput,
  type VerifyDocumentInput,
} from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
  correlationId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return {
    clubId: req.clubId,
    actorId: req.auth?.userId,
    correlationId: req.requestId,
  };
}

function uploadedFile(req: Request): UploadedFileInput | undefined {
  return (req as Request & { file?: UploadedFileInput }).file;
}

const documentsController = {
  async uploadDocument(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getDocumentService();
    const document = await service.uploadDocument(
      clubId,
      actorId,
      req.body as RegisterDocumentInput,
      uploadedFile(req),
      correlationId,
    );
    res.status(201).json({ data: document });
  },

  async getPlayerDocuments(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDocumentService();
    const documents = await service.getPlayerDocuments(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: documents });
  },

  async listDocuments(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDocumentService();
    const result = await service.list(
      clubId,
      req.query as unknown as DocumentListQuery,
    );
    res.json(result);
  },

  async registerDocument(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getDocumentService();
    const document = await service.registerDocument(
      clubId,
      actorId,
      req.body as RegisterDocumentInput,
      correlationId,
    );
    res.status(201).json({ data: document });
  },

  async getDocument(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDocumentService();
    const document = await service.get(
      clubId,
      req.params.documentId as string,
    );
    res.json({ data: document });
  },

  async createDownloadUrl(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDocumentService();
    const result = await service.createDownloadUrl(
      clubId,
      req.params.documentId as string,
    );
    res.json({ data: result });
  },

  async replaceDocument(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getDocumentService();
    const document = await service.replaceDocument(
      clubId,
      actorId,
      req.params.documentId as string,
      uploadedFile(req),
      correlationId,
    );
    res.json({ data: document });
  },

  async verifyDocument(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getDocumentService();
    const document = await service.verifyDocument(
      clubId,
      actorId,
      req.params.documentId as string,
      req.body as VerifyDocumentInput,
      correlationId,
    );
    res.json({ data: document });
  },

  async rejectDocument(req: Request, res: Response) {
    const { clubId, actorId, correlationId } = context(req);
    const service = await getDocumentService();
    const document = await service.rejectDocument(
      clubId,
      actorId,
      req.params.documentId as string,
      req.body as VerifyDocumentInput,
      correlationId,
    );
    res.json({ data: document });
  },

  async recordExpiry(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getDocumentService();
    const document = await service.recordExpiry(
      clubId,
      actorId,
      req.params.documentId as string,
      (req.body as { expiryDate: string }).expiryDate,
    );
    res.json({ data: document });
  },

  async getVerificationHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getDocumentService();
    const history = await service.getVerificationHistory(
      clubId,
      req.params.documentId as string,
    );
    res.json({ data: history });
  },
};

export { documentsController };
export default documentsController;
