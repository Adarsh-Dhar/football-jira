# ADR 001 — Database choice

**Status:** accepted

All module state lives in the shared Postgres database. Tables are
created by numbered migrations discovered by the central runner;
tenant isolation uses `club_id` plus row-level security.
