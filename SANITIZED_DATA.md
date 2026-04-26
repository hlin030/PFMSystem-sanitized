# Sanitized Analysis Data

This branch is prepared for external code analysis.

The ledger files contain generated fixture data only. Merchant names, notes,
transaction numbers, amounts, and dates are synthetic.

Coverage intentionally includes:

- 27 monthly periods from 2024-01 through 2026-03.
- 1,008 ledger rows across income and expense flows.
- Common expense categories such as food, transport, health, housing,
  education, communication, insurance, gifts, clothing, and uncategorized rows.
- Income rows, refunds, repeated merchants, fixed monthly expenses, manual
  entries, category overrides, and one deleted duplicate example.

The original private ledger details should remain only in the private `main`
branch or local backups.
