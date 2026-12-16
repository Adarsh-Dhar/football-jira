import { describe, expect, it, vi } from "vitest";

// DepartmentWorkspace and the workspace components import UI Kit
// components; stub the whole module so the queue configs can be
// inspected without a DOM or Forge runtime.
vi.mock("@forge/react", () => {
  const stub = () => null;
  return new Proxy(
    {},
    {
      get: (target, prop) => {
        if (prop === "__esModule") return true;
        // Never expose then/catch/finally - a function there makes the
        // mocked module look thenable and hangs dynamic import.
        if (prop === "then" || prop === "catch" || prop === "finally") {
          return undefined;
        }
        if (typeof prop === "symbol") return undefined;
        if (!(prop in target)) target[prop] = stub;
        return target[prop];
      },
    },
  );
});

import {
  actionAcceptsReason,
  buildCreateBody,
  fieldValue,
  recordFormValues,
  resolveActionRequest,
  resolveRecordUrl,
} from "../components/ops/DepartmentWorkspace";
import ContractsWorkspace from "../components/contracts/ContractsWorkspace";
import FinanceWorkspace from "../components/finance/FinanceWorkspace";
import GovernanceWorkspace from "../components/governance/GovernanceWorkspace";
import IntelligenceWorkspace from "../components/intelligence/IntelligenceWorkspace";
import MediaWorkspace from "../components/media/MediaWorkspace";
import PeopleAcademyWorkspace from "../components/people/PeopleAcademyWorkspace";
import PlayerRelationsWorkspace from "../components/relations/PlayerRelationsWorkspace";
import ClubOperationsWorkspace from "../components/club-operations/ClubOperationsWorkspace";

const WORKSPACES = {
  Contracts: ContractsWorkspace,
  Finance: FinanceWorkspace,
  Governance: GovernanceWorkspace,
  Intelligence: IntelligenceWorkspace,
  Media: MediaWorkspace,
  "People & Academy": PeopleAcademyWorkspace,
  "Player Relations": PlayerRelationsWorkspace,
  "Club Operations": ClubOperationsWorkspace,
};

function queuesOf(Component) {
  // Some workspaces wrap DepartmentWorkspace in extra panels (e.g.
  // Finance adds InvoicePayments), so search the element tree for
  // the queues prop rather than assuming it is the root element.
  function find(node) {
    if (!node || typeof node !== "object") return null;
    if (node.props?.queues) return node.props.queues;
    const children = node.props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = find(child);
      if (found) return found;
    }
    return null;
  }
  return find(Component()) ?? [];
}

describe("department workspace configs", () => {
  for (const [name, Component] of Object.entries(WORKSPACES)) {
    describe(name, () => {
      const queues = queuesOf(Component);

      it("declares at least one queue", () => {
        expect(queues.length).toBeGreaterThan(0);
      });

      it("every queue has a title and an API path", () => {
        for (const queue of queues) {
          expect(queue.title, "queue title").toBeTruthy();
          expect(queue.path, `${queue.title} path`).toMatch(/^\/(modules|shared)\//);
        }
      });

      it("field columns have keys and labels", () => {
        for (const queue of queues) {
          for (const field of queue.fields ?? []) {
            const keys = Array.isArray(field.key) ? field.key : [field.key];
            expect(keys.every((k) => typeof k === "string" && k.length > 0)).toBe(true);
            expect(field.label).toBeTruthy();
          }
        }
      });

      it("create/edit forms only use supported field types", () => {
        const supported = new Set([
          "text", "textarea", "number", "date", "datetime-local", "time",
          "select", "checkbox", "entity", undefined,
        ]);
        for (const queue of queues) {
          for (const config of [queue.create, queue.edit]) {
            for (const field of config?.fields ?? []) {
              expect(supported.has(field.type), `${queue.title}/${field.key} type`).toBe(true);
              if (field.type === "entity") {
                expect(field.entity?.module, `${queue.title}/${field.key} entity module`).toBeTruthy();
                expect(field.entity?.resource, `${queue.title}/${field.key} entity resource`).toBeTruthy();
              }
            }
          }
        }
      });

      it("every action is either a status transition or an endpoint call", () => {
        for (const queue of queues) {
          for (const action of queue.actions ?? []) {
            expect(action.label, `${queue.title} action label`).toBeTruthy();
            const isEndpoint = Boolean(action.endpoint || action.method);
            if (isEndpoint) {
              expect(
                action.method === undefined || typeof action.method === "string",
              ).toBe(true);
            } else {
              expect(action.status, `${queue.title}/${action.label} status`).toBeTruthy();
            }
            if (action.when !== undefined) {
              expect(Array.isArray(action.when)).toBe(true);
              expect(action.when.length).toBeGreaterThan(0);
            }
          }
        }
      });
    });
  }
});

describe("resolveActionRequest", () => {
  const queue = { path: "/modules/test/items" };
  const row = { id: "rec-1" };

  it("legacy status actions PATCH { status } to the record URL", () => {
    const req = resolveActionRequest(queue, row, { label: "Approve", status: "approved" });
    expect(req).toEqual({
      url: "/modules/test/items/rec-1",
      method: "PATCH",
      body: { status: "approved" },
    });
  });

  it("relative endpoints append to the record URL", () => {
    const req = resolveActionRequest(queue, row, {
      label: "Approve",
      method: "POST",
      endpoint: "approve",
    });
    expect(req.url).toBe("/modules/test/items/rec-1/approve");
    expect(req.method).toBe("POST");
    expect(req.body).toEqual({});
  });

  it("absolute endpoints substitute :id", () => {
    const req = resolveActionRequest(queue, row, {
      label: "Accept",
      method: "POST",
      endpoint: "/modules/ai/suggestions/:id/accept",
    });
    expect(req.url).toBe("/modules/ai/suggestions/rec-1/accept");
  });

  it("danger/reject actions default to a { reason } body", () => {
    const req = resolveActionRequest(queue, row, {
      label: "Reject",
      method: "POST",
      endpoint: "reject",
      danger: true,
    }, "not suitable");
    expect(req.body).toEqual({ reason: "not suitable" });
  });

  it("custom body functions receive the row and reason", () => {
    const req = resolveActionRequest(queue, row, {
      label: "Decide",
      method: "POST",
      endpoint: "decide",
      body: (r, reason) => ({ id: r.id, note: reason }),
    }, "why");
    expect(req.body).toEqual({ id: "rec-1", note: "why" });
  });
});

describe("actionAcceptsReason", () => {
  it("is on for danger and reject-like labels by default", () => {
    expect(actionAcceptsReason({ label: "Reject", danger: true })).toBe(true);
    expect(actionAcceptsReason({ label: "Decline request" })).toBe(true);
    expect(actionAcceptsReason({ label: "Approve", primary: true })).toBe(false);
  });

  it("respects an explicit reason flag", () => {
    expect(actionAcceptsReason({ label: "Cancel", reason: true })).toBe(true);
    expect(actionAcceptsReason({ label: "Reject", reason: false })).toBe(false);
  });
});

describe("buildCreateBody", () => {
  it("trims strings and drops empties", () => {
    const body = buildCreateBody(
      { fields: [{ key: "title" }, { key: "note" }] },
      { title: "  Hello  ", note: "   " },
    );
    expect(body).toEqual({ title: "Hello" });
  });

  it("converts checkboxes to booleans", () => {
    const body = buildCreateBody(
      { fields: [{ key: "active", type: "checkbox" }] },
      { active: true },
    );
    expect(body).toEqual({ active: true });
  });

  it("delegates to a custom body function", () => {
    const body = buildCreateBody(
      { body: (values) => ({ wrapped: values.x }) },
      { x: 1 },
    );
    expect(body).toEqual({ wrapped: 1 });
  });
});

describe("resolveRecordUrl", () => {
  it("substitutes :id placeholders", () => {
    expect(resolveRecordUrl("/modules/x/:id", "/modules/x", "a1")).toBe("/modules/x/a1");
  });

  it("appends the record id for absolute paths", () => {
    expect(resolveRecordUrl("/modules/x/items", "/modules/x", "a1")).toBe("/modules/x/items/a1");
  });

  it("defaults to the queue path", () => {
    expect(resolveRecordUrl(undefined, "/modules/x", "a1")).toBe("/modules/x/a1");
  });
});

describe("recordFormValues", () => {
  it("trims date/datetime values for form inputs", () => {
    const values = recordFormValues(
      [{ key: "startsOn", type: "date" }, { key: "at", type: "datetime-local" }],
      { startsOn: "2025-03-01", at: "2025-03-01T10:30:00.000Z", other: "x" },
    );
    expect(values.startsOn).toBe("2025-03-01");
    expect(values.at).toBe("2025-03-01T10:30");
    expect(values.other).toBeUndefined();
  });
});

describe("fieldValue", () => {
  it("supports fallback key lists and formats objects as JSON", () => {
    expect(fieldValue({ a: "", b: "hit" }, ["a", "b"])).toBe("hit");
    expect(fieldValue({ refs: [{ module: "fin", id: "1" }] }, "refs")).toContain("fin");
    expect(fieldValue({}, "missing")).toBeNull();
  });
});
