# MATCHDAY OS — Forge UI update

This patch updates the existing Forge UI Kit frontend so it uses the working Forge Remote connection and the existing Express backend APIs.

## Files included

The ZIP contains only these four frontend files:

- `matchday-os/src/frontend/main-ui-kit/api.js`
- `matchday-os/src/frontend/main-ui-kit/feature-catalog.js`
- `matchday-os/src/frontend/main-ui-kit/jira-global-page.jsx`
- `matchday-os/src/frontend/main-ui-kit/jira-issue-panel.jsx`

It deliberately does **not** include `manifest.yml`, backend files, migrations, `.env`, or credentials. Preserve the `manifest.yml` from your working local project because it contains your actual public HTTPS remote URL and current Forge settings.

## UI included

- MATCHDAY OS global page with Overview, Workspaces, Calendar, Briefings, Reports & Insights, and Settings tabs.
- Eight navigation areas: Management, Football, Player Management, Club Operations, People & Culture, Business & Governance, Intelligence, and Administration.
- All 40 backend feature modules are mapped into those areas.
- A generated resource catalogue based on the actual backend route definitions: 348 collection/list resources, 327 detail routes, 344 create routes, and 327 update routes where the backend exposes those methods.
- Live Command Centre data for KPIs, notifications, calendar events, briefings, reports, and widgets.
- Dashboard summaries for players, fixtures, injuries, suspensions, departments, and training sessions where the current user has access.
- Create forms for the six existing Command Centre resource groups.
- Generic resource browsing, detail viewing, create via backend JSON schema, and limited allowlisted updates where a matching backend route exists.
- Loading, empty, error, permission-denied, and unprovisioned-user states.
- Jira issue panel with a compact live club summary.

## Apply the patch

1. Back up your current `matchday-os/src/frontend/main-ui-kit` directory.
2. Download `MATCHDAY-OS-forge-ui-patch.zip`.
3. From the project root (the directory containing `matchday-os/`), run:

   ```bash
   unzip -o ~/Downloads/MATCHDAY-OS-forge-ui-patch.zip
   ```

4. Do not replace your working `matchday-os/manifest.yml`.
5. Ensure your Express backend and its HTTPS remote/tunnel are running.
6. From the Forge app directory, validate and deploy:

   ```bash
   cd matchday-os
   forge lint
   forge deploy --non-interactive --e development
   ```

7. Open Jira and visit Apps → MATCHDAY OS. Open a Jira issue to check the issue panel.

For source-code-only changes, an existing Forge installation normally receives the newly deployed app version without a reinstall. Reinstall/upgrade only when Forge requires it, or when you changed scopes, permissions, remotes, or other installation configuration.

## Important usage notes

- The UI does not contain demo KPI records. The KPI values displayed are fetched from your connected backend.
- The user’s accessible club memberships are loaded from `/forge/bootstrap`; the frontend sends the selected club context, while the backend remains responsible for authorisation and tenant isolation.
- A 403 response means the authenticated user lacks the permission required by that backend module. The UI does not bypass it.
- Generic workspace create uses a JSON request body because each backend resource has its own validation schema. The backend remains the source of truth for validation.
- Generic update exposes only a small allowlist of non-sensitive fields. Complex operations such as return-to-play clearance, disciplinary appeals, contract approvals, safeguarding workflows, transfer approvals, and financial authorisation should use purpose-built module screens and APIs rather than this generic editor.
- This patch provides a connected application shell and a live resource workspace across all 40 technical modules. It is not a claim that every one of the 25 product areas already has a bespoke multi-step UI. Those dedicated workflows should be built as the next UI layer using the backend endpoints and schemas.

## Validation performed on this patch

- JavaScript/JSX syntax transpilation completed successfully for all four files.
- The feature catalogue was checked: 40 unique modules, eight navigation groups, no unmapped modules, and the resource counts listed above.
- Forge CLI lint, dependency installation, deployment, and visual testing inside your Jira tenant were not run in this environment. Run `forge lint` and `forge deploy` in your local Forge project before using it.
