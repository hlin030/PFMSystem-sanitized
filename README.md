# PFMSystem

PFMSystem is the standalone personal finance management project extracted from the old Playground Accounting app.

## Structure

- `api/`: FastAPI backend routes and persistence.
- `web/`: Vite React frontend and Cloudflare Workers frontend deployment config.
- `data/`: JSON seed/state files used by the local backend.
- `scripts/`: local helper scripts.

## Local Startup

Backend:

```powershell
cd C:\Users\linho\Documents\PFMSystem
.\scripts\start_api.ps1
```

Frontend:

```powershell
cd C:\Users\linho\Documents\PFMSystem\web
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open:

```text
http://127.0.0.1:5173/accounting.html
```

## Deployment

The existing Cloudflare Workers frontend deployment path is preserved:

```powershell
cd C:\Users\linho\Documents\PFMSystem
.\scripts\deploy_workers_frontend.ps1
```
