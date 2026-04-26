from __future__ import annotations

from pydantic import BaseModel, Field


class AccountingLedgerOverrideEntry(BaseModel):
    type: str
    merchant: str = ""
    account: str = ""
    category: str = ""
    subcategory: str = ""
    note: str = ""
    dateTime: str
    amount: str
    deleted: bool = False


class AccountingLedgerOverridesResponse(BaseModel):
    items: dict[str, AccountingLedgerOverrideEntry] = Field(default_factory=dict)


class AccountingLedgerOverridesUpdateRequest(BaseModel):
    items: dict[str, AccountingLedgerOverrideEntry] = Field(default_factory=dict)


class AccountingManualEntry(BaseModel):
    id: str = ""
    type: str
    amount: str
    merchant: str = ""
    account: str = ""
    financialAccount: str = ""
    category: str = ""
    subcategory: str = ""
    transactionNo: str = ""
    note: str = ""
    datetime: str
    savedAt: str = ""
    scope: str = ""
    autoBookkeepingEnabled: bool = False
    autoBookkeepingCycle: str = ""
    autoBookkeepingTime: str = ""


class AccountingManualEntriesResponse(BaseModel):
    items: list[AccountingManualEntry] = Field(default_factory=list)
    importedCount: int = 0
    skippedCount: int = 0


class AccountingImportPreviewItem(BaseModel):
    import_id: str
    type: str
    amount: str
    merchant: str = ""
    account: str = ""
    financialAccount: str = ""
    category: str = ""
    subcategory: str = ""
    transactionNo: str = ""
    note: str = ""
    datetime: str
    source: str = ""
    duplicate_status: str = "new"
    duplicate_reason: str = ""
    matched_row: str = ""


class AccountingImportPreviewResponse(BaseModel):
    items: list[AccountingImportPreviewItem] = Field(default_factory=list)
    total_count: int = 0
    new_count: int = 0
    duplicate_count: int = 0


class AccountingImportCommitRequest(BaseModel):
    items: list[AccountingImportPreviewItem] = Field(default_factory=list)


class AccountingSnapshotCategoryItem(BaseModel):
    category: str
    amount: float = 0.0
    count: int = 0


class AccountingSnapshotAggregate(BaseModel):
    amount: list[AccountingSnapshotCategoryItem] = Field(default_factory=list)
    count: list[AccountingSnapshotCategoryItem] = Field(default_factory=list)
    total: float = 0.0
    totalCount: int = 0


class AccountingSnapshotLedgerRow(BaseModel):
    type: str
    dateTime: str
    merchant: str = ""
    account: str = ""
    financialAccount: str = ""
    category: str = ""
    subcategory: str = ""
    transactionNo: str = ""
    note: str = ""
    amount: str
    icon: str = ""
    tone: str = ""
    meta: str = ""
    sourceId: str = ""


class AccountingSnapshotResponse(BaseModel):
    monthLedger: dict[str, list[AccountingSnapshotLedgerRow]] = Field(default_factory=dict)
    monthCategories: dict[str, AccountingSnapshotAggregate] = Field(default_factory=dict)
    incomeCategories: dict[str, AccountingSnapshotAggregate] = Field(default_factory=dict)
    monthKeys: list[str] = Field(default_factory=list)
    latestMonth: str = ""
