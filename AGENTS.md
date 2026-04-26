# AGENTS.md

## Scope

PFMSystem is a standalone personal finance management project. Treat this repository as independent from `C:\Users\linho\Documents\Playground` and `C:\Users\linho\Documents\ChanStock`.

Main directories:

- `api/`: FastAPI backend.
- `web/`: React frontend and Workers frontend.
- `data/`: local JSON state and seed data.
- `scripts/`: project scripts.

## Working Rules

- Avoid over-engineering.
- Only make changes directly requested or clearly necessary.
- Keep solutions simple and focused.
- Do not add features, refactor code, or make unrelated improvements.
- Do not add docstrings, comments, or type annotations to code you did not change.
- Only add comments where the logic is not self-evident.
- Trust internal code and framework guarantees.
- Validate only at system boundaries such as user input and external APIs.
- Do not create helpers, utilities, or abstractions for one-time operations.
- If something is certainly unused, delete it instead of leaving compatibility shims.

## Verification

Use the smallest check that covers the change.

Common checks:

```powershell
python -m compileall api
cd web
npm run build
```
