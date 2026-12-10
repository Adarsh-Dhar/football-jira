import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import {
  duplicateActiveMembership,
  invalidInput,
  memberDepartmentArchived,
  memberInvalidStatus,
  memberNotFound,
} from "../errors/index.ts";
import { createMemberEvent } from "../events/index.ts";
import {
  MemberRepository,
  toMember,
} from "../repositories/member.repository.ts";
import { DepartmentRepository } from "../repositories/department.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { paginationMetadata } from "../utils/index.ts";
import {
  MEMBER_STATUSES,
  type MemberStatus,
} from "../types/index.ts";

export interface MemberListQuery {
  status?: string;
  departmentId?: string;
  personId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMemberInput {
  departmentId: string;
  personId: string;
  roleTitle?: string;
}

export interface UpdateMemberInput {
  departmentId?: string;
  personId?: string;
  roleTitle?: string;
  status?: string;
}

const MEMBER_TRANSITIONS: Record<
  MemberStatus,
  readonly MemberStatus[]
> = {
  active: ["ended"],
  ended: [],
};

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "member",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export class MemberService {
  private readonly members: MemberRepository;
  private readonly departments: DepartmentRepository;

  constructor(private readonly db: SqlClient) {
    this.members = new MemberRepository(db);
    this.departments = new DepartmentRepository(db);
  }

  async list(clubId: string, query: MemberListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.members.list(clubId, {
      departmentId: query.departmentId,
      personId: query.personId,
      status: query.status,
      page,
      limit: pageSize,
    });

    return {
      data: rows.map(toMember),
      meta: paginationMetadata(total, page, pageSize),
    };
  }

  async get(clubId: string, memberId: string) {
    const row = await this.members.findById(clubId, memberId);
    if (!row) {
      throw memberNotFound(memberId);
    }
    return toMember(row);
  }

  private async assertDepartmentActive(
    clubId: string,
    departmentId: string,
  ): Promise<void> {
    const dept = await this.departments.findById(
      clubId,
      departmentId,
    );
    if (!dept) {
      throw memberDepartmentArchived(departmentId);
    }
    if (dept.status !== "active") {
      throw memberDepartmentArchived(departmentId);
    }
  }

  private async assertNoDuplicate(
    clubId: string,
    departmentId: string,
    personId: string,
    excludeMemberId?: string,
  ): Promise<void> {
    const existing = await this.members.findActiveMembership(
      clubId,
      departmentId,
      personId,
    );
    if (existing && existing.id !== excludeMemberId) {
      throw duplicateActiveMembership({
        departmentId,
        personId,
      });
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMemberInput,
    correlationId?: string,
  ) {
    await this.assertDepartmentActive(clubId, input.departmentId);
    await this.assertNoDuplicate(
      clubId,
      input.departmentId,
      input.personId,
    );

    const member = await this.members.create({
      clubId,
      departmentId: input.departmentId,
      personId: input.personId,
      roleTitle: input.roleTitle,
    });

    await new EventOutboxWriter(this.db).append(
      createMemberEvent(
        "created",
        toMember(member),
        domainEventMeta(clubId, actorId, member.id, correlationId),
      ),
    );

    return toMember(member);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    memberId: string,
    fields: UpdateMemberInput,
    correlationId?: string,
  ) {
    const existing = await this.members.findById(clubId, memberId);
    if (!existing) {
      throw memberNotFound(memberId);
    }

    if (fields.status !== undefined) {
      if (
        !MEMBER_STATUSES.includes(fields.status as MemberStatus)
      ) {
        throw invalidInput(
          `Unknown member status: ${fields.status}`,
        );
      }
      const allowed =
        MEMBER_TRANSITIONS[existing.status as MemberStatus] ??
        [];
      if (
        fields.status !== existing.status &&
        !allowed.includes(fields.status as MemberStatus)
      ) {
        throw memberInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const effectiveDepartmentId =
      fields.departmentId !== undefined
        ? fields.departmentId
        : existing.department_id;
    const effectivePersonId =
      fields.personId !== undefined
        ? fields.personId
        : existing.person_id;

    // Ended memberships are immutable history - only the
    // active -> ended transition may touch them.
    const statusBecomesEnded =
      fields.status === "ended" && existing.status === "active";
    const otherChanges =
      fields.departmentId !== undefined ||
      fields.personId !== undefined ||
      fields.roleTitle !== undefined;

    if (existing.status === "ended" && otherChanges) {
      throw memberInvalidStatus({
        reason: "Ended memberships cannot be modified",
      });
    }
    if (existing.status === "ended" && fields.status === "active") {
      throw memberInvalidStatus({
        from: existing.status,
        to: fields.status,
      });
    }
    if (statusBecomesEnded && otherChanges) {
      // Ending wins: ignore field edits bundled with the
      // transition so the row only records the status change.
      fields = { status: "ended" };
    }

    if (effectiveDepartmentId !== existing.department_id) {
      await this.assertDepartmentActive(
        clubId,
        effectiveDepartmentId,
      );
    }
    if (
      effectiveDepartmentId !== existing.department_id ||
      effectivePersonId !== existing.person_id
    ) {
      await this.assertNoDuplicate(
        clubId,
        effectiveDepartmentId,
        effectivePersonId,
        memberId,
      );
    }

    const updated = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new MemberRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.update(clubId, memberId, {
          departmentId:
            fields.departmentId !== undefined
              ? fields.departmentId
              : undefined,
          personId:
            fields.personId !== undefined
              ? fields.personId
              : undefined,
          roleTitle: fields.roleTitle,
          status: fields.status,
        });
        if (!row) {
          throw memberNotFound(memberId);
        }

        const meta = domainEventMeta(
          clubId,
          actorId,
          memberId,
          correlationId,
        );
        if (statusBecomesEnded) {
          await outbox.append(
            createMemberEvent(
              "ended",
              {
                memberId,
                departmentId: row.department_id,
                personId: row.person_id,
              },
              meta,
            ),
          );
        } else {
          await outbox.append(
            createMemberEvent(
              "updated",
              {
                memberId,
                changes: Object.keys(fields),
              },
              meta,
            ),
          );
        }
        return row;
      },
    );

    return toMember(updated);
  }
}

export async function getMemberService(): Promise<MemberService> {
  return new MemberService(await getDatabaseClient());
}
