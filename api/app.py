from __future__ import annotations

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import router as accounting_router

app = FastAPI(title="PFMSystem API", version="0.1.0")
app.include_router(accounting_router)

cors_origins = [origin.strip() for origin in os.getenv("ACCOUNTING_CORS_ORIGINS", "").split(",") if origin.strip()]
if cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
