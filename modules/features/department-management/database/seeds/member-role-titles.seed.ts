import type { Seed } from "./seed.types.ts";

const MEMBER_ROLE_TITLES = [
  { key: "head", label: "Head of Department" },
  { key: "deputy_head", label: "Deputy Head" },
  { key: "manager", label: "Manager" },
  { key: "coordinator", label: "Coordinator" },
  { key: "officer", label: "Officer" },
  { key: "liaison", label: "Liaison" },
  { key: "member", label: "Member" },
] as const;

/** Suggested role titles for department members. */
export const seed: Seed = {
  id: "member-role-titles",
  name: "Member role titles",
  statements: MEMBER_ROLE_TITLES.map((role, index) => ({
    text: `INSERT INTO dept_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'member_role_title', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [role.key, role.label, index],
  })),
};
