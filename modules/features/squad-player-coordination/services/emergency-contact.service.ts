import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EmergencyContactRepository,
  toEmergencyContact,
} from "../repositories/emergency-contact.repository.ts";
import { SquadPlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  emergencyContactNotFound,
  emergencyContactPlayerNotFound,
} from "../errors/index.ts";
import { createEmergencyContactEvent } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface EmergencyContactListQuery {
  page?: number;
  pageSize?: number;
}

export interface CreateEmergencyContactInput {
  playerId: string;
  contactName: string;
  relationship?: string;
  phone?: string;
}

export interface UpdateEmergencyContactInput {
  contactName?: string;
  relationship?: string;
  phone?: string;
}

export class EmergencyContactService {
  private readonly contacts: EmergencyContactRepository;
  private readonly players: SquadPlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.contacts = new EmergencyContactRepository(db);
    this.players = new SquadPlayerRepository(db);
  }

  async list(clubId: string, query: EmergencyContactListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.contacts.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(
      rows.map(toEmergencyContact),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, contactId: string) {
    const row = await this.contacts.findById(clubId, contactId);
    if (!row) {
      throw emergencyContactNotFound(contactId);
    }
    return toEmergencyContact(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEmergencyContactInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw emergencyContactPlayerNotFound(input.playerId);
    }

    const contact = await this.contacts.create({
      clubId,
      playerId: input.playerId,
      contactName: input.contactName,
      relationship: input.relationship,
      phone: input.phone,
    });

    await new EventOutboxWriter(this.db).append(
      createEmergencyContactEvent(
        "created",
        toEmergencyContact(contact),
        domainEventMeta(
          clubId,
          actorId,
          "emergency_contact",
          contact.id,
          correlationId,
        ),
      ),
    );

    return toEmergencyContact(contact);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    contactId: string,
    fields: UpdateEmergencyContactInput,
  ) {
    const existing = await this.contacts.findById(clubId, contactId);
    if (!existing) {
      throw emergencyContactNotFound(contactId);
    }

    const updated = await this.contacts.update(clubId, contactId, {
      contactName: fields.contactName,
      relationship: fields.relationship,
      phone: fields.phone,
    });
    if (!updated) {
      throw emergencyContactNotFound(contactId);
    }

    await new EventOutboxWriter(this.db).append(
      createEmergencyContactEvent(
        "updated",
        { contactId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "emergency_contact", contactId),
      ),
    );

    return toEmergencyContact(updated);
  }
}

export async function getEmergencyContactService(): Promise<EmergencyContactService> {
  return new EmergencyContactService(await getDatabaseClient());
}
