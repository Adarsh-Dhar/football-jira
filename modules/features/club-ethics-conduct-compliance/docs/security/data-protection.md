# Data protection — club ethics conduct compliance

- Tenant isolation: every table has `club_id`; RLS policies add a
  second layer at the database.
- No secrets or PII beyond operational fields are stored.
- Parameterised queries only — repositories never interpolate
  user input into SQL.
