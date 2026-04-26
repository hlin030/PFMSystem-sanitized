from __future__ import annotations

import csv
import io
import re
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, File, UploadFile

from .accounting_store import AccountingStore
from .schemas import (
    AccountingManualEntry,
    AccountingManualEntriesResponse,
    AccountingLedgerOverridesResponse,
    AccountingLedgerOverridesUpdateRequest,
    AccountingImportCommitRequest,
    AccountingImportPreviewItem,
    AccountingImportPreviewResponse,
    AccountingSnapshotAggregate,
    AccountingSnapshotCategoryItem,
    AccountingSnapshotResponse,
)

router = APIRouter(prefix="/api/accounting")
accounting_store = AccountingStore(Path(__file__).resolve().parents[1])

def _normalize_text(value: str) -> str:
    return re.sub(r"\s+", "", str(value or "")).lower()


def _normalize_merchant_name(value: str) -> str:
    text = str(value or "").strip()
    text = re.sub(r"（快递电商）订单$", "", text)
    text = re.sub(r"[（(]?[订單]单详情[）)]?$", "", text)
    text = re.sub(r"-订单编号\d+$", "", text)
    text = re.sub(r"\s*订单$", "", text)
    text = re.sub(r"\s*代金券$", "", text)
    text = re.sub(r"[（(][^()（）]*[）)]", "", text)
    text = re.split(r"[·•]", text, maxsplit=1)[0]
    text = re.sub(r"(单人餐|双人餐|多人餐|套餐|午餐|晚餐|早餐|简餐|减脂餐)$", "", text)
    text = re.sub(r"\s+", " ", text).strip(" -")
    if re.search(r"wagas|沃歌斯", text, re.IGNORECASE):
        return "Wagas"
    return text


def _should_skip_meituan_row(merchant: str, note: str) -> bool:
    text = f"{merchant} {note}"
    return "月付" in text and ("还款" in text or "账单" in text)


def _normalize_amount(value: str | float | int) -> float:
    text = str(value or "").replace(",", "").strip()
    match = re.search(r"[+-]?\d+(?:\.\d+)?", text)
    if not match:
        return 0.0
    return float(match.group(0))


def _parse_datetime_text(value: str) -> str:
    text = str(value or "").strip().replace("/", "-")
    if not text:
        return ""
    formats = (
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%Y-%m-%d %H:%M:%S.%f",
        "%Y-%m-%d",
    )
    for fmt in formats:
        try:
            parsed = datetime.strptime(text, fmt)
            return parsed.strftime("%Y-%m-%d %H:%M:%S")
        except ValueError:
            continue
    return text


def _find_meituan_header_index(values: list[str], aliases: list[str]) -> int | None:
    normalized_values = [str(value or "").strip() for value in values]
    for alias in aliases:
        for idx, value in enumerate(normalized_values):
            if value == alias:
                return idx
    for alias in aliases:
        for idx, value in enumerate(normalized_values):
            if alias in value:
                return idx
    return None


def _load_month_ledger() -> dict[str, list[dict]]:
    return accounting_store.read_base_ledger()


def _build_ledger_entry_id(row: dict) -> str:
    if row.get("id"):
        return str(row["id"])
    return "|".join(
        [
            str(row.get("type", "")),
            str(row.get("dateTime", "")),
            str(row.get("category", "")),
            str(row.get("subcategory", "")).strip(),
            str(row.get("account", "")),
            str(row.get("amount", "")),
            str(row.get("merchant", "")),
            str(row.get("note", "")),
        ]
    )


def _load_existing_accounting_rows() -> list[dict]:
    month_ledger = _load_month_ledger()
    overrides = accounting_store.read_ledger_overrides()
    manual_entries = accounting_store.read_manual_entries()
    rows: list[dict] = []

    for items in month_ledger.values():
        for row in items or []:
            source_id = _build_ledger_entry_id(row)
            override = overrides.get(source_id)
            if override and override.get("deleted"):
                continue
            merged = {**row, **(override or {})}
            rows.append(
                {
                    "id": source_id,
                    "sourceId": source_id,
                    "type": merged.get("type", ""),
                    "dateTime": merged.get("dateTime", ""),
                    "merchant": merged.get("merchant", ""),
                    "account": merged.get("account", ""),
                    "financialAccount": merged.get("financialAccount", ""),
                    "category": merged.get("category", ""),
                    "subcategory": str(merged.get("subcategory", "")).strip(),
                    "transactionNo": merged.get("transactionNo", ""),
                    "note": merged.get("note", ""),
                    "amount": merged.get("amount", ""),
                    "icon": merged.get("icon", ""),
                    "tone": merged.get("tone", ""),
                    "meta": merged.get("meta", ""),
                    "source": "ledger",
                }
            )

    for item in manual_entries:
        rows.append(
            {
                "id": item.get("id", ""),
                "type": item.get("type", ""),
                "dateTime": _parse_datetime_text(str(item.get("datetime", "")).replace("T", " ")),
                "merchant": item.get("merchant", ""),
                "account": item.get("account", ""),
                "financialAccount": item.get("financialAccount", ""),
                "category": item.get("category", ""),
                "subcategory": str(item.get("subcategory", "")).strip(),
                "transactionNo": item.get("transactionNo", ""),
                "note": item.get("note", ""),
                "amount": item.get("amount", ""),
                "icon": item.get("icon", ""),
                "tone": item.get("tone", ""),
                "meta": item.get("meta", ""),
                "source": "manual",
            }
        )

    return rows


def _build_category_aggregate(rows: list[dict], row_type: str) -> AccountingSnapshotAggregate:
    grouped: dict[str, dict[str, float | int | str]] = {}
    for row in rows:
        if row.get("type") != row_type:
            continue
        category = str(row.get("category") or "未分类")
        amount = abs(_normalize_amount(row.get("amount", "0")))
        bucket = grouped.setdefault(category, {"category": category, "amount": 0.0, "count": 0})
        bucket["amount"] = float(bucket["amount"]) + amount
        bucket["count"] = int(bucket["count"]) + 1
    amount_entries = [
        AccountingSnapshotCategoryItem(category=str(item["category"]), amount=float(item["amount"]), count=int(item["count"]))
        for item in grouped.values()
    ]
    amount_entries.sort(key=lambda item: item.amount, reverse=True)
    count_entries = sorted(amount_entries, key=lambda item: item.count, reverse=True)
    return AccountingSnapshotAggregate(
        amount=amount_entries,
        count=count_entries,
        total=sum(item.amount for item in amount_entries),
        totalCount=sum(item.count for item in count_entries),
    )


def _build_accounting_snapshot() -> AccountingSnapshotResponse:
    month_ledger = _load_month_ledger()
    month_categories = {
        key: _build_category_aggregate(rows, "expense")
        for key, rows in month_ledger.items()
    }
    income_categories = {
        key: _build_category_aggregate(rows, "income")
        for key, rows in month_ledger.items()
    }
    month_keys = sorted(month_ledger.keys())
    latest_month = month_keys[-1] if month_keys else ""
    return AccountingSnapshotResponse(
        monthLedger=month_ledger,
        monthCategories=month_categories,
        incomeCategories=income_categories,
        monthKeys=month_keys,
        latestMonth=latest_month,
    )


def _guess_account(payment_text: str) -> str:
    text = _normalize_text(payment_text)
    if "微信" in text:
        return "微信支付"
    if "支付宝" in text:
        return "支付宝"
    if "云闪付" in text:
        return "云闪付"
    return "美团支付" if payment_text.strip() else "未填写账户"


def _guess_financial_account(payment_text: str) -> str:
    text = str(payment_text or "").strip()
    normalized = _normalize_text(text)
    if not text:
        return ""
    if "微信" in normalized or "支付宝" in normalized or "云闪付" in normalized:
        return ""
    return text


def _is_default_category(row: dict) -> bool:
    category = str(row.get("category", ""))
    return not category or category.startswith("默认一级分类")


def _guess_choice_from_history(merchant: str, note: str, rows: list[dict]) -> dict[str, str]:
    merchant_key = _normalize_text(merchant)
    note_key = _normalize_text(note)
    buckets: dict[tuple[str, str, str], int] = {}
    for row in rows:
        row_merchant_key = row.get("_merchantKey", "")
        same_merchant = merchant_key and row_merchant_key and (
            merchant_key in row_merchant_key or row_merchant_key in merchant_key
        )
        row_note_key = row.get("_noteKey", "")
        same_note = note_key and row_note_key and (note_key in row_note_key or row_note_key in note_key)
        if not same_merchant and not same_note:
            continue
        key = (
            str(row.get("account", "")),
            str(row.get("category", "")),
            str(row.get("subcategory", "")),
        )
        buckets[key] = buckets.get(key, 0) + 1
    if not buckets:
        return {"account": "", "category": "", "subcategory": ""}
    account, category, subcategory = max(buckets.items(), key=lambda item: item[1])[0]
    return {"account": account, "category": category, "subcategory": subcategory}


def _guess_meituan_category_override(merchant: str, note: str, row_type: str) -> dict[str, str]:
    if row_type != "expense":
        return {"category": "", "subcategory": ""}
    text = f"{merchant} {note}"
    food_keywords = [
        "示例餐厅",
        "示例自助",
        "示例小馆",
        "示例烤肉",
        "示例料理",
        "示例快餐",
    ]
    if any(keyword in text for keyword in food_keywords):
        return {"category": "食品酒水", "subcategory": "早午晚餐"}
    if re.search(
        r"(餐|饭|面|粉|粥|锅|烤|烧烤|火锅|小馆|餐厅|食堂|快餐|自助|料理|盖码饭|酸菜鱼|比萨|披萨|汉堡|炸鸡|轻食|米线|麻辣烫|小吃|铜锅|顺峰|赛百味|wagas|沃歌斯)",
        text,
        re.IGNORECASE,
    ):
        return {"category": "食品酒水", "subcategory": "早午晚餐"}
    if "111医药馆" in text:
        return {"category": "医疗保健", "subcategory": "药品费"}
    if "美团骑行" in text:
        return {"category": "行车交通", "subcategory": "共享单车"}
    return {"category": "", "subcategory": ""}


def _describe_existing_row(row: dict) -> str:
    parts = [row.get("merchant", ""), row.get("account", ""), row.get("category", "")]
    subcategory = str(row.get("subcategory", "")).strip()
    if subcategory:
        parts.append(subcategory)
    return " · ".join(part for part in parts if part)


def _build_existing_rows_context(existing_rows: list[dict]) -> dict[str, dict | list]:
    history_rows_by_type: dict[str, list[dict]] = {"income": [], "expense": []}
    rows_by_amount: dict[float, list[dict]] = defaultdict(list)
    enriched_rows: list[dict] = []
    for row in existing_rows:
        row_dt = _parse_datetime_text(row.get("dateTime", ""))
        parsed_time = None
        if row_dt:
            try:
                parsed_time = datetime.strptime(row_dt, "%Y-%m-%d %H:%M:%S")
            except ValueError:
                parsed_time = None
        amount_abs = round(abs(_normalize_amount(row.get("amount", "0"))), 2)
        enriched = {
            **row,
            "_merchantKey": _normalize_text(row.get("merchant", "")),
            "_noteKey": _normalize_text(row.get("note", "")),
            "_textKey": _normalize_text(" ".join([str(row.get("merchant", "")), str(row.get("note", ""))])),
            "_parsedTime": parsed_time,
            "_amountAbs": amount_abs,
        }
        enriched_rows.append(enriched)
        rows_by_amount[amount_abs].append(enriched)
        if row.get("type") in history_rows_by_type and not _is_default_category(row):
            history_rows_by_type[str(row.get("type"))].append(enriched)
    return {
        "rows": enriched_rows,
        "rows_by_amount": rows_by_amount,
        "history_rows_by_type": history_rows_by_type,
    }


def _match_duplicate(import_row: dict, candidate_rows: list[dict]) -> tuple[str, str, str]:
    import_dt = _parse_datetime_text(import_row["datetime"])
    if not import_dt:
        return "new", "", ""
    try:
        imported_time = datetime.strptime(import_dt, "%Y-%m-%d %H:%M:%S")
    except ValueError:
        return "new", "", ""
    imported_text = _normalize_text(" ".join([import_row["merchant"], import_row["note"]]))

    best: tuple[int, dict] | None = None
    for row in candidate_rows:
        row_time = row.get("_parsedTime")
        if row_time is None:
            continue
        minute_gap = abs((row_time - imported_time).total_seconds()) / 60
        if minute_gap > 720:
            continue
        row_text = row.get("_textKey", "")
        text_match = imported_text and row_text and (
            imported_text in row_text or row_text in imported_text or any(token and token in row_text for token in imported_text.split("·"))
        )
        score = 3
        if minute_gap <= 10:
            score += 4
        elif minute_gap <= 60:
            score += 2
        if text_match:
            score += 4
        if import_row["account"] and row.get("account") == import_row["account"]:
            score += 1
        if best is None or score > best[0]:
            best = (score, row)

    if best is None:
        return "new", "", ""
    score, row = best
    if score >= 8:
        return "duplicate", "与现有微信/支付宝/云闪付流水高度重合，疑似重复入账。", _describe_existing_row(row)
    if score >= 5:
        return "suspected_duplicate", "金额和时间接近现有流水，建议先核对后再导入。", _describe_existing_row(row)
    return "new", "", ""


def _map_meituan_rows(rows: list[list[str]]) -> list[dict]:
    aliases = {
        "datetime": ["交易成功时间", "交易时间", "支付时间", "入账时间", "交易创建时间", "下单时间", "时间"],
        "amount": ["实付金额", "支付金额", "金额", "交易金额", "收/支金额", "订单金额"],
        "merchant": ["商户名称", "商家名称", "交易对方", "店铺名称", "商品名称", "订单名称", "订单标题", "商户"],
        "flow": ["收/支"],
        "payment": ["支付方式", "支付渠道", "付款方式", "支付账户", "支付工具", "收/付款方式", "账户信息", "付款账户", "扣款账户", "扣款方式"],
        "note": ["备注"],
        "transactionNo": ["交易单号", "订单号", "订单编号", "流水号"],
    }

    header_index = -1
    header_map: dict[str, int] = {}
    for row_index, row in enumerate(rows[:40]):
        values = [str(cell or "").strip() for cell in row]
        current_map: dict[str, int] = {}
        for key, names in aliases.items():
            idx = _find_meituan_header_index(values, names)
            if idx is not None:
                current_map[key] = idx
        if "datetime" in current_map and "amount" in current_map and "merchant" in current_map:
            header_index = row_index
            header_map = current_map
            break

    if header_index < 0:
        raise HTTPException(status_code=400, detail="未识别到美团账单表头，请确认导出的是美团账单明细。")

    items: list[dict] = []
    for row in rows[header_index + 1 :]:
        values = ["" if cell is None else str(cell).strip() for cell in row]
        merchant = values[header_map["merchant"]].strip() if header_map.get("merchant") is not None and header_map["merchant"] < len(values) else ""
        amount = values[header_map["amount"]].strip() if header_map.get("amount") is not None and header_map["amount"] < len(values) else ""
        date_text = values[header_map["datetime"]].strip() if header_map.get("datetime") is not None and header_map["datetime"] < len(values) else ""
        if not merchant or not amount or not date_text:
            continue
        payment = values[header_map["payment"]].strip() if header_map.get("payment") is not None and header_map["payment"] < len(values) else ""
        flow = values[header_map["flow"]].strip() if header_map.get("flow") is not None and header_map["flow"] < len(values) else ""
        note = values[header_map["note"]].strip() if header_map.get("note") is not None and header_map["note"] < len(values) else ""
        transaction_no = (
            values[header_map["transactionNo"]].strip().strip("\t")
            if header_map.get("transactionNo") is not None and header_map["transactionNo"] < len(values)
            else ""
        )
        if _should_skip_meituan_row(merchant, note):
            continue
        items.append(
            {
                "datetime": _parse_datetime_text(date_text),
                "amount": amount,
                "merchant": _normalize_merchant_name(merchant),
                "flow": flow,
                "payment": payment,
                "note": "" if note == "/" else note,
                "transactionNo": transaction_no,
            }
        )
    return items


def _map_wechat_rows(rows: list[list[str]]) -> list[dict]:
    header_index = -1
    for index, row in enumerate(rows[:40]):
        values = [str(cell or "").strip() for cell in row]
        if values[:11] == [
            "交易时间",
            "交易类型",
            "交易对方",
            "商品",
            "收/支",
            "金额(元)",
            "支付方式",
            "当前状态",
            "交易单号",
            "商户单号",
            "备注",
        ]:
            header_index = index
            break

    if header_index < 0:
        raise HTTPException(status_code=400, detail="未识别到微信账单表头，请确认导出的是微信支付账单明细。")

    items: list[dict] = []
    for row in rows[header_index + 1 :]:
        values = ["" if cell is None else str(cell).strip() for cell in row]
        if len(values) < 11:
            continue
        date_text, trade_type, counterpart, product, flow, amount, payment, status, transaction_no, merchant_no, remark = values[:11]
        if not date_text or not trade_type:
            continue
        if flow not in ("收入", "支出"):
            continue
        merchant = "" if counterpart == "/" else counterpart
        note_parts = []
        if product and product != "/":
            note_parts.append(product)
        if remark and remark != "/":
            note_parts.append(remark)
        if merchant_no and merchant_no != "/":
            note_parts.append(f"商户单号:{merchant_no}")
        note = "；".join(note_parts)
        financial_account = "" if payment in ("", "/") else payment
        items.append(
            {
                "datetime": _parse_datetime_text(date_text),
                "amount": amount,
                "merchant": merchant,
                "flow": flow,
                "payment": "微信支付",
                "financialAccount": financial_account,
                "note": note,
                "transactionNo": "" if transaction_no == "/" else transaction_no,
                "tradeType": trade_type,
            }
        )
    return items


def _extract_excel_rows(file_bytes: bytes) -> list[dict]:
    from openpyxl import load_workbook

    workbook = load_workbook(io.BytesIO(file_bytes), data_only=True)
    sheet = workbook.active
    rows = [
        ["" if cell is None else str(cell).strip() for cell in row]
        for row in sheet.iter_rows(values_only=True)
    ]
    if not rows:
        return []
    return _map_meituan_rows(rows)


def _extract_xls_rows(file_bytes: bytes) -> list[dict]:
    import xlrd

    workbook = xlrd.open_workbook(file_contents=file_bytes)
    sheet = workbook.sheet_by_index(0)
    rows = [sheet.row_values(index) for index in range(sheet.nrows)]
    if not rows:
        return []
    return _map_meituan_rows(rows)


def _extract_csv_rows(file_bytes: bytes) -> list[dict]:
    last_error = None
    for encoding in ("utf-8-sig", "gb18030", "utf-8"):
        try:
            text = file_bytes.decode(encoding)
            rows = list(csv.reader(io.StringIO(text)))
            return _map_meituan_rows(rows)
        except Exception as exc:  # pragma: no cover - best-effort decoding
            last_error = exc
    raise HTTPException(status_code=400, detail=f"CSV 账单解析失败：{last_error}")


def _extract_wechat_excel_rows(file_bytes: bytes) -> list[dict]:
    from openpyxl import load_workbook

    workbook = load_workbook(io.BytesIO(file_bytes), data_only=True)
    sheet = workbook.active
    rows = [
        ["" if cell is None else str(cell).strip() for cell in row]
        for row in sheet.iter_rows(values_only=True)
    ]
    if not rows:
        return []
    return _map_wechat_rows(rows)


def _guess_wechat_category_override(trade_type: str, merchant: str, note: str, row_type: str) -> dict[str, str]:
    trade_text = str(trade_type or "").strip()
    if "亲属卡交易-退款" in trade_text:
        return {"category": "默认一级分类-收入", "subcategory": "亲属卡交易-退款"}
    if "红包" in trade_text:
        return (
            {"category": "其他收入", "subcategory": "微信红包"}
            if row_type == "income"
            else {"category": "人情往来", "subcategory": "微信红包"}
        )
    return _guess_meituan_category_override(merchant, note, row_type)


@router.get("/ledger-overrides", response_model=AccountingLedgerOverridesResponse)
def get_accounting_ledger_overrides() -> AccountingLedgerOverridesResponse:
    return AccountingLedgerOverridesResponse(items=accounting_store.read_ledger_overrides())


@router.get("/snapshot", response_model=AccountingSnapshotResponse)
def get_accounting_snapshot() -> AccountingSnapshotResponse:
    return _build_accounting_snapshot()


@router.put("/ledger-overrides", response_model=AccountingLedgerOverridesResponse)
def update_accounting_ledger_overrides(
    request: AccountingLedgerOverridesUpdateRequest,
) -> AccountingLedgerOverridesResponse:
    items = {key: value.model_dump() for key, value in request.items.items()}
    return AccountingLedgerOverridesResponse(items=accounting_store.replace_ledger_overrides(items))


@router.get("/manual-entries", response_model=AccountingManualEntriesResponse)
def get_accounting_manual_entries() -> AccountingManualEntriesResponse:
    return AccountingManualEntriesResponse(items=accounting_store.read_manual_entries())


@router.post("/manual-entries", response_model=AccountingManualEntriesResponse)
def create_accounting_manual_entry(request: AccountingManualEntry) -> AccountingManualEntriesResponse:
    return AccountingManualEntriesResponse(items=accounting_store.create_manual_entry(request.model_dump()))


@router.delete("/manual-entries/{entry_id}", response_model=AccountingManualEntriesResponse)
def delete_accounting_manual_entry(entry_id: str) -> AccountingManualEntriesResponse:
    return AccountingManualEntriesResponse(items=accounting_store.delete_manual_entry(entry_id))


@router.put("/manual-entries/{entry_id}", response_model=AccountingManualEntriesResponse)
def update_accounting_manual_entry(entry_id: str, request: AccountingManualEntry) -> AccountingManualEntriesResponse:
    return AccountingManualEntriesResponse(
        items=accounting_store.update_manual_entry(entry_id, request.model_dump())
    )


@router.post("/import-meituan/preview", response_model=AccountingImportPreviewResponse)
async def preview_meituan_import(file: UploadFile = File(...)) -> AccountingImportPreviewResponse:
    if not file.filename:
        raise HTTPException(status_code=400, detail="请选择要导入的账单文件。")
    lower_name = file.filename.lower()
    if not lower_name.endswith((".xlsx", ".xlsm", ".xls", ".csv")):
        raise HTTPException(status_code=400, detail="当前仅支持美团 Excel/CSV 账单。")

    file_bytes = await file.read()
    if lower_name.endswith(".csv"):
        imported_rows = _extract_csv_rows(file_bytes)
    elif lower_name.endswith(".xls"):
        imported_rows = _extract_xls_rows(file_bytes)
    else:
        imported_rows = _extract_excel_rows(file_bytes)
    existing_rows = _load_existing_accounting_rows()
    existing_context = _build_existing_rows_context(existing_rows)

    items: list[AccountingImportPreviewItem] = []
    for row in imported_rows:
        amount_value = _normalize_amount(row["amount"])
        amount_abs = round(abs(amount_value), 2)
        row_type = (
            "income"
            if row.get("flow") == "收入"
            else "expense"
            if row.get("flow") == "支出"
            else "income"
            if amount_value > 0 or "退款" in row["merchant"] or "退款" in row["note"]
            else "expense"
        )
        history_choice = _guess_choice_from_history(
            row["merchant"],
            row["note"],
            existing_context["history_rows_by_type"].get(row_type, []),
        )
        if not history_choice["category"]:
            history_choice = _guess_meituan_category_override(row["merchant"], row["note"], row_type)
        account = _guess_account(row["payment"])
        financial_account = _guess_financial_account(row["payment"])
        duplicate_status, duplicate_reason, matched_row = _match_duplicate(
            {
                "datetime": row["datetime"],
                "merchant": row["merchant"],
                "note": row["note"],
                "account": account,
            },
            existing_context["rows_by_amount"].get(amount_abs, []),
        )
        items.append(
            AccountingImportPreviewItem(
                import_id=uuid4().hex,
                type=row_type,
                amount=f"{abs(amount_value):.2f}",
                merchant=row["merchant"],
                account=account,
                financialAccount=financial_account,
                category=history_choice["category"],
                subcategory=history_choice["subcategory"],
                transactionNo=row.get("transactionNo", ""),
                note=row["note"],
                datetime=row["datetime"].replace(" ", "T")[:16],
                source="美团账单",
                duplicate_status=duplicate_status,
                duplicate_reason=duplicate_reason,
                matched_row=matched_row,
            )
        )

    return AccountingImportPreviewResponse(
        items=items,
        total_count=len(items),
        new_count=sum(1 for item in items if item.duplicate_status == "new"),
        duplicate_count=sum(1 for item in items if item.duplicate_status != "new"),
    )


@router.post("/import-wechat/preview", response_model=AccountingImportPreviewResponse)
async def preview_wechat_import(file: UploadFile = File(...)) -> AccountingImportPreviewResponse:
    if not file.filename:
        raise HTTPException(status_code=400, detail="请选择要导入的账单文件。")
    lower_name = file.filename.lower()
    if not lower_name.endswith((".xlsx", ".xlsm")):
        raise HTTPException(status_code=400, detail="当前仅支持微信支付 Excel 账单。")

    file_bytes = await file.read()
    imported_rows = _extract_wechat_excel_rows(file_bytes)
    existing_rows = _load_existing_accounting_rows()
    existing_context = _build_existing_rows_context(existing_rows)

    items: list[AccountingImportPreviewItem] = []
    for row in imported_rows:
        amount_value = _normalize_amount(row["amount"])
        amount_abs = round(abs(amount_value), 2)
        row_type = "income" if row.get("flow") == "收入" else "expense"
        history_choice = _guess_choice_from_history(
            row["merchant"],
            row["note"],
            existing_context["history_rows_by_type"].get(row_type, []),
        )
        if not history_choice["category"]:
            history_choice = _guess_wechat_category_override(
                row.get("tradeType", ""),
                row["merchant"],
                row["note"],
                row_type,
            )
        account = row.get("payment") or "微信支付"
        financial_account = row.get("financialAccount", "")
        duplicate_status, duplicate_reason, matched_row = _match_duplicate(
            {
                "datetime": row["datetime"],
                "merchant": row["merchant"],
                "note": row["note"],
                "account": account,
            },
            existing_context["rows_by_amount"].get(amount_abs, []),
        )
        items.append(
            AccountingImportPreviewItem(
                import_id=uuid4().hex,
                type=row_type,
                amount=f"{abs(amount_value):.2f}",
                merchant=row["merchant"],
                account=account,
                financialAccount=financial_account,
                category=history_choice["category"],
                subcategory=history_choice["subcategory"],
                transactionNo=row.get("transactionNo", ""),
                note=row["note"],
                datetime=row["datetime"].replace(" ", "T")[:16],
                source="微信账单",
                duplicate_status=duplicate_status,
                duplicate_reason=duplicate_reason,
                matched_row=matched_row,
            )
        )

    return AccountingImportPreviewResponse(
        items=items,
        total_count=len(items),
        new_count=sum(1 for item in items if item.duplicate_status == "new"),
        duplicate_count=sum(1 for item in items if item.duplicate_status != "new"),
    )


@router.post("/import-meituan/commit", response_model=AccountingManualEntriesResponse)
def commit_meituan_import(request: AccountingImportCommitRequest) -> AccountingManualEntriesResponse:
    items = accounting_store.read_manual_entries()
    seen_ids = {str(item.get("id", "")).strip() for item in items if str(item.get("id", "")).strip()}
    imported_count = 0
    skipped_count = 0
    for entry in reversed(request.items):
        if entry.duplicate_status != "new":
            continue
        payload = entry.model_dump()
        import_id = str(payload.get("import_id") or uuid4().hex)
        if import_id in seen_ids:
            skipped_count += 1
            continue
        seen_ids.add(import_id)
        items.insert(
            0,
                {
                    "id": import_id,
                    "type": payload.get("type", "expense"),
                    "amount": payload.get("amount", "0"),
                    "merchant": payload.get("merchant", ""),
                    "account": payload.get("account", ""),
                    "financialAccount": payload.get("financialAccount", ""),
                    "category": payload.get("category", "默认一级分类-支出" if payload.get("type") != "income" else "默认一级分类-收入"),
                    "subcategory": payload.get("subcategory", "商户消费" if payload.get("type") != "income" else "二维码收款"),
                    "transactionNo": payload.get("transactionNo", ""),
                    "note": payload.get("note", ""),
                    "datetime": payload.get("datetime", ""),
                    "savedAt": datetime.now().isoformat(),
                    "scope": payload.get("source", "美团账单"),
                },
        )
        imported_count += 1
    items = items[:500]
    return AccountingManualEntriesResponse(
        items=accounting_store.replace_manual_entries(items),
        importedCount=imported_count,
        skippedCount=skipped_count,
    )
