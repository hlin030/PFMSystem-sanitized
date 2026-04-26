from __future__ import annotations

import json
import os
import re
from pathlib import Path
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, MetaData, String, Table, Text, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from sqlalchemy.sql import func


class Base(DeclarativeBase):
    pass


class AccountingManualEntryRow(Base):
    __tablename__ = "accounting_manual_entries"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    type: Mapped[str] = mapped_column(String(32))
    amount: Mapped[str] = mapped_column(String(64))
    merchant: Mapped[str] = mapped_column(Text, default="")
    account: Mapped[str] = mapped_column(Text, default="")
    financial_account: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(Text, default="")
    subcategory: Mapped[str] = mapped_column(Text, default="")
    transaction_no: Mapped[str] = mapped_column(Text, default="")
    note: Mapped[str] = mapped_column(Text, default="")
    datetime: Mapped[str] = mapped_column(String(32))
    saved_at: Mapped[str] = mapped_column(String(64), default="")
    scope: Mapped[str] = mapped_column(Text, default="")
    auto_bookkeeping_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    auto_bookkeeping_cycle: Mapped[str] = mapped_column(String(32), default="")
    auto_bookkeeping_time: Mapped[str] = mapped_column(String(16), default="")
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AccountingLedgerOverrideRow(Base):
    __tablename__ = "accounting_ledger_overrides"

    row_key: Mapped[str] = mapped_column(String(512), primary_key=True)
    type: Mapped[str] = mapped_column(String(32))
    merchant: Mapped[str] = mapped_column(Text, default="")
    account: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(Text, default="")
    subcategory: Mapped[str] = mapped_column(Text, default="")
    note: Mapped[str] = mapped_column(Text, default="")
    date_time: Mapped[str] = mapped_column(String(32))
    amount: Mapped[str] = mapped_column(String(64))
    deleted: Mapped[bool] = mapped_column(Boolean, default=False)


class AccountingBaseLedgerRow(Base):
    __tablename__ = "accounting_base_ledger"

    row_key: Mapped[str] = mapped_column(String(512), primary_key=True)
    month_key: Mapped[str] = mapped_column(String(16), index=True)
    type: Mapped[str] = mapped_column(String(32))
    date_time: Mapped[str] = mapped_column(String(32))
    merchant: Mapped[str] = mapped_column(Text, default="")
    account: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(Text, default="")
    subcategory: Mapped[str] = mapped_column(Text, default="")
    note: Mapped[str] = mapped_column(Text, default="")
    amount: Mapped[str] = mapped_column(String(64))
    icon: Mapped[str] = mapped_column(Text, default="")
    tone: Mapped[str] = mapped_column(Text, default="")
    meta: Mapped[str] = mapped_column(Text, default="")


class AccountingStore:
    def __init__(self, project_root: Path) -> None:
        self.project_root = project_root
        configured_data_dir = os.getenv("ACCOUNTING_DATA_DIR", "").strip()
        if configured_data_dir:
            data_dir = Path(configured_data_dir)
            self.data_dir = data_dir if data_dir.is_absolute() else project_root / data_dir
        else:
            self.data_dir = project_root / "data"
        self.web_dir = project_root / "web"
        self.manual_entries_file = self.data_dir / "accounting_manual_entries.json"
        self.ledger_overrides_file = self.data_dir / "accounting_ledger_overrides.json"
        self.base_ledger_file = self.web_dir / "accounting-month-ledger.js"
        database_url = os.getenv("ACCOUNTING_DATABASE_URL", "").strip()
        if not database_url:
            database_url = f"sqlite:///{(self.data_dir / 'accounting.sqlite3').as_posix()}"
        elif database_url.startswith("postgresql://") and "+psycopg" not in database_url:
            database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.engine = create_engine(database_url, future=True)
        Base.metadata.create_all(self.engine)
        self._migrate_json_if_needed()

    def read_manual_entries(self) -> list[dict]:
        table = self._manual_entries_table()
        order_column = table.c.created_at if "created_at" in table.c else table.c.datetime
        with self.engine.begin() as connection:
            rows = connection.execute(select(table).order_by(order_column.desc())).mappings().all()
        return [self._manual_entry_record_to_dict(row) for row in rows]

    def replace_manual_entries(self, items: list[dict]) -> list[dict]:
        normalized = [self._normalize_manual_entry(item) for item in items if isinstance(item, dict)]
        table = self._manual_entries_table()
        columns = set(table.c.keys())
        with self.engine.begin() as connection:
            connection.execute(table.delete())
            if normalized:
                connection.execute(
                    table.insert(),
                    [self._filter_record_columns(self._manual_entry_db_values(item), columns) for item in normalized],
                )
        return self.read_manual_entries()

    def create_manual_entry(self, item: dict) -> list[dict]:
        payload = self._normalize_manual_entry(item)
        table = self._manual_entries_table()
        columns = set(table.c.keys())
        with self.engine.begin() as connection:
            connection.execute(
                table.insert().values(self._filter_record_columns(self._manual_entry_db_values(payload), columns))
            )
        return self.read_manual_entries()

    def update_manual_entry(self, entry_id: str, item: dict) -> list[dict]:
        payload = self._normalize_manual_entry({**item, "id": entry_id})
        table = self._manual_entries_table()
        columns = set(table.c.keys())
        values = self._filter_record_columns(self._manual_entry_db_values(payload), columns)
        with self.engine.begin() as connection:
            exists = connection.execute(
                select(table.c.id).where(table.c.id == entry_id)
            ).scalar_one_or_none()
            if exists is None:
                connection.execute(table.insert().values(values))
            else:
                connection.execute(table.update().where(table.c.id == entry_id).values(values))
        return self.read_manual_entries()

    def delete_manual_entry(self, entry_id: str) -> list[dict]:
        table = self._manual_entries_table()
        with self.engine.begin() as connection:
            connection.execute(table.delete().where(table.c.id == entry_id))
        return self.read_manual_entries()

    def read_ledger_overrides(self) -> dict[str, dict]:
        table = self._ledger_overrides_table()
        with self.engine.begin() as connection:
            rows = connection.execute(select(table)).mappings().all()
        return {
            str(row.get("row_key") or ""): self._ledger_override_record_to_dict(row)
            for row in rows
        }

    def read_base_ledger(self) -> dict[str, list[dict]]:
        try:
            table = self._base_ledger_table()
            order_columns = [column for name, column in (("month_key", table.c.get("month_key")), ("date_time", table.c.get("date_time"))) if column is not None]
            statement = select(table)
            if order_columns:
                statement = statement.order_by(*order_columns)
            with self.engine.begin() as connection:
                rows = connection.execute(statement).mappings().all()
        except Exception:
            return self._read_base_ledger_js()
        grouped: dict[str, list[dict]] = {}
        for row in rows:
            month_key = str(row.get("month_key") or "")
            grouped.setdefault(month_key, []).append(self._base_ledger_record_to_dict(row))
        return grouped or self._read_base_ledger_js()

    def replace_ledger_overrides(self, items: dict[str, dict]) -> dict[str, dict]:
        normalized = {
            str(key): self._normalize_ledger_override(value)
            for key, value in items.items()
            if isinstance(value, dict)
        }
        table = self._ledger_overrides_table()
        columns = set(table.c.keys())
        with self.engine.begin() as connection:
            connection.execute(table.delete())
            if normalized:
                connection.execute(
                    table.insert(),
                    [
                        self._filter_record_columns(
                            {"row_key": key, **self._ledger_override_db_values(value)},
                            columns,
                        )
                        for key, value in normalized.items()
                    ],
                )
        return self.read_ledger_overrides()

    def _migrate_json_if_needed(self) -> None:
        with Session(self.engine) as session:
            has_manual_entries = session.scalar(select(func.count()).select_from(AccountingManualEntryRow)) or 0
            has_overrides = session.scalar(select(func.count()).select_from(AccountingLedgerOverrideRow)) or 0
            if has_manual_entries == 0:
                for item in self._read_manual_entries_json():
                    session.add(AccountingManualEntryRow(**self._manual_entry_db_values(item)))
            if has_overrides == 0:
                for key, value in self._read_ledger_overrides_json().items():
                    session.add(AccountingLedgerOverrideRow(row_key=key, **self._ledger_override_db_values(value)))
            session.commit()

    def _manual_entries_table(self) -> Table:
        return Table("accounting_manual_entries", MetaData(), autoload_with=self.engine)

    def _ledger_overrides_table(self) -> Table:
        return Table("accounting_ledger_overrides", MetaData(), autoload_with=self.engine)

    def _base_ledger_table(self) -> Table:
        return Table("accounting_base_ledger", MetaData(), autoload_with=self.engine)

    def _filter_record_columns(self, values: dict, columns: set[str]) -> dict:
        return {key: value for key, value in values.items() if key in columns}

    def _read_manual_entries_json(self) -> list[dict]:
        if not self.manual_entries_file.exists():
            return []
        payload = json.loads(self.manual_entries_file.read_text(encoding="utf-8"))
        items = payload.get("items", []) if isinstance(payload, dict) else []
        return [self._normalize_manual_entry(item) for item in items if isinstance(item, dict)]

    def _read_ledger_overrides_json(self) -> dict[str, dict]:
        if not self.ledger_overrides_file.exists():
            return {}
        payload = json.loads(self.ledger_overrides_file.read_text(encoding="utf-8"))
        items = payload.get("items", {}) if isinstance(payload, dict) else {}
        return {
            str(key): self._normalize_ledger_override(value)
            for key, value in items.items()
            if isinstance(value, dict)
        }

    def _read_base_ledger_js(self) -> dict[str, list[dict]]:
        if not self.base_ledger_file.exists():
            return {}
        payload = self.base_ledger_file.read_text(encoding="utf-8").strip()
        prefix = "window.__MONTH_LEDGER__ = "
        if not payload.startswith(prefix):
            return {}
        raw_json = payload[len(prefix):].rstrip(" ;\n\r\t")
        items = json.loads(raw_json)
        if not isinstance(items, dict):
            return {}
        normalized: dict[str, list[dict]] = {}
        seen_ids: dict[str, int] = {}
        for key, rows in items.items():
            if not isinstance(rows, list):
                continue
            month_rows: list[dict] = []
            for row in rows:
                if not isinstance(row, dict):
                    continue
                normalized_row = self._normalize_base_ledger_item(row)
                source_id = normalized_row["sourceId"]
                duplicate_count = seen_ids.get(source_id, 0)
                if duplicate_count:
                    normalized_row["sourceId"] = f"{source_id}#{duplicate_count + 1}"
                seen_ids[source_id] = duplicate_count + 1
                month_rows.append(normalized_row)
            normalized[str(key)] = month_rows
        return normalized

    def _normalize_manual_entry(self, item: dict) -> dict:
        return {
            "id": str(item.get("id") or uuid4().hex),
            "type": str(item.get("type") or ""),
            "amount": str(item.get("amount") or ""),
            "merchant": str(item.get("merchant") or ""),
            "account": str(item.get("account") or ""),
            "financialAccount": str(item.get("financialAccount") or ""),
            "category": str(item.get("category") or ""),
            "subcategory": str(item.get("subcategory") or ""),
            "transactionNo": str(item.get("transactionNo") or ""),
            "note": str(item.get("note") or ""),
            "datetime": str(item.get("datetime") or ""),
            "savedAt": str(item.get("savedAt") or ""),
            "scope": str(item.get("scope") or ""),
            "autoBookkeepingEnabled": bool(item.get("autoBookkeepingEnabled", False)),
            "autoBookkeepingCycle": str(item.get("autoBookkeepingCycle") or ""),
            "autoBookkeepingTime": str(item.get("autoBookkeepingTime") or ""),
        }

    def _normalize_ledger_override(self, item: dict) -> dict:
        return {
            "type": str(item.get("type") or ""),
            "merchant": str(item.get("merchant") or ""),
            "account": str(item.get("account") or ""),
            "category": str(item.get("category") or ""),
            "subcategory": str(item.get("subcategory") or ""),
            "note": str(item.get("note") or ""),
            "dateTime": str(item.get("dateTime") or ""),
            "amount": str(item.get("amount") or ""),
            "deleted": bool(item.get("deleted", False)),
        }

    def _normalize_base_ledger_item(self, item: dict) -> dict:
        row = {
            "type": str(item.get("type") or ""),
            "dateTime": str(item.get("dateTime") or ""),
            "merchant": str(item.get("merchant") or ""),
            "account": str(item.get("account") or ""),
            "category": str(item.get("category") or ""),
            "subcategory": str(item.get("subcategory") or "").strip(),
            "note": str(item.get("note") or ""),
            "amount": str(item.get("amount") or ""),
            "icon": str(item.get("icon") or ""),
            "tone": str(item.get("tone") or ""),
            "meta": str(item.get("meta") or ""),
        }
        row["sourceId"] = self._build_base_ledger_row_key(row)
        return row

    def _build_base_ledger_row_key(self, row: dict) -> str:
        return "|".join(
            [
                str(row.get("type") or ""),
                str(row.get("dateTime") or ""),
                str(row.get("category") or ""),
                str(row.get("subcategory") or "").strip(),
                str(row.get("account") or ""),
                str(row.get("amount") or ""),
                str(row.get("merchant") or ""),
                str(row.get("note") or ""),
            ]
        )

    def _manual_entry_db_values(self, item: dict) -> dict:
        return {
            "id": item["id"],
            "type": item["type"],
            "amount": item["amount"],
            "merchant": item["merchant"],
            "account": item["account"],
            "financial_account": item["financialAccount"],
            "category": item["category"],
            "subcategory": item["subcategory"],
            "transaction_no": item["transactionNo"],
            "note": item["note"],
            "datetime": item["datetime"],
            "saved_at": item["savedAt"],
            "scope": item["scope"],
            "auto_bookkeeping_enabled": item["autoBookkeepingEnabled"],
            "auto_bookkeeping_cycle": item["autoBookkeepingCycle"],
            "auto_bookkeeping_time": item["autoBookkeepingTime"],
        }

    def _ledger_override_db_values(self, item: dict) -> dict:
        return {
            "type": item["type"],
            "merchant": item["merchant"],
            "account": item["account"],
            "category": item["category"],
            "subcategory": item["subcategory"],
            "note": item["note"],
            "date_time": item["dateTime"],
            "amount": item["amount"],
            "deleted": item["deleted"],
        }

    def _base_ledger_db_values(self, month_key: str, item: dict) -> dict:
        return {
            "month_key": month_key,
            "type": item["type"],
            "date_time": item["dateTime"],
            "merchant": item["merchant"],
            "account": item["account"],
            "category": item["category"],
            "subcategory": item["subcategory"],
            "note": item["note"],
            "amount": item["amount"],
            "icon": item["icon"],
            "tone": item["tone"],
            "meta": item["meta"],
        }

    def _manual_entry_record_to_dict(self, row: dict) -> dict:
        return {
            "id": str(row.get("id") or ""),
            "type": str(row.get("type") or ""),
            "amount": str(row.get("amount") or ""),
            "merchant": str(row.get("merchant") or ""),
            "account": str(row.get("account") or ""),
            "financialAccount": str(row.get("financial_account") or ""),
            "category": str(row.get("category") or ""),
            "subcategory": str(row.get("subcategory") or ""),
            "transactionNo": str(row.get("transaction_no") or ""),
            "note": str(row.get("note") or ""),
            "datetime": str(row.get("datetime") or ""),
            "savedAt": str(row.get("saved_at") or ""),
            "scope": str(row.get("scope") or ""),
            "autoBookkeepingEnabled": bool(row.get("auto_bookkeeping_enabled", False)),
            "autoBookkeepingCycle": str(row.get("auto_bookkeeping_cycle") or ""),
            "autoBookkeepingTime": str(row.get("auto_bookkeeping_time") or ""),
        }

    def _ledger_override_record_to_dict(self, row: dict) -> dict:
        return {
            "type": str(row.get("type") or ""),
            "merchant": str(row.get("merchant") or ""),
            "account": str(row.get("account") or ""),
            "category": str(row.get("category") or ""),
            "subcategory": str(row.get("subcategory") or ""),
            "note": str(row.get("note") or ""),
            "dateTime": str(row.get("date_time") or ""),
            "amount": str(row.get("amount") or ""),
            "deleted": bool(row.get("deleted", False)),
        }

    def _base_ledger_record_to_dict(self, row: dict) -> dict:
        return {
            "type": str(row.get("type") or ""),
            "dateTime": str(row.get("date_time") or ""),
            "merchant": str(row.get("merchant") or ""),
            "account": str(row.get("account") or ""),
            "category": str(row.get("category") or ""),
            "subcategory": str(row.get("subcategory") or ""),
            "note": str(row.get("note") or ""),
            "amount": str(row.get("amount") or ""),
            "icon": str(row.get("icon") or ""),
            "tone": str(row.get("tone") or ""),
            "meta": str(row.get("meta") or ""),
            "sourceId": str(row.get("row_key") or ""),
        }
