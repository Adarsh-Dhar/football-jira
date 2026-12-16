import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  NegotiationRepository,
  toNegotiationEntry,
} from "../repositories/negotiation.repository.ts";
import { ContractRepository } from "../repositories/contract.repository.ts";
import { TransferRepository } from "../repositories/transfer.repository.ts";
import { contractNotFound, transferNotFound, invalidInput } from "../errors/index.ts";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function actorUuid(actorId: string | undefined): string | null {
  return actorId && UUID_RE.test(actorId) ? actorId : null;
}

export interface NegotiationEntryInput {
  offer?: Record<string, unknown>;
  notes?: string;
}

export class NegotiationService {
  private readonly negotiations: NegotiationRepository;
  private readonly contracts: ContractRepository;
  private readonly transfers: TransferRepository;

  constructor(private readonly db: SqlClient) {
    this.negotiations = new NegotiationRepository(db);
    this.contracts = new ContractRepository(db);
    this.transfers = new TransferRepository(db);
  }

  async listForContract(clubId: string, contractId: string) {
    const contract = await this.contracts.findById(clubId, contractId);
    if (!contract) throw contractNotFound(contractId);
    const rows = await this.negotiations.listForContract(clubId, contractId);
    return rows.map(toNegotiationEntry);
  }

  async listForTransfer(clubId: string, transferId: string) {
    const transfer = await this.transfers.findById(clubId, transferId);
    if (!transfer) throw transferNotFound(transferId);
    const rows = await this.negotiations.listForTransfer(clubId, transferId);
    return rows.map(toNegotiationEntry);
  }

  async addForContract(
    clubId: string,
    actorId: string | undefined,
    contractId: string,
    input: NegotiationEntryInput,
  ) {
    if (!input.offer && !input.notes?.trim()) {
      throw invalidInput("An offer or notes are required");
    }
    const contract = await this.contracts.findById(clubId, contractId);
    if (!contract) throw contractNotFound(contractId);
    const row = await this.negotiations.create({
      clubId,
      contractId,
      actorUserId: actorUuid(actorId),
      offer: input.offer,
      notes: input.notes?.trim(),
    });
    return toNegotiationEntry(row);
  }

  async addForTransfer(
    clubId: string,
    actorId: string | undefined,
    transferId: string,
    input: NegotiationEntryInput,
  ) {
    if (!input.offer && !input.notes?.trim()) {
      throw invalidInput("An offer or notes are required");
    }
    const transfer = await this.transfers.findById(clubId, transferId);
    if (!transfer) throw transferNotFound(transferId);
    const row = await this.negotiations.create({
      clubId,
      transferId,
      actorUserId: actorUuid(actorId),
      offer: input.offer,
      notes: input.notes?.trim(),
    });
    return toNegotiationEntry(row);
  }
}

export async function getNegotiationService(): Promise<NegotiationService> {
  return new NegotiationService(await getDatabaseClient());
}
