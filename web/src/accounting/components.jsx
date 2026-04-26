import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import {
  Apple,
  Baby,
  BadgeDollarSign,
  BookOpen,
  Bus,
  CarFront,
  Cloud,
  Coffee,
  Download,
  Film,
  GlassWater,
  HandCoins,
  HeartPulse,
  House,
  MonitorSmartphone,
  Pill,
  PiggyBank,
  Popcorn,
  ReceiptText,
  Shirt,
  Soup,
  Sparkles,
  SquareParking,
  Stethoscope,
  TrainFront,
  Upload,
  Utensils,
  WalletCards,
} from "lucide-react";

const TREND_X_POSITIONS = [28, 78, 128, 178, 228, 278];

const CATEGORY_ICON_MAP = {
  食品酒水: Utensils,
  早午晚餐: Soup,
  下午茶: Coffee,
  咖啡: Coffee,
  水果零食: Apple,
  巧克力盒子: Apple,
  烟酒茶和饮料: GlassWater,
  食品采购: ReceiptText,
  腐败聚会: Utensils,
  生日庆祝: Sparkles,
  行车交通: CarFront,
  公共交通: TrainFront,
  停车费: SquareParking,
  打车租车: CarFront,
  共享单车: Bus,
  哈罗骑行: Bus,
  美团单车: Bus,
  青桔: Bus,
  租车: CarFront,
  私家车费用: CarFront,
  保养费: CarFront,
  维修保养: CarFront,
  修车费: CarFront,
  洗车费: CarFront,
  加油费: CarFront,
  违章罚款: ReceiptText,
  ETC: CarFront,
  "地铁-云闪付": TrainFront,
  飞机: TrainFront,
  火车: TrainFront,
  医疗保健: HeartPulse,
  挂号费: Stethoscope,
  检查费: Stethoscope,
  药品费: Pill,
  治疗费: HeartPulse,
  保健费: HeartPulse,
  美容费: HeartPulse,
  口腔护理: HeartPulse,
  OK镜: HeartPulse,
  居家物业: House,
  日常用品: House,
  水电煤气: House,
  物业管理: House,
  取暖费: House,
  房租: House,
  房租押金: House,
  示例小区: House,
  示例装修: House,
  示例房贷A: House,
  示例房贷B: House,
  "按揭还款-示例房产A": House,
  "按揭还款-示例房产B": House,
  子女教育: Baby,
  文具: BookOpen,
  书籍购买: BookOpen,
  学校餐费: Baby,
  高思: BookOpen,
  金帆长笛: BookOpen,
  多纳音乐: BookOpen,
  未来精英: BookOpen,
  羽毛球训练: BookOpen,
  vipkid: BookOpen,
  Wonders: BookOpen,
  学习进修: MonitorSmartphone,
  数码装备: MonitorSmartphone,
  培训进修: MonitorSmartphone,
  开言英语: MonitorSmartphone,
  软件订阅: MonitorSmartphone,
  书报杂志: BookOpen,
  "App Store": MonitorSmartphone,
  Color: MonitorSmartphone,
  Dantu: MonitorSmartphone,
  HKICPA: MonitorSmartphone,
  Unlock: MonitorSmartphone,
  衣服饰品: Shirt,
  衣服裤子: Shirt,
  鞋帽包包: Shirt,
  化妆饰品: Shirt,
  衣物保养: Shirt,
  休闲娱乐: Film,
  看电影: Popcorn,
  旅游度假: Sparkles,
  体育: Sparkles,
  体育赛事: Sparkles,
  运动健身: Sparkles,
  公园: Sparkles,
  露营活动: Sparkles,
  环球影城: Sparkles,
  话剧音乐剧: Film,
  打麻将: Sparkles,
  麻将收入: Sparkles,
  玩具: Sparkles,
  游戏充值: Sparkles,
  调理: HeartPulse,
  休闲玩乐: Sparkles,
  参观博物馆: Film,
  亲友住宿: House,
  酒店: House,
  宠物宝贝: HeartPulse,
  金融保险: PiggyBank,
  保险费: PiggyBank,
  豆豆保险: PiggyBank,
  我保险: PiggyBank,
  投资亏损: PiggyBank,
  银行手续: PiggyBank,
  人情往来: HandCoins,
  微信红包: HandCoins,
  结婚随礼: HandCoins,
  礼金收入: HandCoins,
  孝敬家长: HandCoins,
  亲属生活费: HandCoins,
  慈善捐助: HandCoins,
  压岁钱: HandCoins,
  交流通讯: MonitorSmartphone,
  手机费: MonitorSmartphone,
  手机充电: MonitorSmartphone,
  上网费: MonitorSmartphone,
  职业收入: WalletCards,
  其他收入: BadgeDollarSign,
  红包收入: HandCoins,
  房租收入: House,
  经营所得: BadgeDollarSign,
  工资收入: WalletCards,
  奖金收入: WalletCards,
  兼职收入: WalletCards,
  公积金收入: BadgeDollarSign,
  利息收入: PiggyBank,
  中奖收入: BadgeDollarSign,
  医保收入: BadgeDollarSign,
  报销收入: BadgeDollarSign,
  社保返还: BadgeDollarSign,
  "微信红包-收入": HandCoins,
  "转账红包-收入": HandCoins,
  其他: ReceiptText,
  "其他-收入": BadgeDollarSign,
  商户消费: ReceiptText,
  扫二维码付款: ReceiptText,
  二维码收款: BadgeDollarSign,
  亲属卡交易: ReceiptText,
  消费税收: ReceiptText,
  邮寄费: ReceiptText,
  "默认一级分类-支出": ReceiptText,
  "默认一级分类-收入": BadgeDollarSign,
  "转账-支出": ReceiptText,
  "转账-收入": BadgeDollarSign,
  "转账-退款": BadgeDollarSign,
  "微信红包-退款": BadgeDollarSign,
  "亲属卡交易-退款": BadgeDollarSign,
  "航班管家-退款": BadgeDollarSign,
  "站点披萨-退款": BadgeDollarSign,
  "平视科技-退款": BadgeDollarSign,
  "首都医科大学附属北京安贞医院-退款": BadgeDollarSign,
  "首都医科大学宣武医院-退款": BadgeDollarSign,
  "中日友好医院-退款": BadgeDollarSign,
  "北京中学-退款": BadgeDollarSign,
  去哪儿返现: BadgeDollarSign,
  财付通理财: PiggyBank,
  支付宝理财: PiggyBank,
  资产出售: BadgeDollarSign,
  意外来钱: BadgeDollarSign,
  丧葬祭祀: Sparkles,
  祭祀: Sparkles,
  丧礼费: Sparkles,
  墓地购置: Sparkles,
  骨灰盒: Sparkles,
  遗像: Sparkles,
  遗体护理: Sparkles,
};

function getCategoryIconComponent(item) {
  return (
    CATEGORY_ICON_MAP[item.subcategory] ||
    CATEGORY_ICON_MAP[item.category] ||
    (item.category.includes("收入") ? BadgeDollarSign : ReceiptText)
  );
}

function getCategoryTone(item) {
  const key = item.subcategory || item.category || "";

  if (["早午晚餐", "下午茶", "水果零食", "烟酒茶和饮料", "食品采购", "咖啡", "腐败聚会"].includes(key)) {
    return "food";
  }
  if (
    [
      "行车交通",
      "公共交通",
      "停车费",
      "打车租车",
      "共享单车",
      "哈罗骑行",
      "美团单车",
      "青桔",
      "租车",
      "私家车费用",
      "保养费",
      "维修保养",
      "修车费",
      "洗车费",
      "加油费",
      "ETC",
      "地铁-云闪付",
      "飞机",
      "火车",
    ].includes(key)
  ) {
    return "traffic";
  }
  if (["医疗保健", "挂号费", "检查费", "药品费", "治疗费", "保健费", "美容费", "口腔护理", "OK镜"].includes(key)) {
    return "health";
  }
  if (["居家物业", "日常用品", "水电煤气", "物业管理", "取暖费", "房租", "房租押金", "示例小区", "示例装修", "示例房贷A", "示例房贷B", "按揭还款-示例房产A", "按揭还款-示例房产B"].includes(key)) {
    return "home";
  }
  if (["子女教育", "文具", "书籍购买", "学校餐费", "高思", "金帆长笛", "多纳音乐", "未来精英", "羽毛球训练", "vipkid", "Wonders"].includes(key)) {
    return "education";
  }
  if (["学习进修", "数码装备", "培训进修", "开言英语", "软件订阅", "书报杂志", "App Store", "Color", "Dantu", "HKICPA", "Unlock", "交流通讯", "手机费", "手机充电", "上网费"].includes(key)) {
    return "tech";
  }
  if (["衣服饰品", "衣服裤子", "鞋帽包包", "化妆饰品", "衣物保养"].includes(key)) {
    return "style";
  }
  if (["休闲娱乐", "看电影", "旅游度假", "体育", "体育赛事", "运动健身", "公园", "露营活动", "环球影城", "话剧音乐剧", "打麻将", "麻将收入", "玩具", "游戏充值", "调理", "休闲玩乐", "参观博物馆", "亲友住宿", "酒店", "宠物宝贝"].includes(key)) {
    return "fun";
  }
  if (["金融保险", "保险费", "豆豆保险", "我保险", "投资亏损", "银行手续", "财付通理财", "支付宝理财"].includes(key)) {
    return "finance";
  }
  if (["人情往来", "微信红包", "结婚随礼", "礼金收入", "孝敬家长", "亲属生活费", "慈善捐助", "压岁钱", "红包收入", "微信红包-收入", "转账红包-收入"].includes(key)) {
    return "social";
  }
  if (item.category.includes("收入") || ["工资收入", "奖金收入", "兼职收入", "公积金收入", "利息收入", "中奖收入", "医保收入", "报销收入", "社保返还", "其他-收入", "经营所得", "房租收入", "资产出售", "意外来钱", "二维码收款"].includes(key)) {
    return "income";
  }

  return "neutral";
}

function CategoryPickerSheet({ options, selectedPath, flowLabel, onSelect, onClose, onCreate, onDelete }) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [isManageMode, setIsManageMode] = useState(false);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftCategory, setDraftCategory] = useState(options.groupedCategoryOptions[0]?.group || "");
  const [draftNewCategory, setDraftNewCategory] = useState("");
  const [draftSubcategory, setDraftSubcategory] = useState("");
  const draftCategoryMode = draftCategory === "__new__" ? "new" : "existing";
  const normalizedSearch = searchText.trim();
  const visibleGroups = options.groupedCategoryOptions
    .map((group) => ({
      ...group,
      options: (group.options || []).filter((item) => {
        if (!normalizedSearch) return true;
        const haystack = `${item.category} ${item.subcategory || ""} ${item.path}`.toLowerCase();
        return haystack.includes(normalizedSearch.toLowerCase());
      }),
    }))
    .filter((group) => group.options.length > 0);
  const visibleRecent = (options.recentCategoryOptions || []).filter((item) => {
    if (!normalizedSearch) return true;
    const haystack = `${item.category} ${item.subcategory || ""} ${item.path}`.toLowerCase();
    return haystack.includes(normalizedSearch.toLowerCase());
  });

  const content = (
    <div className="capture-sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="capture-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="选择分类"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="capture-sheet-sticky-head">
          <div className="capture-sheet-handle"></div>
          <div className="capture-sheet-toolbar">
            <button className={`sheet-tool-button${isComposerOpen ? " is-active" : ""}`} type="button" aria-label="新增分类" onClick={() => setIsComposerOpen((current) => !current)}>
              ＋
            </button>
            <button className={`sheet-tool-button${isManageMode ? " is-active" : ""}`} type="button" aria-label="编辑分类" onClick={() => setIsManageMode((current) => !current)}>
              ✎
            </button>
            <button className={`sheet-tool-button${isSearchOpen ? " is-active" : ""}`} type="button" aria-label="搜索分类" onClick={() => setIsSearchOpen((current) => !current)}>
              ⌕
            </button>
            <button className="sheet-collapse-button" type="button" onClick={onClose} aria-label="收起分类面板">
              ˅
            </button>
          </div>
          <div className="sheet-flow-label">{flowLabel}分类</div>
        </div>
        {isSearchOpen ? (
          <div className="sheet-search-row">
            <input
              className="sheet-search-input"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="搜索分类"
            />
          </div>
        ) : null}
        {isComposerOpen ? (
          <div className="sheet-composer">
            <select value={draftCategory} onChange={(event) => setDraftCategory(event.target.value)}>
              <option value="__new__">新增一级分类</option>
              {[...new Set(options.groupedCategoryOptions.map((group) => group.group))].map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
            {draftCategoryMode === "new" ? (
              <input
                value={draftNewCategory}
                onChange={(event) => setDraftNewCategory(event.target.value)}
                placeholder="输入一级分类名称"
              />
            ) : null}
            <input value={draftSubcategory} onChange={(event) => setDraftSubcategory(event.target.value)} placeholder="输入子分类名称" />
            <button
              className="action-button"
              type="button"
              onClick={() => {
                const category = (draftCategoryMode === "new" ? draftNewCategory : draftCategory).trim();
                const subcategory = draftSubcategory.trim();
                if (!category || !subcategory) return;
                onCreate({
                  category,
                  subcategory,
                  path: `${category} / ${subcategory}`,
                  isCustom: true,
                });
                setDraftCategory(category);
                setDraftNewCategory("");
                setDraftSubcategory("");
                setIsComposerOpen(false);
              }}
            >
              保存分类
            </button>
          </div>
        ) : null}

        {!!visibleRecent.length && (
          <section className="sheet-block">
            <h3>最近使用</h3>
            <div className="sheet-option-grid">
              {visibleRecent.map((item) => (
                <CategoryOptionButton
                  key={`recent-${item.path}`}
                  item={item}
                  selectedPath={selectedPath}
                  onSelect={onSelect}
                  isManageMode={isManageMode}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </section>
        )}

        {visibleGroups.map((group) => (
          <section key={group.group} className="sheet-block">
            <h3>{group.group}</h3>
            <div className="sheet-option-grid">
              {group.options.map((item) => (
                <CategoryOptionButton
                  key={item.path}
                  item={item}
                  selectedPath={selectedPath}
                  onSelect={onSelect}
                  isManageMode={isManageMode}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

function CategoryOptionButton({ item, selectedPath, onSelect, isManageMode, onDelete }) {
  const Icon = getCategoryIconComponent(item);
  const tone = getCategoryTone(item);

  return (
    <div className="sheet-option-wrap">
      <button
        className={`sheet-option${selectedPath === item.path ? " is-active" : ""}`}
        type="button"
        onClick={() => onSelect(item)}
      >
        <span className={`sheet-option-icon tone-${tone}`}>
          <Icon size={22} strokeWidth={1.9} />
        </span>
        <span>{item.subcategory || item.category}</span>
      </button>
      {isManageMode && item.isCustom ? (
        <button className="sheet-option-delete" type="button" onClick={() => onDelete(item.path)}>
          删
        </button>
      ) : null}
    </div>
  );
}

function OptionListSheet({ title, options, selectedValue, onSelect, onClose }) {
  const content = (
    <div className="capture-sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="capture-sheet compact-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="capture-sheet-handle"></div>
        <div className="simple-sheet-head">
          <h3>{title}</h3>
          <button className="sheet-close-button" type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <div className="simple-option-list">
          {options.map((item) => (
            <button
              key={item}
              className={`simple-option-row${selectedValue === item ? " is-active" : ""}`}
              type="button"
              onClick={() => onSelect(item)}
            >
              <span>{item}</span>
              <b>{selectedValue === item ? "✓" : ""}</b>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

function getMerchantMatches(options, keyword) {
  const text = keyword.trim().toLowerCase();
  if (!text) return [];
  return options.filter((item) => item.toLowerCase().includes(text)).slice(0, 5);
}

function normalizeMerchantPickerLabel(value) {
  if (String(value || "").trim() === "豆腐家dubujib") return "豆腐家";
  return String(value || "").trim();
}

const MERCHANT_INDEX_LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), "#"];
const MERCHANT_INITIAL_BOUNDARIES = [
  ["A", "阿"],
  ["B", "芭"],
  ["C", "擦"],
  ["D", "搭"],
  ["E", "蛾"],
  ["F", "发"],
  ["G", "噶"],
  ["H", "哈"],
  ["J", "击"],
  ["K", "喀"],
  ["L", "垃"],
  ["M", "妈"],
  ["N", "拿"],
  ["O", "哦"],
  ["P", "啪"],
  ["Q", "期"],
  ["R", "然"],
  ["S", "撒"],
  ["T", "塌"],
  ["W", "挖"],
  ["X", "昔"],
  ["Y", "压"],
  ["Z", "匝"],
];
const MERCHANT_PINYIN_COLLATOR = new Intl.Collator("zh-Hans-CN-u-co-pinyin", {
  sensitivity: "base",
  numeric: true,
});

function sortMerchantsByPinyin(options) {
  return [...new Set((options || []).map(normalizeMerchantPickerLabel).filter(Boolean))].sort((left, right) =>
    MERCHANT_PINYIN_COLLATOR.compare(left, right),
  );
}

function getMerchantInitial(value) {
  const text = String(value || "").trim();
  if (!text) return "#";
  const first = text[0].toUpperCase();
  if (/[A-Z]/.test(first)) return first;
  if (/\d/.test(first)) return "#";
  for (let index = 0; index < MERCHANT_INITIAL_BOUNDARIES.length; index += 1) {
    const [currentLetter, currentBoundary] = MERCHANT_INITIAL_BOUNDARIES[index];
    const nextBoundary = MERCHANT_INITIAL_BOUNDARIES[index + 1]?.[1];
    if (MERCHANT_PINYIN_COLLATOR.compare(text, currentBoundary) >= 0 && (!nextBoundary || MERCHANT_PINYIN_COLLATOR.compare(text, nextBoundary) < 0)) {
      return currentLetter;
    }
  }
  return "#";
}

function MerchantPickerSheet({ title, options, keyword, selectedValue, onSelect, onClose }) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState(keyword || "");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [newMerchant, setNewMerchant] = useState("");
  const sectionRefs = useRef({});
  const normalizedSearch = normalizeMerchantPickerLabel(searchText).toLowerCase();
  const sortedOptions = sortMerchantsByPinyin(options);
  const visibleOptions = normalizedSearch
    ? sortedOptions.filter((item) => normalizeMerchantPickerLabel(item).toLowerCase().includes(normalizedSearch))
    : sortedOptions;
  const normalizedSelectedValue = normalizeMerchantPickerLabel(selectedValue);
  const groupedOptions = MERCHANT_INDEX_LETTERS.map((letter) => ({
    letter,
    items: visibleOptions.filter((item) => getMerchantInitial(item) === letter),
  })).filter((group) => group.items.length);
  const content = (
    <div className="capture-sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="capture-sheet compact-sheet merchant-picker-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="capture-sheet-sticky-head">
          <div className="capture-sheet-handle"></div>
          <div className="capture-sheet-toolbar">
            <button className={`sheet-tool-button${isComposerOpen ? " is-active" : ""}`} type="button" aria-label="新增商家" onClick={() => setIsComposerOpen((current) => !current)}>
              ＋
            </button>
            <button className={`sheet-tool-button${isSearchOpen ? " is-active" : ""}`} type="button" aria-label="搜索商家" onClick={() => setIsSearchOpen((current) => !current)}>
              ⌕
            </button>
            <div className="sheet-toolbar-spacer"></div>
            <button className="sheet-collapse-button" type="button" onClick={onClose} aria-label="收起商家面板">
              ˅
            </button>
          </div>
          <div className="sheet-flow-label">{title}</div>
        </div>
        {isSearchOpen ? (
          <div className="sheet-search-row">
            <input
              className="sheet-search-input"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="搜索商家"
            />
          </div>
        ) : null}
        {isComposerOpen ? (
          <div className="sheet-composer">
            <input value={newMerchant} onChange={(event) => setNewMerchant(event.target.value)} placeholder="输入商家名称" />
            <button
              className="action-button"
              type="button"
              onClick={() => {
                const merchant = newMerchant.trim();
                if (!merchant) return;
                onSelect(merchant);
              }}
            >
              使用该商家
            </button>
          </div>
        ) : null}
        <div className="merchant-sheet-layout">
          <div className="merchant-sheet-sections">
            {groupedOptions.length ? (
              groupedOptions.map((group) => (
                <section
                  key={group.letter}
                  className="merchant-sheet-section"
                  ref={(element) => {
                    if (element) sectionRefs.current[group.letter] = element;
                  }}
                >
                  <p className="merchant-sheet-title">{group.letter}</p>
                  <div className="simple-option-list merchant-option-list">
                    {group.items.map((item) => (
                      <button
                        key={item}
                        className={`simple-option-row${normalizedSelectedValue === item ? " is-active" : ""}`}
                        type="button"
                        onClick={() => onSelect(item)}
                      >
                        <span>{item}</span>
                        <b>{normalizedSelectedValue === item ? "✓" : ""}</b>
                      </button>
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <div className="merchant-sheet-empty">没有匹配的商家</div>
            )}
          </div>
          <div className="merchant-index-rail" aria-label="商家字母索引">
            {MERCHANT_INDEX_LETTERS.map((letter) => {
              const hasItems = groupedOptions.some((group) => group.letter === letter);
              return (
                <button
                  key={letter}
                  className={`merchant-index-letter${hasItems ? "" : " is-empty"}`}
                  type="button"
                  disabled={!hasItems}
                  onClick={() => sectionRefs.current[letter]?.scrollIntoView({ block: "start", behavior: "smooth" })}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

export function LedgerEditSheet({
  draft,
  options,
  onChange,
  onClose,
  onSave,
  onDelete,
  isCategoryPickerOpen,
  onCategoryPickerOpen,
  onCategoryPickerClose,
  onCategorySelect,
  onCategoryCreate,
  onCategoryDelete,
  title = "修改流水",
  saveLabel = "保存",
}) {
  const [isMerchantPickerOpen, setIsMerchantPickerOpen] = useState(false);
  const categoryOptions = options.categoriesByType[draft.type] || {
    recentCategoryOptions: [],
    groupedCategoryOptions: [],
  };
  const merchantOptions = options.merchants || [];
  const noteParts = String(draft.note || "").split("\n");
  const firstNote = noteParts[0] || "";
  const secondNote = noteParts.slice(1).join("\n");
  const [isSecondNoteVisible, setIsSecondNoteVisible] = useState(() => Boolean(secondNote));

  useEffect(() => {
    setIsSecondNoteVisible(String(draft.note || "").includes("\n"));
  }, [draft.id]);

  useEffect(() => {
    if (String(draft.note || "").includes("\n")) {
      setIsSecondNoteVisible(true);
    }
  }, [draft.note]);

  const changeNotes = (nextFirstNote, nextSecondNote) => {
    onChange("note", nextSecondNote ? `${nextFirstNote}\n${nextSecondNote}` : nextFirstNote);
  };

  return (
    <div className="ledger-edit-backdrop" role="presentation" onClick={onClose}>
      <div
        className="ledger-edit-modal ledger-record-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="simple-sheet-head">
          <h3>{title}</h3>
          <button className="sheet-close-button" type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <div className="ledger-record-edit">
          <div className="capture-type-switch" aria-label="收支方向">
            <button
              className={`switch-chip${draft.type === "expense" ? " is-active" : ""}`}
              type="button"
              onClick={() => onChange("type", "expense")}
            >
              支出
            </button>
            <button
              className={`switch-chip${draft.type === "income" ? " is-active" : ""}`}
              type="button"
              onClick={() => onChange("type", "income")}
            >
              收入
            </button>
          </div>
          <div className="ledger-record-edit-amount">
            <div className="ledger-record-edit-amount-label">金额</div>
            <div className="ledger-record-edit-amount-wrap">
              <span className="ledger-record-edit-amount-prefix">￥</span>
              <input
                className="ledger-record-edit-amount-input"
                inputMode="text"
                value={draft.amount}
                onChange={(event) => onChange("amount", formatCaptureAmount(event.target.value))}
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="ledger-record-edit-list">
            <label className="ledger-record-edit-row">
              <span className="ledger-record-edit-label">商家</span>
              <button className="ledger-record-edit-picker" type="button" onClick={() => setIsMerchantPickerOpen(true)}>
                <span>{draft.merchant || "选择商家"}</span>
                <b>›</b>
              </button>
            </label>
            <label className="ledger-record-edit-row">
              <span className="ledger-record-edit-label">账户</span>
              <select className="ledger-record-edit-select" value={draft.account} onChange={(event) => onChange("account", event.target.value)}>
                {options.accounts.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            {draft.financialAccount ? (
              <label className="ledger-record-edit-row">
                <span className="ledger-record-edit-label">金融账户</span>
                <input className="ledger-record-edit-input" value={draft.financialAccount} readOnly />
              </label>
            ) : null}
            <label className="ledger-record-edit-row">
              <span className="ledger-record-edit-label">分类</span>
              <button className="ledger-record-edit-picker" type="button" onClick={onCategoryPickerOpen}>
                <span>{draft.categoryPath || "选择分类"}</span>
                <b>›</b>
              </button>
            </label>
            <label className="ledger-record-edit-row">
              <span className="ledger-record-edit-label">交易单号</span>
              <input
                className="ledger-record-edit-input"
                value={draft.transactionNo || ""}
                onChange={(event) => onChange("transactionNo", event.target.value)}
                placeholder="可留空"
              />
            </label>
            <label className="ledger-record-edit-row ledger-record-edit-row-stack">
              <span className="ledger-record-edit-label">备注</span>
              <div className="ledger-record-edit-note-control">
                <textarea
                  className="ledger-record-edit-input ledger-record-edit-textarea"
                  value={firstNote}
                  onChange={(event) => changeNotes(event.target.value, secondNote)}
                  placeholder="可留空"
                  rows={2}
                />
                {!isSecondNoteVisible ? (
                  <button
                    className="ledger-record-edit-add-note"
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      setIsSecondNoteVisible(true);
                    }}
                    aria-label="新增备注2"
                  >
                    +
                  </button>
                ) : null}
              </div>
            </label>
            {isSecondNoteVisible ? (
              <label className="ledger-record-edit-row ledger-record-edit-row-stack">
                <span className="ledger-record-edit-label">备注2</span>
                <div className="ledger-record-edit-note-control">
                  <textarea
                    className="ledger-record-edit-input ledger-record-edit-textarea"
                    value={secondNote}
                    onChange={(event) => changeNotes(firstNote, event.target.value)}
                    placeholder="可留空"
                    rows={2}
                  />
                  <button
                    className="ledger-record-edit-add-note"
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      setIsSecondNoteVisible(true);
                    }}
                    aria-label="新增备注2"
                  >
                    +
                  </button>
                </div>
              </label>
            ) : null}
            <label className="ledger-record-edit-row">
              <span className="ledger-record-edit-label">时间</span>
              <input
                className="ledger-record-edit-input"
                type="datetime-local"
                value={draft.datetime}
                onChange={(event) => onChange("datetime", event.target.value)}
              />
            </label>
          </div>
        </div>
        <div className="capture-actions stacked-actions ledger-record-edit-actions">
          <button className="action-button" type="button" onClick={onSave}>
            {saveLabel}
          </button>
          {onDelete ? (
            <button className="action-button danger-button" type="button" onClick={onDelete}>
              删除
            </button>
          ) : null}
          <button className="action-button secondary-button" type="button" onClick={onClose}>
            取消
          </button>
        </div>
          {isCategoryPickerOpen ? (
            <CategoryPickerSheet
            options={categoryOptions}
            selectedPath={draft.categoryPath}
            flowLabel={draft.type === "income" ? "收入" : "支出"}
            onSelect={onCategorySelect}
            onCreate={(item) => onCategoryCreate(draft.type, item)}
            onDelete={(path) => onCategoryDelete(draft.type, path)}
            onClose={onCategoryPickerClose}
            />
          ) : null}
          {isMerchantPickerOpen ? (
            <MerchantPickerSheet
              title="选择已有商家"
              options={merchantOptions}
              keyword=""
              selectedValue={draft.merchant}
              onSelect={(value) => {
                onChange("merchant", value);
                setIsMerchantPickerOpen(false);
              }}
              onClose={() => setIsMerchantPickerOpen(false)}
            />
          ) : null}
        </div>
      </div>
    );
  }

export function LedgerBatchEditSheet({
  draft,
  options,
  selectedCount,
  onChange,
  onClose,
  onSave,
  isCategoryPickerOpen,
  onCategoryPickerOpen,
  onCategoryPickerClose,
  onCategorySelect,
  onCategoryCreate,
  onCategoryDelete,
}) {
  const [isMerchantPickerOpen, setIsMerchantPickerOpen] = useState(false);
  const categoryOptions = options.categoriesByType[draft.type] || {
    recentCategoryOptions: [],
    groupedCategoryOptions: [],
  };
  const merchantOptions = options.merchants || [];
  const merchantMatches = getMerchantMatches(merchantOptions, draft.merchant);

  return (
    <div className="ledger-edit-backdrop" role="presentation" onClick={onClose}>
      <div
        className="ledger-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-label="批量修改流水"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="simple-sheet-head">
          <h3>批量修改流水</h3>
          <button className="sheet-close-button" type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <div className="ledger-edit-form">
          <div className="page-note">已选 {selectedCount} 笔，只会修改你填写的字段。</div>
          <label className="ledger-edit-field">
            <span>商家</span>
            <input
              value={draft.merchant}
              onChange={(event) => onChange("merchant", event.target.value)}
              placeholder="留空则不修改商家"
            />
            {merchantMatches.length ? (
              <div className="ledger-merchant-suggestions">
                {merchantMatches.map((item) => (
                  <button
                    key={item}
                    className="ledger-merchant-suggestion"
                    type="button"
                    onClick={() => onChange("merchant", item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            ) : null}
            <button className="ledger-merchant-picker-trigger" type="button" onClick={() => setIsMerchantPickerOpen(true)}>
              选择已有商家
            </button>
          </label>
          <label className="ledger-edit-field">
            <span>备注</span>
            <input
              value={draft.note}
              onChange={(event) => onChange("note", event.target.value)}
              placeholder="留空则不修改备注"
            />
          </label>
          <label className="ledger-edit-field">
            <span>分类</span>
            <button className="ledger-edit-picker" type="button" onClick={onCategoryPickerOpen}>
              <span>{draft.categoryPath || "留空则不修改分类"}</span>
              <b>›</b>
            </button>
          </label>
        </div>
        <div className="capture-actions stacked-actions ledger-batch-actions">
          <button className="action-button" type="button" onClick={onSave}>
            确认批量修改
          </button>
          <button className="action-button secondary-button" type="button" onClick={onClose}>
            取消
          </button>
        </div>
          {isCategoryPickerOpen ? (
            <CategoryPickerSheet
            options={categoryOptions}
            selectedPath={draft.categoryPath}
            flowLabel={draft.type === "income" ? "收入" : "支出"}
            onSelect={onCategorySelect}
            onCreate={(item) => onCategoryCreate(draft.type, item)}
            onDelete={(path) => onCategoryDelete(draft.type, path)}
            onClose={onCategoryPickerClose}
            />
          ) : null}
          {isMerchantPickerOpen ? (
            <MerchantPickerSheet
              title="选择已有商家"
              options={merchantOptions}
              keyword={draft.merchant}
              selectedValue={draft.merchant}
              onSelect={(value) => {
                onChange("merchant", value);
                setIsMerchantPickerOpen(false);
              }}
              onClose={() => setIsMerchantPickerOpen(false)}
            />
          ) : null}
        </div>
      </div>
    );
  }

function CorrectionCard({ items, onApply, onDismiss, onManualEdit }) {
  const [isExiting, setIsExiting] = useState(false);
  const item = items[0];
  const count = items.length;
  const timeList = items.map((entry) => entry.dateTime?.slice(5, 16)).filter(Boolean);

  useEffect(() => {
    if (!isExiting) return undefined;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [isExiting, onDismiss]);

  return (
    <article className={`correction-card${isExiting ? " is-exiting" : ""}`}>
      <div className="correction-head">
        <div className="correction-head-main">
          <strong>{item.title}</strong>
          {count > 1 ? <span className="correction-batch-count">{count}笔</span> : null}
        </div>
        <span>{formatDisplayAmount(item.amount)}</span>
      </div>
      <p className="correction-meta">
        {[item.merchant, count > 1 ? `${timeList[0]} 等` : item.dateTime?.slice(0, 16)].filter(Boolean).join(" · ")}
      </p>
      {count > 1 ? <p className="correction-times">{timeList.join(" / ")}</p> : null}
      <p className="correction-row">
        当前：{item.current.type === "income" ? "收入" : "支出"} · {item.current.category}
        {item.current.subcategory ? ` / ${item.current.subcategory}` : ""}
        {item.current.account ? ` · ${item.current.account}` : ""}
      </p>
      <p className="correction-row suggestion">
        建议：{item.suggested.type === "income" ? "收入" : "支出"} · {item.suggested.category}
        {item.suggested.subcategory ? ` / ${item.suggested.subcategory}` : ""}
        {item.suggested.account ? ` · ${item.suggested.account}` : ""}
      </p>
      <div className="page-note correction-note">{item.reason}</div>
      <div className="capture-actions stacked-actions">
        <button
          className="action-button"
          type="button"
          onClick={async () => {
            const applied = await onApply();
            if (applied) {
              setIsExiting(true);
            }
          }}
        >
          {count > 1 ? `确认更正这${count}笔` : "确认更正"}
        </button>
        <button className="action-button secondary-button" type="button" onClick={onManualEdit}>
          {count > 1 ? "手动修改首笔" : "手动修改"}
        </button>
        <button className="action-button secondary-button" type="button" onClick={() => setIsExiting(true)}>
          {count > 1 ? `这${count}笔无误` : "信息无误"}
        </button>
      </div>
    </article>
  );
}

function buildCorrectionFilterOptions(items) {
  const merchants = new Map();
  const accounts = new Map();
  const categories = new Map();

  items.forEach((item) => {
    const merchant = item.merchant || "未填写商家";
    merchants.set(merchant, (merchants.get(merchant) || 0) + 1);

    const account = item.current.account || "未填写账户";
    accounts.set(account, (accounts.get(account) || 0) + 1);

    const categoryKey = item.current.category || "未分类";
    const categoryEntry = categories.get(categoryKey) || { label: categoryKey, count: 0, children: new Map() };
    categoryEntry.count += 1;
    const subcategory = item.current.subcategory?.trim() || "未细分";
    categoryEntry.children.set(subcategory, (categoryEntry.children.get(subcategory) || 0) + 1);
    categories.set(categoryKey, categoryEntry);
  });

  return {
    merchant: [...merchants.entries()]
      .map(([label, count]) => ({ key: label, label, count }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
    account: [...accounts.entries()]
      .map(([label, count]) => ({ key: label, label, count }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
    category: [...categories.values()]
      .map((entry) => ({
        key: entry.label,
        label: entry.label,
        count: entry.count,
        children: [...entry.children.entries()]
          .map(([label, count]) => ({ key: label, label, count }))
          .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
      }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
  };
}

function filterCorrectionItems(items, filters, excluded = []) {
  return items.filter((item) => {
    if (!excluded.includes("merchant") && filters.merchant && (item.merchant || "未填写商家") !== filters.merchant) {
      return false;
    }
    if (!excluded.includes("account") && filters.account && (item.current.account || "未填写账户") !== filters.account) {
      return false;
    }
    if (
      !excluded.includes("category") &&
      filters.category?.length &&
      !filters.category.includes(item.current.category || "未分类")
    ) {
      return false;
    }
    if (
      !excluded.includes("subcategory") &&
      filters.category?.length
    ) {
      const categoryKey = item.current.category || "未分类";
      const selectedSubcategories = filters.subcategory?.[categoryKey] || [];
      if (selectedSubcategories.length && !selectedSubcategories.includes(item.current.subcategory?.trim() || "未细分")) {
        return false;
      }
    }
    return true;
  });
}

function buildLedgerFilterOptions(rows) {
  const merchants = new Map();
  const accounts = new Map();
  const categories = new Map();

  rows.forEach((row) => {
    const merchant = row.merchant || "未填写商家";
    merchants.set(merchant, (merchants.get(merchant) || 0) + 1);

    const account = row.account || "未填写账户";
    accounts.set(account, (accounts.get(account) || 0) + 1);

    const categoryKey = row.category || "未分类";
    const categoryEntry = categories.get(categoryKey) || { label: categoryKey, count: 0, children: new Map() };
    categoryEntry.count += 1;
    const subcategory = row.subcategory?.trim() || "未细分";
    categoryEntry.children.set(subcategory, (categoryEntry.children.get(subcategory) || 0) + 1);
    categories.set(categoryKey, categoryEntry);
  });

  return {
    merchant: [...merchants.entries()]
      .map(([label, count]) => ({ key: label, label, count }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
    account: [...accounts.entries()]
      .map(([label, count]) => ({ key: label, label, count }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
    category: [...categories.values()]
      .map((entry) => ({
        key: entry.label,
        label: entry.label,
        count: entry.count,
        children: [...entry.children.entries()]
          .map(([label, count]) => ({ key: label, label, count }))
          .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
      }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN")),
  };
}

function getSelectedSubcategories(subcategoryMap, category) {
  if (!category) return [];
  return subcategoryMap?.[category] || [];
}

function formatFilterAmount(amount) {
  const absolute = Math.abs(amount);
  return `${amount >= 0 ? "+" : "-"}${absolute.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDisplayAmount(value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const sign = text.startsWith("-") ? "-" : text.startsWith("+") ? "+" : "";
  const numeric = Number(text.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(numeric)) return text;
  const hasFraction = /\.\d+/.test(text) || !Number.isInteger(numeric);
  return `${sign}${numeric.toLocaleString("zh-CN", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

function parseLedgerAmount(value) {
  const numeric = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
}

function formatLedgerDayLabel(date) {
  if (!date) return "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
    new Date(`${date}T00:00:00`).getDay()
  ];
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日 ${weekday}`;
}

function formatDatetimeLabel(value) {
  if (!value) return "选择时间";
  const [datePart, timePart = "00:00"] = value.split("T");
  const [year, month, day] = datePart.split("-");
  return `${year}年${Number(month)}月${Number(day)}日 ${timePart}`;
}

function formatCaptureAmount(value) {
  const raw = String(value || "");
  const isNegative = /^\s*-/.test(raw);
  const text = raw.replace(/[^\d.]/g, "");
  if (!text) return isNegative ? "-" : "";
  const [integerPartRaw, decimalPartRaw] = text.split(".");
  const integerPart = integerPartRaw.replace(/^0+(?=\d)/, "") || "0";
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const formatted = decimalPartRaw === undefined ? formattedInteger : `${formattedInteger}.${decimalPartRaw.slice(0, 2)}`;
  return isNegative ? `-${formatted}` : formatted;
}

const AUTO_BOOKKEEPING_CYCLE_LABELS = {
  daily: "每天一次",
  workday: "工作日",
  weekly: "每周一次",
  monthly: "每月一次",
  quarterly: "每季度一次",
  halfYearly: "每半年一次",
  yearly: "每年一次",
};

export function ViewTabs({ activeView, onChange, views, className, buttonClassName }) {
  return (
    <div className={className}>
      {views.map((view) => (
        <button
          key={view.key}
          className={`${buttonClassName}${activeView === view.key ? " is-active" : ""}`}
          type="button"
          onClick={() => onChange(view.key)}
        >
          <span>{view.label}</span>
        </button>
      ))}
    </div>
  );
}

export function MyView({
  isActive,
  themeOptions,
  activeTheme,
  onThemeChange,
  syncProvider,
  onSyncProviderChange,
  onedriveAccount,
  onedriveStatusMessage,
  isOnedriveBusy,
  onOnedriveLogin,
  onOnedriveLogout,
  onUploadToOnedrive,
  onDownloadFromOnedrive,
  backupSummary,
  backupStatusMessage,
  onExportBackup,
  onImportBackup,
  onBack,
}) {
  const [section, setSection] = useState("home");
  const backupInputRef = useRef(null);

  useLayoutEffect(() => {
    if (!isActive) {
      setSection("home");
    }
  }, [isActive]);

  if (section === "sync") {
    return (
      <section className={`mobile-view${isActive ? " is-active" : ""}`}>
        <div className="card-stack">
          <article className="mobile-card my-card">
            <div className="simple-sheet-head my-head">
              <div>
                <p className="eyebrow">云服务</p>
                <h3>选择云服务类型</h3>
              </div>
              <button className="sheet-close-button" type="button" onClick={() => setSection("home")} aria-label="返回">
                ←
              </button>
            </div>
            <div className="sync-provider-grid">
              <button
                className={`sync-provider-card${syncProvider === "local" ? " is-active" : ""}`}
                type="button"
                onClick={() => onSyncProviderChange("local")}
              >
                <div className="sync-provider-icon">
                  <MonitorSmartphone size={22} strokeWidth={2} />
                </div>
                <div className="sync-provider-body">
                  <div className="sync-provider-title-row">
                    <strong>本地存储</strong>
                    {syncProvider === "local" ? <span className="sync-provider-check">✓</span> : null}
                  </div>
                  <p>数据仅保存在当前设备，作为 PWA 本地主库。</p>
                </div>
              </button>
              <button
                className={`sync-provider-card${syncProvider === "onedrive" ? " is-active" : ""}`}
                type="button"
                onClick={() => onSyncProviderChange("onedrive")}
              >
                <div className="sync-provider-icon cloud">
                  <Cloud size={22} strokeWidth={2} />
                </div>
                <div className="sync-provider-body">
                  <div className="sync-provider-title-row">
                    <strong>OneDrive</strong>
                    {syncProvider === "onedrive" ? (
                      <span className="sync-provider-check">✓</span>
                    ) : (
                      <span className="sync-provider-tag">{onedriveAccount ? "已连接" : "待登录"}</span>
                    )}
                  </div>
                  <p>通过 Microsoft 账号登录，把本地账本手动同步到 OneDrive 应用目录。</p>
                </div>
              </button>
            </div>
            <div className="page-note">
              当前仍以本地存储为主。OneDrive 这一步只做手动同步，不做自动同步。
            </div>
            <div className="my-section">
              <div className="my-section-head">
                <strong>OneDrive 同步</strong>
                <span>上传会覆盖云端账本文件，拉取会覆盖当前设备上的本地数据。</span>
              </div>
              <div className="sync-provider-grid">
                {onedriveAccount ? (
                  <>
                    <button className="settings-entry-card" type="button" onClick={onUploadToOnedrive} disabled={isOnedriveBusy}>
                      <div className="settings-entry-main">
                        <div className="sync-provider-icon cloud">
                          <Upload size={20} strokeWidth={2} />
                        </div>
                        <div className="settings-entry-copy">
                          <strong>同步到 OneDrive</strong>
                          <span>把当前设备上的本地账本上传到 OneDrive 应用目录。</span>
                        </div>
                      </div>
                      <b>↑</b>
                    </button>
                    <button className="settings-entry-card" type="button" onClick={onDownloadFromOnedrive} disabled={isOnedriveBusy}>
                      <div className="settings-entry-main">
                        <div className="sync-provider-icon cloud">
                          <Download size={20} strokeWidth={2} />
                        </div>
                        <div className="settings-entry-copy">
                          <strong>从 OneDrive 拉取</strong>
                          <span>把 OneDrive 应用目录里的账本恢复到当前设备。</span>
                        </div>
                      </div>
                      <b>↓</b>
                    </button>
                    <button className="settings-entry-card" type="button" onClick={onOnedriveLogout} disabled={isOnedriveBusy}>
                      <div className="settings-entry-main">
                        <div className="sync-provider-icon cloud">
                          <Cloud size={20} strokeWidth={2} />
                        </div>
                        <div className="settings-entry-copy">
                          <strong>退出 OneDrive</strong>
                          <span>当前账号：{onedriveAccount.name || onedriveAccount.username || "已登录"}</span>
                        </div>
                      </div>
                      <b>→</b>
                    </button>
                  </>
                ) : (
                  <button className="settings-entry-card" type="button" onClick={onOnedriveLogin} disabled={isOnedriveBusy}>
                    <div className="settings-entry-main">
                      <div className="sync-provider-icon cloud">
                        <Cloud size={20} strokeWidth={2} />
                      </div>
                      <div className="settings-entry-copy">
                        <strong>登录 OneDrive</strong>
                        <span>先登录 Microsoft 账号，再启用账本同步。</span>
                      </div>
                    </div>
                    <b>›</b>
                  </button>
                )}
              </div>
              <div className="page-note">
                {onedriveAccount
                  ? `已连接 ${onedriveAccount.name || onedriveAccount.username || "OneDrive"}。`
                  : "当前还没有连接 OneDrive。"}
              </div>
              {onedriveStatusMessage ? <div className="page-note backup-status-note">{onedriveStatusMessage}</div> : null}
            </div>
            <div className="my-section">
              <div className="my-section-head">
                <strong>本地备份</strong>
                <span>导出当前设备上的本地账本 JSON，或从备份文件恢复。</span>
              </div>
              <div className="sync-provider-grid">
                <button className="settings-entry-card" type="button" onClick={onExportBackup}>
                  <div className="settings-entry-main">
                    <div className="sync-provider-icon backup">
                      <Download size={20} strokeWidth={2} />
                    </div>
                    <div className="settings-entry-copy">
                      <strong>导出备份</strong>
                      <span>下载当前设备上的本地流水、修正和分类偏好。</span>
                    </div>
                  </div>
                  <b>↓</b>
                </button>
                <button className="settings-entry-card" type="button" onClick={() => backupInputRef.current?.click()}>
                  <div className="settings-entry-main">
                    <div className="sync-provider-icon backup">
                      <Upload size={20} strokeWidth={2} />
                    </div>
                    <div className="settings-entry-copy">
                      <strong>恢复备份</strong>
                      <span>从 JSON 备份文件恢复，导入会覆盖当前设备上的本地数据。</span>
                    </div>
                  </div>
                  <b>↑</b>
                </button>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      onImportBackup(file);
                    }
                    event.target.value = "";
                  }}
                />
              </div>
              <div className="page-note">
                当前本地共有 {backupSummary?.manualEntryCount || 0} 笔手动流水，{backupSummary?.ledgerOverrideCount || 0} 条修正。
              </div>
              {backupStatusMessage ? <div className="page-note backup-status-note">{backupStatusMessage}</div> : null}
            </div>
          </article>
        </div>
      </section>
    );
  }

  return (
    <section className={`mobile-view${isActive ? " is-active" : ""}`}>
      <div className="card-stack">
        <article className="mobile-card my-card">
          <div className="simple-sheet-head my-head">
            <div>
              <p className="eyebrow">我的</p>
              <h3>界面设置</h3>
            </div>
            <button className="sheet-close-button" type="button" onClick={onBack} aria-label="返回">
              ×
            </button>
          </div>
          <div className="my-section">
            <div className="my-section-head">
              <strong>整体配色</strong>
              <span>先放主题切换，后面再继续往这里补内容。</span>
            </div>
            <div className="theme-grid">
              {themeOptions.map((option) => (
                <button
                  key={option.key}
                  className={`theme-card${activeTheme === option.key ? " is-active" : ""}`}
                  type="button"
                  onClick={() => onThemeChange(option.key)}
                >
                  <span className={`theme-preview theme-preview-${option.key}`} aria-hidden="true" />
                  <div className="theme-card-copy">
                    <strong>{option.label}</strong>
                    <span>{option.description}</span>
                  </div>
                  <span className="theme-card-check" aria-hidden="true">
                    {activeTheme === option.key ? "✓" : ""}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="my-section">
            <div className="my-section-head">
              <strong>数据同步</strong>
              <span>先做本地优先，再逐步接 OneDrive 同步。</span>
            </div>
            <button className="settings-entry-card" type="button" onClick={() => setSection("sync")}>
              <div className="settings-entry-main">
                <div className={`sync-provider-icon${syncProvider === "local" ? "" : " cloud"}`}>
                  {syncProvider === "local" ? <MonitorSmartphone size={20} strokeWidth={2} /> : <Cloud size={20} strokeWidth={2} />}
                </div>
                <div className="settings-entry-copy">
                  <strong>云服务</strong>
                  <span>{syncProvider === "local" ? "本地存储" : "OneDrive"}</span>
                </div>
              </div>
              <b>›</b>
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}

export function ScopeControls({
  range,
  onRangeChange,
  periodKey,
  onPeriodChange,
  periods,
}) {
  return (
    <section className="global-filter-card">
      <div className="global-filter-inline">
          <div className="inline-range-switch">
            {[
              { key: "month", label: "月" },
              { key: "year", label: "年" },
              { key: "all", label: "全部" },
            ].map((item) => (
              <button
                key={item.key}
                className={`switch-chip${range === item.key ? " is-active" : ""}`}
                type="button"
                onClick={() => onRangeChange(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <select
            className="period-select"
            value={periodKey}
            disabled={range === "all"}
            onChange={(event) => onPeriodChange(event.target.value)}
          >
            {periods.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
      </div>
    </section>
  );
}

export function OverviewView({
  isActive,
  fixedBills,
  dailySpend,
  summary,
  scopeLabel,
}) {
  return (
    <section className={`mobile-view${isActive ? " is-active" : ""}`}>
      <div className="card-stack">
        <div className="overview-stack">
          <article className="mobile-card overview-card">
            <div className="overview-section">
              <div className="section-head overview-section-head">
                <div>
                  <p className="eyebrow">近期提醒</p>
                  <h2>{scopeLabel}必须支出</h2>
                </div>
                <span className="signal-meta">{summary.fixedExpense}</span>
              </div>
              {fixedBills.length ? (
                <div className="overview-fixed-list">
                  {fixedBills.slice(0, 3).map((bill) => (
                    <article key={bill.title} className="overview-fixed-row">
                      <div>
                        <strong>{bill.title}</strong>
                        <p>{bill.meta}</p>
                      </div>
                      <span>{formatDisplayAmount(bill.amount)}</span>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="page-note">本期没有固定大额支出。</div>
              )}
            </div>
          </article>

          <article className="mobile-card overview-card">
            <div className="overview-section">
              <div className="section-head overview-section-head">
                <div>
                  <p className="eyebrow">主要开销</p>
                  <h2>{scopeLabel}花在哪</h2>
                </div>
                <span className="signal-meta">{summary.expense}</span>
              </div>
              {dailySpend.length ? (
                <div className="overview-spend-list">
                  {dailySpend.map((item) => (
                    <article key={item.title} className="overview-spend-row">
                      <div className={`overview-tone-dot tone-${item.tone}`}></div>
                      <div className="overview-spend-copy">
                        <strong>{item.title}</strong>
                        <span>{item.count}</span>
                      </div>
                      <b>{formatDisplayAmount(item.amount)}</b>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="page-note">本期还没有可识别的主要开销。</div>
              )}
            </div>
          </article>

        </div>
      </div>
    </section>
  );
}

export function CategoriesView({
  isActive,
  categoryFlow,
  onCategoryFlowChange,
  category,
  secondaryCategories,
  activeCategoryDetail,
  categoryDetailGroups,
  onCategoryOpen,
  onCategoryClose,
  onCategoryRowClick,
}) {
  const rankedCategories = [category.primary, ...secondaryCategories].filter(Boolean);

  return (
    <section className={`mobile-view${isActive ? " is-active" : ""}`}>
      <div className="card-stack">
        <article className="mobile-card category-rank-card">
          <div className="section-head category-rank-head">
            <div>
              <p className="eyebrow">按金额排行</p>
              <h2>{categoryFlow === "income" ? "收入去向" : "支出去向"}</h2>
            </div>
            <div className="category-switches">
              <div className="mini-switch" aria-label="分类收支方向">
                <button
                  className={`switch-chip${categoryFlow === "expense" ? " is-active" : ""}`}
                  type="button"
                  onClick={() => onCategoryFlowChange("expense")}
                >
                  支出
                </button>
                <button
                  className={`switch-chip${categoryFlow === "income" ? " is-active" : ""}`}
                  type="button"
                  onClick={() => onCategoryFlowChange("income")}
                >
                  收入
                </button>
              </div>
            </div>
          </div>
          <div className="category-rank-list">
            {rankedCategories.map((item, index) => (
              <button
                key={`${item.title}-${index}`}
                className={`category-rank-row${index === 0 ? " is-primary" : ""}`}
                type="button"
                onClick={() => onCategoryOpen(item)}
              >
                <span className="category-rank-index">{index + 1}</span>
                <div className="category-rank-main">
                  <div className="category-rank-top">
                    <h3>{item.title}</h3>
                    <strong>{item.amountLabel}</strong>
                  </div>
                  <div className="category-rank-meta">
                    <span>{item.shareLabel}</span>
                    <span>{item.countLabel}</span>
                  </div>
                  <div className={`category-bar${index === 0 ? "" : " medium"}`}>
                    <span style={{ width: item.width }}></span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </article>
      </div>
      {activeCategoryDetail ? (
        <div className="ledger-edit-backdrop" role="presentation" onClick={onCategoryClose}>
          <div
            className="ledger-edit-modal category-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label="分类流水"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="simple-sheet-head">
              <h3>{activeCategoryDetail.title}流水</h3>
              <button className="sheet-close-button" type="button" onClick={onCategoryClose} aria-label="关闭">
                ×
              </button>
            </div>
            <div className="category-detail-list">
              {categoryDetailGroups.length ? (
                categoryDetailGroups.map((group) => (
                  <section key={group.date} className="ledger-group-card">
                    <div className="ledger-date-chip">{group.date}</div>
                    <div className="ledger-group-list">
                      {group.rows.map((row) => (
                        <article key={row.id} className="ledger-row clickable-row category-detail-row" onClick={() => onCategoryRowClick(row)}>
                          <div className={`ledger-icon tone-${row.tone}`}>{row.icon}</div>
                          <div className="ledger-main">
                            <div className="ledger-title-row">
                              <div className="ledger-title-text">
                                <strong>{row.title}</strong>
                                {row.autoGeneratedFrom ? (
                                  <span className="ledger-ai-badge" aria-label="自动记账生成">
                                    <Sparkles size={11} strokeWidth={2} />
                                    <span>AI</span>
                                  </span>
                                ) : null}
                              </div>
                              <span className={`ledger-amount ${row.type === "income" ? "income" : "expense"}`}>
                                {formatDisplayAmount(row.amount)}
                              </span>
                            </div>
                            <p>{row.meta}</p>
                            <small>{row.time}</small>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                ))
              ) : (
                <div className="page-note" data-tone="success">
                  这个分类下当前没有流水。
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function LedgerView({
  isActive,
  ledgerFilters,
  activeFilter,
  onFilterChange,
  ledgerScopeMode,
  isLedgerFilterOpen,
  onLedgerFilterChange,
  ledgerGroups,
  scopedLedgerGroups,
  range,
  onRangeChange,
  periodKey,
  onPeriodChange,
  periods,
  isLedgerBatchEditMode,
  selectedLedgerRowIds,
  ledgerBatchEditMessage,
  allVisibleLedgerRowsSelected,
  onLedgerBatchModeToggle,
  onLedgerBatchSelectAll,
  onLedgerBatchRowToggle,
  onLedgerBatchEditOpen,
  onLedgerBatchDelete,
  correctionCount,
  onCorrectionOpen,
  onCorrectionPrepare,
  onRowClick,
  onRowDelete,
  activeLedgerEntry,
  correctionSuggestions,
  isCorrectionPanelOpen,
  onCorrectionApply,
  onCorrectionDismiss,
  onCorrectionClose,
  onCorrectionManualEdit,
}) {
  const ledgerViewRef = useRef(null);
  const monthSectionRefs = useRef(new Map());
  const stickyMonthAnchorRef = useRef(null);
  const stickyMonthShellRef = useRef(null);
  const [swipedRowId, setSwipedRowId] = useState("");
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchStartY, setTouchStartY] = useState(0);
  const [collapsedLedgerSections, setCollapsedLedgerSections] = useState({});
  const [activeStickyMonthKey, setActiveStickyMonthKey] = useState("");
  const [isStickyMonthVisible, setIsStickyMonthVisible] = useState(false);
  const [stickyMonthLock, setStickyMonthLock] = useState(null);
  const [stickyPinnedMonthKey, setStickyPinnedMonthKey] = useState("");
  const autoExpandedLedgerYearRef = useRef("");
  const [isCorrectionFilterOpen, setIsCorrectionFilterOpen] = useState(false);
  const [correctionFilterMode, setCorrectionFilterMode] = useState("");
  const [correctionFilterPath, setCorrectionFilterPath] = useState([]);
  const [correctionFilterKeyword, setCorrectionFilterKeyword] = useState("");
  const [selectedCorrectionFilters, setSelectedCorrectionFilters] = useState({
    merchant: "",
    account: "",
    category: [],
    subcategory: {},
  });
  const selectedCategoryList = Array.isArray(selectedCorrectionFilters.category)
    ? selectedCorrectionFilters.category
    : selectedCorrectionFilters.category
      ? [selectedCorrectionFilters.category]
      : [];
  const normalizedCorrectionFilterKeyword = correctionFilterKeyword.trim().toLowerCase();
  const hasActiveCorrectionFilters =
    Boolean(selectedCorrectionFilters.merchant) ||
    Boolean(selectedCorrectionFilters.account) ||
    selectedCategoryList.length > 0 ||
    Boolean(normalizedCorrectionFilterKeyword);
  const baseLedgerGroups = isLedgerFilterOpen ? scopedLedgerGroups : ledgerGroups;
  const shouldComputeCorrectionFilters =
    isCorrectionPanelOpen ||
    hasActiveCorrectionFilters ||
    Boolean(correctionFilterMode) ||
    Boolean(normalizedCorrectionFilterKeyword);
  const correctionGroups = [];
  const correctionGroupMap = new Map();
  const allLedgerRows = useMemo(
    () => (shouldComputeCorrectionFilters ? baseLedgerGroups.flatMap((group) => group.rows || []) : []),
    [baseLedgerGroups, shouldComputeCorrectionFilters],
  );
  const filterLedgerRows = (excluded = []) =>
    allLedgerRows.filter((row) => {
      if (
        !excluded.includes("merchant") &&
        selectedCorrectionFilters.merchant &&
        (row.merchant || "未填写商家") !== selectedCorrectionFilters.merchant
      ) {
        return false;
      }
      if (
        !excluded.includes("account") &&
        selectedCorrectionFilters.account &&
        (row.account || "未填写账户") !== selectedCorrectionFilters.account
      ) {
        return false;
      }
      if (
        !excluded.includes("category") &&
        selectedCorrectionFilters.category?.length &&
        !selectedCorrectionFilters.category.includes(row.category || "未分类")
      ) {
        return false;
      }
      if (
        !excluded.includes("subcategory") &&
        selectedCorrectionFilters.category?.length
      ) {
        const categoryKey = row.category || "未分类";
        const selectedSubcategories = selectedCorrectionFilters.subcategory?.[categoryKey] || [];
        if (selectedSubcategories.length && !selectedSubcategories.includes(row.subcategory?.trim() || "未细分")) {
          return false;
        }
      }
      return true;
    });
  const filteredLedgerGroups = hasActiveCorrectionFilters
    ? baseLedgerGroups
        .map((group) => ({
          ...group,
          rows: (group.rows || []).filter((row) => {
            if (
              selectedCorrectionFilters.merchant &&
              (row.merchant || "未填写商家") !== selectedCorrectionFilters.merchant
            ) {
              return false;
            }
            if (
              selectedCorrectionFilters.account &&
              (row.account || "未填写账户") !== selectedCorrectionFilters.account
            ) {
              return false;
            }
            if (
              selectedCorrectionFilters.category?.length &&
              !selectedCorrectionFilters.category.includes(row.category || "未分类")
            ) {
              return false;
            }
              if (selectedCorrectionFilters.category?.length) {
                const categoryKey = row.category || "未分类";
                const selectedSubcategories =
                  selectedCorrectionFilters.subcategory?.[categoryKey] || [];
                if (
                selectedSubcategories.length &&
                !selectedSubcategories.includes(row.subcategory?.trim() || "未细分")
              ) {
                  return false;
                }
              }
              if (normalizedCorrectionFilterKeyword) {
                const searchableText = [
                  row.merchant || "",
                  row.note || "",
                  row.account || "",
                  row.financialAccount || "",
                  row.category || "",
                  row.subcategory || "",
                  row.transactionNo || "",
                ]
                  .join(" ")
                  .toLowerCase();
                if (!searchableText.includes(normalizedCorrectionFilterKeyword)) {
                  return false;
                }
              }
              return true;
            }),
          }))
          .filter((group) => group.rows.length)
      : isLedgerFilterOpen
        ? []
        : baseLedgerGroups;
  const filteredLedgerTotal = filteredLedgerGroups.reduce(
    (sum, group) =>
      sum +
      (group.rows || []).reduce((groupSum, row) => groupSum + (Number(String(row.amount).replace(/,/g, "")) || 0), 0),
    0,
  );
  const selectableLedgerRows = filteredLedgerGroups.flatMap((group) => group.rows || []);
  const allSelectableLedgerRowsSelected =
    Boolean(selectableLedgerRows.length) && selectableLedgerRows.every((row) => selectedLedgerRowIds.includes(row.id));
  const filteredCorrectionSuggestions = shouldComputeCorrectionFilters
    ? filterCorrectionItems(correctionSuggestions || [], selectedCorrectionFilters)
    : correctionSuggestions || [];
  const filteredLedgerRowCount = filteredLedgerGroups.reduce((total, group) => total + (group.rows?.length || 0), 0);
  const ledgerSections = useMemo(() => {
    if (ledgerScopeMode === "year") {
      const years = [];
      let activeYear = null;
      let activeMonth = null;

      filteredLedgerGroups.forEach((group) => {
        const [year, month] = String(group.date || "").split("-");
        const yearKey = `year-${year}`;
        const monthKey = `${year}-${month}`;
        if (!activeYear || activeYear.key !== yearKey) {
          activeYear = {
            key: yearKey,
            yearLabel: year,
            income: 0,
            expense: 0,
            balance: 0,
            rowCount: 0,
            months: [],
          };
          years.push(activeYear);
          activeMonth = null;
        }
        if (!activeMonth || activeMonth.key !== monthKey) {
          activeMonth = {
            key: monthKey,
            monthLabel: `${Number(month)}月`,
            yearLabel: year,
            income: 0,
            expense: 0,
            balance: 0,
            rowCount: 0,
            days: [],
          };
          activeYear.months.push(activeMonth);
        }

        (group.rows || []).forEach((row) => {
          const amount = Math.abs(parseLedgerAmount(row.amount));
          activeYear.rowCount += 1;
          activeMonth.rowCount += 1;
          if (row.type === "income") {
            activeYear.income += amount;
            activeYear.balance += amount;
            activeMonth.income += amount;
            activeMonth.balance += amount;
            return;
          }
          activeYear.expense += amount;
          activeYear.balance -= amount;
          activeMonth.expense += amount;
          activeMonth.balance -= amount;
        });

        activeMonth.days.push({
          ...group,
          dayLabel: formatLedgerDayLabel(group.date),
        });
      });

      return years;
    }

    const months = [];
    let activeMonth = null;

    filteredLedgerGroups.forEach((group) => {
      const [year, month] = String(group.date || "").split("-");
      const monthKey = `${year}-${month}`;
      if (!activeMonth || activeMonth.key !== monthKey) {
        activeMonth = {
          key: monthKey,
          monthLabel: `${Number(month)}月`,
          yearLabel: year,
          income: 0,
          expense: 0,
          balance: 0,
          rowCount: 0,
          days: [],
        };
        months.push(activeMonth);
      }

      (group.rows || []).forEach((row) => {
        const amount = Math.abs(parseLedgerAmount(row.amount));
        activeMonth.rowCount += 1;
        if (row.type === "income") {
          activeMonth.income += amount;
          activeMonth.balance += amount;
          return;
        }
        activeMonth.expense += amount;
        activeMonth.balance -= amount;
      });

      activeMonth.days.push({
        ...group,
        dayLabel: formatLedgerDayLabel(group.date),
      });
    });

    return months;
  }, [filteredLedgerGroups, ledgerScopeMode]);
  const shouldBuildSearchableFilterOptions = Boolean(normalizedCorrectionFilterKeyword);
  const correctionFilterOptions = shouldComputeCorrectionFilters
    ? {
        merchant:
          correctionFilterMode === "merchant" || shouldBuildSearchableFilterOptions
            ? buildLedgerFilterOptions(filterLedgerRows(["merchant"])).merchant
            : [],
        account:
          correctionFilterMode === "account" || shouldBuildSearchableFilterOptions
            ? buildLedgerFilterOptions(filterLedgerRows(["account"])).account
            : [],
        category:
          correctionFilterMode === "category" || shouldBuildSearchableFilterOptions
            ? buildLedgerFilterOptions(filterLedgerRows(["category", "subcategory"])).category
            : [],
      }
      : { merchant: [], account: [], category: [] };

  useEffect(() => {
    if (isLedgerFilterOpen || ledgerScopeMode !== "year" || !ledgerSections.length) return;
    const latestYearKey = ledgerSections[0].key;
    if (autoExpandedLedgerYearRef.current === latestYearKey) return;
    autoExpandedLedgerYearRef.current = latestYearKey;
    setCollapsedLedgerSections((current) => ({ ...current, [latestYearKey]: false }));
  }, [isLedgerFilterOpen, ledgerScopeMode, ledgerSections]);

  const stickyMonthSections = useMemo(
    () => (ledgerScopeMode === "year" ? ledgerSections.flatMap((section) => section.months || []) : ledgerSections),
    [ledgerScopeMode, ledgerSections],
  );
  const stickySourceMonthKey = stickyPinnedMonthKey || activeStickyMonthKey;
  const activeStickyMonth =
    !isLedgerFilterOpen && stickySourceMonthKey
      ? stickyMonthSections.find((section) => section.key === stickySourceMonthKey) || null
      : null;

  useEffect(() => {
    if (!stickyMonthLock) {
      return undefined;
    }
    const timeoutId = window.setTimeout(() => {
      setStickyMonthLock(null);
    }, 220);
    return () => window.clearTimeout(timeoutId);
  }, [stickyMonthLock]);

  useEffect(() => {
    const clearStickyMonthShell = () => {
      if (!stickyMonthShellRef.current) {
        return;
      }
      stickyMonthShellRef.current.style.opacity = "0";
      stickyMonthShellRef.current.style.visibility = "hidden";
      stickyMonthShellRef.current.style.pointerEvents = "none";
      stickyMonthShellRef.current.style.top = "";
      stickyMonthShellRef.current.style.left = "";
      stickyMonthShellRef.current.style.width = "";
      stickyMonthShellRef.current.style.height = "";
      stickyMonthShellRef.current.style.removeProperty("--ledger-sticky-cover-top");
      stickyMonthShellRef.current.style.removeProperty("--ledger-sticky-touch-left");
      stickyMonthShellRef.current.style.removeProperty("--ledger-sticky-touch-right");
      const stickyMonthHeader = stickyMonthShellRef.current.querySelector(".ledger-month-header-sticky");
      if (stickyMonthHeader) {
        stickyMonthHeader.style.transform = "";
      }
    };

    if (!isActive || isLedgerFilterOpen || !stickyMonthSections.length) {
      setActiveStickyMonthKey("");
      setIsStickyMonthVisible(false);
      setStickyPinnedMonthKey("");
      clearStickyMonthShell();
      return undefined;
    }

    const scrollTarget = ledgerViewRef.current?.closest(".phone-shell") || ledgerViewRef.current;
    const anchorNode = stickyMonthAnchorRef.current;
      if (!scrollTarget || !anchorNode) {
        clearStickyMonthShell();
        return undefined;
      }

      let frameId = 0;

    const updateStickyMonth = () => {
      frameId = 0;
      const stickyCoverBottom = 10;
      const monthEntries = stickyMonthSections
        .map((section) => {
          const node = monthSectionRefs.current.get(section.key);
          const headerNode = node?.querySelector(".ledger-month-header");
          if (!node || !headerNode) {
            return null;
          }
          return { section, node, headerNode };
        })
        .filter(Boolean);

      if (!monthEntries.length) {
        setActiveStickyMonthKey("");
        setIsStickyMonthVisible(false);
        setStickyPinnedMonthKey("");
        clearStickyMonthShell();
        return;
      }
        const scrollRect = scrollTarget.getBoundingClientRect();
        const scrollPaddingTop = parseFloat(window.getComputedStyle(scrollTarget).paddingTop) || 0;
        const threshold = scrollRect.top + scrollPaddingTop;
        const stickyTop = threshold;
        if (stickyMonthLock && stickyMonthLock.until > Date.now()) {
        if (stickyMonthShellRef.current) {
          stickyMonthShellRef.current.style.opacity = "";
          stickyMonthShellRef.current.style.visibility = "";
          stickyMonthShellRef.current.style.pointerEvents = "";
          stickyMonthShellRef.current.style.top = stickyMonthLock.top;
          stickyMonthShellRef.current.style.left = stickyMonthLock.left;
          stickyMonthShellRef.current.style.width = stickyMonthLock.width;
          stickyMonthShellRef.current.style.height = stickyMonthLock.height;
          stickyMonthShellRef.current.style.setProperty("--ledger-sticky-cover-top", `${Math.ceil(scrollPaddingTop)}px`);
          const stickyMonthHeader = stickyMonthShellRef.current.querySelector(".ledger-month-header-sticky");
          if (stickyMonthHeader) {
            stickyMonthHeader.style.transform = "translateY(0px)";
          }
        }
        setActiveStickyMonthKey((current) => (current === stickyMonthLock.key ? current : stickyMonthLock.key));
        setIsStickyMonthVisible(true);
        return;
      }
      let currentSection = monthEntries[0].section;
      let currentEntry = monthEntries[0];

      monthEntries.forEach((entry) => {
        if (entry.headerNode.getBoundingClientRect().top <= stickyTop) {
          currentSection = entry.section;
          currentEntry = entry;
        }
      });

      const pinnedEntry = stickyPinnedMonthKey
        ? monthEntries.find((entry) => entry.section.key === stickyPinnedMonthKey)
        : null;
      if (pinnedEntry) {
        currentSection = pinnedEntry.section;
        currentEntry = pinnedEntry;
      }

      const currentIndex = monthEntries.findIndex((entry) => entry.section.key === currentSection.key);
      const nextEntry = currentIndex >= 0 ? monthEntries[currentIndex + 1] : null;
      const isCurrentMonthCollapsed = collapsedLedgerSections[currentSection.key] ?? true;
      const isPinnedCurrentMonth = stickyPinnedMonthKey === currentSection.key;
      const shouldKeepStickyMonth =
        isStickyMonthVisible &&
        (activeStickyMonthKey === currentSection.key || isPinnedCurrentMonth);
      const currentToggleNode = currentEntry.node.querySelector(".ledger-month-toggle");
      const currentHeaderNode = currentEntry.headerNode;
      const currentToggleRect = currentToggleNode?.getBoundingClientRect();
      const currentHeaderRect = currentHeaderNode?.getBoundingClientRect();
      const currentHeaderHeight = currentHeaderRect?.height || currentToggleRect?.height || 0;
      const stickyActivationTop = stickyTop + (ledgerScopeMode === "year" ? currentHeaderHeight : 0);
      const shouldShowStickyMonth =
        ((currentHeaderRect?.top ?? Infinity) <= stickyActivationTop || isPinnedCurrentMonth) &&
        Boolean(currentSection.days?.length) &&
        (ledgerScopeMode === "year" ? !isCurrentMonthCollapsed : !isCurrentMonthCollapsed || shouldKeepStickyMonth);
      const nextTop = nextEntry?.headerNode.getBoundingClientRect().top ?? Infinity;
      const monthGap = nextEntry ? parseFloat(window.getComputedStyle(nextEntry.node).marginTop) || 0 : 0;
      const shouldPushStickyMonth = !(ledgerScopeMode === "year" && isCurrentMonthCollapsed);
      const pushOffset = shouldPushStickyMonth ? Math.min(0, nextTop - stickyTop - currentHeaderHeight - monthGap) : 0;
      const shouldReleasePinnedMonth =
        isPinnedCurrentMonth &&
        nextTop <= stickyTop;
      const shouldRenderStickyMonth = shouldShowStickyMonth && !shouldReleasePinnedMonth;
      if (stickyMonthShellRef.current && shouldRenderStickyMonth && currentHeaderRect) {
        stickyMonthShellRef.current.style.opacity = "";
        stickyMonthShellRef.current.style.visibility = "";
        stickyMonthShellRef.current.style.pointerEvents = "";
        stickyMonthShellRef.current.style.top = `${stickyTop}px`;
        stickyMonthShellRef.current.style.left = `${currentHeaderRect.left}px`;
        stickyMonthShellRef.current.style.width = `${currentHeaderRect.width}px`;
        stickyMonthShellRef.current.style.height = `${currentHeaderRect.height + stickyCoverBottom}px`;
        stickyMonthShellRef.current.style.setProperty("--ledger-sticky-cover-top", `${Math.ceil(scrollPaddingTop)}px`);
        stickyMonthShellRef.current.style.setProperty("--ledger-sticky-touch-left", "0px");
        stickyMonthShellRef.current.style.setProperty("--ledger-sticky-touch-right", "0px");
        const stickyMonthHeader = stickyMonthShellRef.current.querySelector(".ledger-month-header-sticky");
        if (stickyMonthHeader) {
          stickyMonthHeader.style.transform = `translateY(${pushOffset}px)`;
        }
      } else if (shouldReleasePinnedMonth) {
        clearStickyMonthShell();
      } else {
        flushSync(() => {
          setActiveStickyMonthKey("");
          setIsStickyMonthVisible(false);
        });
        clearStickyMonthShell();
      }

      if (shouldRenderStickyMonth) {
        setActiveStickyMonthKey((current) => (current === currentSection.key ? current : currentSection.key));
      } else if (shouldReleasePinnedMonth) {
        setActiveStickyMonthKey((current) => (current === "" ? current : ""));
      }
      setStickyPinnedMonthKey((current) => {
        if (!current) return current;
        if (shouldReleasePinnedMonth) return "";
        return current;
      });
      if (shouldRenderStickyMonth || shouldReleasePinnedMonth) {
        setIsStickyMonthVisible((current) => {
          const next = shouldRenderStickyMonth;
          return current === next ? current : next;
        });
      }
    };

    const queueStickyMonthUpdate = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(updateStickyMonth);
    };

    queueStickyMonthUpdate();
    scrollTarget.addEventListener("scroll", queueStickyMonthUpdate, { passive: true });
    scrollTarget.addEventListener("touchmove", queueStickyMonthUpdate, { passive: true });
    window.addEventListener("scroll", queueStickyMonthUpdate, { passive: true });
    window.addEventListener("touchmove", queueStickyMonthUpdate, { passive: true });
    window.addEventListener("resize", queueStickyMonthUpdate);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      scrollTarget.removeEventListener("scroll", queueStickyMonthUpdate);
      scrollTarget.removeEventListener("touchmove", queueStickyMonthUpdate);
      window.removeEventListener("scroll", queueStickyMonthUpdate);
      window.removeEventListener("touchmove", queueStickyMonthUpdate);
      window.removeEventListener("resize", queueStickyMonthUpdate);
    };
  }, [isActive, isLedgerFilterOpen, ledgerScopeMode, stickyMonthSections, collapsedLedgerSections, isStickyMonthVisible, activeStickyMonthKey, stickyMonthLock, stickyPinnedMonthKey]);

    function clearCorrectionFilters() {
      setSelectedCorrectionFilters({
        merchant: "",
        account: "",
        category: [],
        subcategory: {},
      });
      setCorrectionFilterMode("");
      setCorrectionFilterPath([]);
      setCorrectionFilterKeyword("");
    }

  filteredCorrectionSuggestions.forEach((item) => {
    const key = [item.merchant || "", item.currentChoiceKey, item.suggestedChoiceKey].join("|");
    if (!correctionGroupMap.has(key)) {
      const group = { key, items: [item] };
      correctionGroupMap.set(key, group);
      correctionGroups.push(group);
      return;
    }
    correctionGroupMap.get(key).items.push(item);
  });

    const activeFilterOptions =
      correctionFilterMode === "merchant"
        ? correctionFilterOptions.merchant
      : correctionFilterMode === "account"
        ? correctionFilterOptions.account
      : correctionFilterMode === "category" && correctionFilterPath.length
        ? correctionFilterOptions.category.find((item) => item.key === correctionFilterPath[0])?.children || []
        : correctionFilterOptions.category;
  const visibleActiveFilterOptions = useMemo(
      () =>
        normalizedCorrectionFilterKeyword
          ? activeFilterOptions.filter((item) =>
              item.label.toLowerCase().includes(normalizedCorrectionFilterKeyword),
            )
          : activeFilterOptions,
      [activeFilterOptions, normalizedCorrectionFilterKeyword],
    );
    const searchableFilterOptions = useMemo(
      () =>
        normalizedCorrectionFilterKeyword
          ? [
              ...correctionFilterOptions.merchant.map((item) => ({
                ...item,
                filterMode: "merchant",
                prefixedLabel: `商家 · ${item.label}`,
              })),
              ...correctionFilterOptions.account.map((item) => ({
                ...item,
                filterMode: "account",
                prefixedLabel: `账户 · ${item.label}`,
              })),
              ...correctionFilterOptions.category.flatMap((item) => [
                {
                  ...item,
                  filterMode: "category",
                  prefixedLabel: `分类 · ${item.label}`,
                },
                ...((item.children || []).map((child) => ({
                  ...child,
                  filterMode: "subcategory",
                  parentCategory: item.label,
                  prefixedLabel: `分类 · ${item.label} / ${child.label}`,
                }))),
              ]),
            ].filter((item) =>
              (item.prefixedLabel || item.label).toLowerCase().includes(normalizedCorrectionFilterKeyword),
            )
          : [],
      [correctionFilterOptions, normalizedCorrectionFilterKeyword],
    );

  useEffect(() => {
    setCorrectionFilterPath([]);
  }, [selectedCorrectionFilters.merchant, selectedCorrectionFilters.account]);

  useEffect(() => {
    if (correctionFilterMode === "category" && correctionFilterPath.length) {
      setSelectedCorrectionFilters((current) =>
        current.category.includes(correctionFilterPath[0])
          ? current
          : {
              ...current,
              category: [...current.category, correctionFilterPath[0]],
              subcategory: {
                ...current.subcategory,
                [correctionFilterPath[0]]: current.subcategory?.[correctionFilterPath[0]] || [],
              },
            },
      );
    }
  }, [correctionFilterMode, correctionFilterPath]);

  useEffect(() => {
    if (Array.isArray(selectedCorrectionFilters.subcategory)) {
      setSelectedCorrectionFilters((current) => ({
        ...current,
        subcategory: {},
      }));
    }
  }, [selectedCorrectionFilters.subcategory]);

  useEffect(() => {
    if (isCorrectionFilterOpen && !correctionSuggestions) {
      onCorrectionPrepare?.();
    }
  }, [isCorrectionFilterOpen, correctionSuggestions, onCorrectionPrepare]);

  useEffect(() => {
    setIsCorrectionFilterOpen(isLedgerFilterOpen);
    if (!isLedgerFilterOpen) {
      setCorrectionFilterMode("");
      setCorrectionFilterPath([]);
      setCorrectionFilterKeyword("");
    }
  }, [isLedgerFilterOpen]);

  useEffect(() => {
    if (!swipedRowId) {
      return undefined;
    }
    const scrollTarget = ledgerViewRef.current?.closest(".phone-shell") || ledgerViewRef.current;
    if (!scrollTarget) {
      return undefined;
    }
    const handleScroll = () => setSwipedRowId("");
    const handleTouchMove = () => setSwipedRowId("");
    scrollTarget.addEventListener("scroll", handleScroll, { passive: true });
    scrollTarget.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      scrollTarget.removeEventListener("scroll", handleScroll);
      scrollTarget.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [swipedRowId]);

  function toggleLedgerSection(key, preserveStickyPosition = false) {
    const isCurrentlyCollapsed = collapsedLedgerSections[key] ?? true;
    const nextCollapsed = !isCurrentlyCollapsed;
    const scrollTarget = ledgerViewRef.current?.closest(".phone-shell") || ledgerViewRef.current;

    if (preserveStickyPosition && nextCollapsed && scrollTarget) {
      window.requestAnimationFrame(() => {
        const node = monthSectionRefs.current.get(key);
        const toggleNode = node?.querySelector(".ledger-month-toggle");
        const anchorNode = stickyMonthAnchorRef.current;
        if (!toggleNode || !anchorNode) {
          return;
        }
        const scrollRect = scrollTarget.getBoundingClientRect();
        const scrollPaddingTop = parseFloat(window.getComputedStyle(scrollTarget).paddingTop) || 0;
        const threshold = scrollRect.top + scrollPaddingTop;
        const delta = toggleNode.getBoundingClientRect().top - threshold;
        if (Math.abs(delta) > 0.5) {
          scrollTarget.scrollTop += delta;
        }
        setStickyPinnedMonthKey("");
        setStickyMonthLock(null);
        setIsStickyMonthVisible(false);
        setActiveStickyMonthKey(key);
      });
    } else if (preserveStickyPosition && stickyMonthShellRef.current) {
      const shellStyle = stickyMonthShellRef.current.style;
      setStickyPinnedMonthKey(key);
      setStickyMonthLock({
        key,
        top: shellStyle.top,
        left: shellStyle.left,
        width: shellStyle.width,
        height: shellStyle.height,
        until: Date.now() + 220,
      });
    }
    setCollapsedLedgerSections((current) => ({
      ...current,
      [key]: nextCollapsed,
    }));
  }

  function renderMonthHeaderContent(monthSection, isMonthCollapsed) {
    return (
      <>
        <div className="ledger-month-label">
          <strong>{monthSection.monthLabel}</strong>
          <span>{monthSection.yearLabel} · {monthSection.rowCount}笔</span>
        </div>
        <div className="ledger-month-summary">
          <strong className="ledger-month-balance">
            {formatDisplayAmount(monthSection.balance.toFixed(2))}
          </strong>
          <div className="ledger-month-meta">
            <span className="ledger-month-income">收入 {formatDisplayAmount(monthSection.income.toFixed(2))}</span>
            <span className="ledger-month-expense">支出 {formatDisplayAmount(monthSection.expense.toFixed(2))}</span>
          </div>
        </div>
        <span className="ledger-month-toggle-icon" aria-hidden="true">
          {isMonthCollapsed ? "⌄" : "⌃"}
        </span>
      </>
    );
  }

  function renderLedgerDayGroups(dayGroups) {
    return dayGroups.map((group) => (
      <div key={group.date} className="ledger-day-block">
        <div className="ledger-day-chip">{group.dayLabel || formatLedgerDayLabel(group.date)}</div>
        <div className="ledger-group-list">
          {group.rows.map((row) => (
            <div key={row.id} className={`ledger-swipe-row${swipedRowId === row.id ? " is-revealed" : ""}`}>
              <div
                className="ledger-swipe-content"
                onTouchStart={(event) => {
                  setTouchStartX(event.changedTouches[0]?.clientX || 0);
                  setTouchStartY(event.changedTouches[0]?.clientY || 0);
                }}
                onTouchMove={(event) => {
                  const touchMoveX = event.changedTouches[0]?.clientX || 0;
                  const touchMoveY = event.changedTouches[0]?.clientY || 0;
                  const deltaX = touchStartX - touchMoveX;
                  const deltaY = Math.abs(touchStartY - touchMoveY);
                  if (deltaY > 10 && deltaY > Math.abs(deltaX)) {
                    setSwipedRowId("");
                  }
                }}
                onTouchEnd={(event) => {
                  const touchEndX = event.changedTouches[0]?.clientX || 0;
                  const touchEndY = event.changedTouches[0]?.clientY || 0;
                  const deltaX = touchStartX - touchEndX;
                  const deltaY = Math.abs(touchStartY - touchEndY);
                  if (deltaY > 18 || Math.abs(deltaX) <= deltaY) {
                    return;
                  }
                  if (deltaX > 52) {
                    setSwipedRowId(row.id);
                    return;
                  }
                  if (deltaX < -52) {
                    setSwipedRowId("");
                  }
                }}
              >
                <article
                  className={`ledger-row clickable-row${selectedLedgerRowIds.includes(row.id) ? " is-selected" : ""}`}
                  onClick={() => {
                    if (swipedRowId === row.id) {
                      setSwipedRowId("");
                      return;
                    }
                    if (isLedgerBatchEditMode) {
                      onLedgerBatchRowToggle(row);
                      return;
                    }
                    onRowClick(row);
                  }}
                >
                  {isLedgerBatchEditMode ? (
                    <div className="ledger-select-indicator" aria-hidden="true">
                      {selectedLedgerRowIds.includes(row.id) ? "✓" : ""}
                    </div>
                  ) : null}
                  <div className={`ledger-icon tone-${row.tone}`}>{row.icon}</div>
                  <div className="ledger-main">
                    <div className="ledger-title-row">
                      <div className="ledger-title-text">
                        <strong>{row.title}</strong>
                        {row.autoGeneratedFrom ? (
                          <span className="ledger-ai-badge" aria-label="自动记账生成">
                            <Sparkles size={11} strokeWidth={2} />
                            <span>AI</span>
                          </span>
                        ) : null}
                      </div>
                      <span className={`ledger-amount ${row.type === "income" ? "income" : "expense"}`}>
                        {formatDisplayAmount(row.amount)}
                      </span>
                    </div>
                    <p>{row.meta}</p>
                    <small>{row.time}</small>
                  </div>
                </article>
                <button
                  className="ledger-row-delete"
                  type="button"
                  onClick={async (event) => {
                    event.stopPropagation();
                    const deleted = await onRowDelete(row);
                    if (deleted) {
                      setSwipedRowId("");
                    }
                  }}
                >
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    ));
  }

  function renderMonthSection(monthSection, nested = false) {
    const isMonthCollapsed = collapsedLedgerSections[monthSection.key] ?? true;
    const isStickySource =
      !isLedgerFilterOpen &&
      isStickyMonthVisible &&
      stickySourceMonthKey === monthSection.key;
    return (
      <section
        key={monthSection.key}
        ref={(node) => {
          if (node) {
            monthSectionRefs.current.set(monthSection.key, node);
            return;
          }
          monthSectionRefs.current.delete(monthSection.key);
        }}
        className={`ledger-month-section${isMonthCollapsed ? " is-collapsed" : ""}${nested ? " is-nested" : ""}${isStickySource ? " is-sticky-source" : ""}`}
      >
        <button
          className="ledger-month-toggle"
          type="button"
          onClick={() => toggleLedgerSection(monthSection.key)}
          aria-expanded={!isMonthCollapsed}
        >
          <div className="ledger-month-header">{renderMonthHeaderContent(monthSection, isMonthCollapsed)}</div>
        </button>
        {!isMonthCollapsed ? renderLedgerDayGroups(monthSection.days) : null}
      </section>
    );
  }

  const stickyMonthShellNode =
    !isLedgerFilterOpen && activeStickyMonth
      ? createPortal(
          <div
            ref={stickyMonthShellRef}
            className={`ledger-sticky-month-shell${isStickyMonthVisible ? " is-visible" : ""}`}
          >
            <button
              className="ledger-month-toggle ledger-month-toggle-sticky"
              type="button"
              onClick={() => toggleLedgerSection(activeStickyMonth.key, true)}
              aria-expanded={!(collapsedLedgerSections[activeStickyMonth.key] ?? true)}
            >
              <div className="ledger-month-header ledger-month-header-sticky">
                {renderMonthHeaderContent(activeStickyMonth, collapsedLedgerSections[activeStickyMonth.key] ?? true)}
              </div>
            </button>
          </div>,
          document.body,
        )
      : null;

  return (
    <section ref={ledgerViewRef} className={`mobile-view${isActive ? " is-active" : ""}`}>
      {stickyMonthShellNode}
      <div className="card-stack">
        <article className={`mobile-card ledger-card${ledgerScopeMode === "year" ? " is-year-ledger" : ""}`}>
          {isLedgerFilterOpen ? (
            <div className="ledger-toolbar">
              <div className="ledger-filter-row ledger-primary-tools">
                <div className="filter-pills ledger-mode-filters">
                  {ledgerFilters.map((filter) => (
                    <button
                      key={filter}
                      className={`tag button-tag ledger-filter${activeFilter === filter ? " is-active" : ""}`}
                      type="button"
                      onClick={() => onFilterChange(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                  <button className="tag button-tag ledger-filter correction-filter" type="button" onClick={onCorrectionOpen}>
                    校正
                    {correctionCount ? <span className="correction-count">{correctionCount}</span> : null}
                  </button>
                  <button
                    className={`tag button-tag ledger-filter correction-filter${isLedgerBatchEditMode ? " is-active" : ""}`}
                    type="button"
                    onClick={onLedgerBatchModeToggle}
                  >
                    批量
                    {selectedLedgerRowIds.length ? <span className="correction-count">{selectedLedgerRowIds.length}</span> : null}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
            {isLedgerBatchEditMode ? (
              <div className="inline-correction-panel ledger-batch-panel">
                <div className="simple-sheet-head inline-correction-head">
                  <h3>批量修改</h3>
                  <button className="sheet-close-button" type="button" onClick={onLedgerBatchModeToggle} aria-label="关闭">
                    ×
                  </button>
                </div>
                <div className="ledger-batch-summary">
                  <span>已选 {selectedLedgerRowIds.length} 笔流水</span>
                  <button className="tag button-tag" type="button" onClick={() => onLedgerBatchSelectAll(selectableLedgerRows)}>
                    {allSelectableLedgerRowsSelected ? "取消全选" : "全选"}
                  </button>
                  <div className="sheet-head-actions">
                    <button
                      className="action-button danger-button"
                      type="button"
                      disabled={!selectedLedgerRowIds.length}
                      onClick={onLedgerBatchDelete}
                    >
                      删除
                    </button>
                    <button
                      className="action-button"
                      type="button"
                      disabled={!selectedLedgerRowIds.length}
                      onClick={onLedgerBatchEditOpen}
                    >
                      修改
                    </button>
                  </div>
                </div>
                {ledgerBatchEditMessage ? <div className="page-note">{ledgerBatchEditMessage}</div> : null}
              </div>
            ) : null}
              {isCorrectionPanelOpen ? (
            <div className="inline-correction-panel">
              <div className="simple-sheet-head inline-correction-head">
                <h3>本期校正建议</h3>
                <button className="sheet-close-button" type="button" onClick={onCorrectionClose} aria-label="关闭">
                  ×
                </button>
              </div>
              {isCorrectionFilterOpen ? (
                <div className="correction-filter-panel">
                  <div className="correction-filter-topbar">
                    {["merchant", "account", "category"].map((mode) => (
                      <button
                        key={mode}
                        className={`correction-filter-pill${correctionFilterMode === mode ? " is-active" : ""}`}
                        type="button"
                          onClick={() => {
                            setCorrectionFilterMode((current) => (current === mode ? "" : mode));
                            setCorrectionFilterPath([]);
                            setCorrectionFilterKeyword("");
                          }}
                      >
                        {mode === "merchant" ? "商家" : mode === "account" ? "账户" : "分类"}
                      </button>
                    ))}
                  </div>
                  {selectedCorrectionFilters.merchant || selectedCorrectionFilters.account || selectedCategoryList.length ? (
                    <div className="correction-selected-tags">
                      {selectedCorrectionFilters.merchant ? (
                        <div className="correction-selected-tag">
                          <span>商家: {selectedCorrectionFilters.merchant}</span>
                          <button
                            className="correction-selected-tag-close"
                            type="button"
                            onClick={() => setSelectedCorrectionFilters((current) => ({ ...current, merchant: "" }))}
                            aria-label="移除商家筛选"
                          >
                            ×
                          </button>
                        </div>
                      ) : null}
                      {selectedCorrectionFilters.account ? (
                        <div className="correction-selected-tag">
                          <span>账户: {selectedCorrectionFilters.account}</span>
                          <button
                            className="correction-selected-tag-close"
                            type="button"
                            onClick={() => setSelectedCorrectionFilters((current) => ({ ...current, account: "" }))}
                            aria-label="移除账户筛选"
                          >
                            ×
                          </button>
                        </div>
                      ) : null}
                      {selectedCategoryList.map((category) => (
                        <div key={category} className="correction-selected-tag">
                          <button
                            className="correction-selected-tag-main"
                            type="button"
                            onClick={() => {
                              const isSameOpen =
                                isCorrectionFilterOpen &&
                                correctionFilterMode === "category" &&
                                correctionFilterPath[0] === category;
                              if (isSameOpen) {
                                setCorrectionFilterPath([]);
                                setCorrectionFilterMode("");
                                return;
                              }
                              setIsCorrectionFilterOpen(true);
                              setCorrectionFilterMode("category");
                              setCorrectionFilterPath([category]);
                            }}
                          >
                            分类: {category}
                            {(selectedCorrectionFilters.subcategory?.[category] || []).length
                              ? ` / ${selectedCorrectionFilters.subcategory[category].join("、")}`
                              : ""}
                          </button>
                          <button
                            className="correction-selected-tag-close"
                            type="button"
                            onClick={() => {
                              if (correctionFilterPath[0] === category) {
                                setCorrectionFilterPath([]);
                                setCorrectionFilterMode("");
                              }
                              setSelectedCorrectionFilters((current) => {
                                const nextSubcategory = { ...(current.subcategory || {}) };
                                delete nextSubcategory[category];
                                return {
                                  ...current,
                                  category: (Array.isArray(current.category) ? current.category : current.category ? [current.category] : []).filter((item) => item !== category),
                                  subcategory: nextSubcategory,
                                };
                              });
                            }}
                            aria-label="移除分类筛选"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    ) : null}
                    <div className="correction-filter-search">
                      <input
                        className="correction-filter-search-input"
                        type="text"
                        value={correctionFilterKeyword}
                        placeholder="输入关键词筛选"
                        onChange={(event) => setCorrectionFilterKeyword(event.target.value)}
                      />
                      <button
                        className="correction-filter-search-secondary"
                        type="button"
                        onClick={() => setCorrectionFilterKeyword("")}
                      >
                        取消
                      </button>
                      <button
                        className="correction-filter-search-confirm"
                        type="button"
                        onClick={() => null}
                      >
                        确定
                      </button>
                    </div>
                    {correctionFilterMode ? (
                      <div className="correction-filter-browser">
                      <div className="correction-filter-crumbs">
                        <span>筛选</span>
                        <span>/</span>
                        <span>{correctionFilterMode === "merchant" ? "商家" : correctionFilterMode === "account" ? "账户" : "分类"}</span>
                        {correctionFilterPath.map((item) => (
                          <span key={item}>
                            / {item}
                          </span>
                        ))}
                      </div>
                      {!correctionSuggestions ? (
                        <div className="correction-filter-placeholder">正在准备筛选项…</div>
                      ) : visibleActiveFilterOptions.length ? (
                        <div className="correction-filter-list">
                          {visibleActiveFilterOptions.map((item) => (
                            <button
                              key={item.key}
                              className={`correction-filter-item${
                                correctionFilterMode === "category" && correctionFilterPath.length
                                    ? getSelectedSubcategories(selectedCorrectionFilters.subcategory, correctionFilterPath[0]).includes(item.label)
                                    ? " is-selected"
                                    : ""
                                  : correctionFilterMode === "category"
                                    ? selectedCorrectionFilters.category.includes(item.label)
                                      ? " is-selected"
                                      : ""
                                    : correctionFilterMode === "merchant"
                                      ? selectedCorrectionFilters.merchant === item.label
                                        ? " is-selected"
                                        : ""
                                      : selectedCorrectionFilters.account === item.label
                                        ? " is-selected"
                                        : ""
                              }`}
                              type="button"
                              onClick={() => {
                                if (correctionFilterMode === "category" && !correctionFilterPath.length && item.children?.length) {
                              setSelectedCorrectionFilters((current) => ({
                                ...current,
                                category: current.category.includes(item.label) ? current.category : [...current.category, item.label],
                                subcategory: {
                                  ...current.subcategory,
                                  [item.label]: current.subcategory?.[item.label] || [],
                                },
                              }));
                              setSelectedCorrectionFilters((current) => ({
                                ...current,
                                category: current.category.includes(item.label) ? current.category : [...current.category, item.label],
                                subcategory: {
                                  ...current.subcategory,
                                  [item.label]: current.subcategory?.[item.label] || [],
                                },
                              }));
                              setCorrectionFilterPath([item.label]);
                                  if (item.children.length === 1) {
                                    setSelectedCorrectionFilters((current) => ({
                                      ...current,
                                      category: item.label,
                                      subcategory: item.children[0].label,
                                    }));
                                    setCorrectionFilterPath([]);
                                  }
                                  return;
                                }
                                setSelectedCorrectionFilters((current) =>
                                  correctionFilterMode === "category" && correctionFilterPath.length
                                ? {
                                    ...current,
                                    category: (Array.isArray(current.category) ? current.category : current.category ? [current.category] : []).includes(correctionFilterPath[0])
                                      ? (Array.isArray(current.category) ? current.category : current.category ? [current.category] : [])
                                      : [...(Array.isArray(current.category) ? current.category : current.category ? [current.category] : []), correctionFilterPath[0]],
                                    subcategory: {
                                      ...(current.subcategory || {}),
                                      [correctionFilterPath[0]]: getSelectedSubcategories(current.subcategory, correctionFilterPath[0]).includes(item.label)
                                        ? getSelectedSubcategories(current.subcategory, correctionFilterPath[0]).filter((value) => value !== item.label)
                                        : [...getSelectedSubcategories(current.subcategory, correctionFilterPath[0]), item.label],
                                    },
                                  }
                                    : correctionFilterMode === "category"
                                      ? { ...current, category: item.label, subcategory: "" }
                                      : { ...current, [correctionFilterMode]: item.label },
                                );
                            if (correctionFilterMode !== "category") {
                              setCorrectionFilterMode("");
                              setCorrectionFilterPath([]);
                            }
                          }}
                            >
                              <span>{item.label}</span>
                              <span>{item.count}笔</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="correction-filter-placeholder">当前入口下没有可选项。</div>
                      )}
                      {correctionFilterMode === "category" && correctionFilterPath.length ? (
                        <div className="correction-filter-actions">
                          <button
                            className="correction-filter-back"
                            type="button"
                            onClick={() => setCorrectionFilterPath([])}
                          >
                            返回一级分类
                          </button>
                          <button
                            className="correction-filter-confirm"
                            type="button"
                            onClick={() => {
                              setCorrectionFilterMode("");
                              setCorrectionFilterPath([]);
                            }}
                          >
                            确定
                          </button>
                        </div>
                      ) : null}
                      </div>
                    ) : normalizedCorrectionFilterKeyword ? (
                      <div className="correction-filter-browser">
                        <div className="correction-filter-crumbs">
                          <span>筛选</span>
                          <span>/</span>
                          <span>搜索结果</span>
                        </div>
                        {searchableFilterOptions.length ? (
                          <div className="correction-filter-list">
                            {searchableFilterOptions.map((item) => (
                              <button
                                key={`${item.filterMode}-${item.key}`}
                                className="correction-filter-item"
                                type="button"
                                onClick={() => {
                                if (item.filterMode === "merchant") {
                                  setSelectedCorrectionFilters((current) => ({
                                    ...current,
                                    merchant: item.label,
                                  }));
                                  setCorrectionFilterKeyword("");
                                  setCorrectionFilterMode("");
                                  setCorrectionFilterPath([]);
                                  return;
                                }
                                if (item.filterMode === "account") {
                                  setSelectedCorrectionFilters((current) => ({
                                    ...current,
                                    account: item.label,
                                  }));
                                  setCorrectionFilterKeyword("");
                                  setCorrectionFilterMode("");
                                  setCorrectionFilterPath([]);
                                  return;
                                }
                                  if (item.filterMode === "subcategory") {
                                    setCorrectionFilterMode("category");
                                    setCorrectionFilterPath([item.parentCategory]);
                                    setSelectedCorrectionFilters((current) => ({
                                      ...current,
                                      category: current.category.includes(item.parentCategory)
                                        ? current.category
                                        : [...current.category, item.parentCategory],
                                      subcategory: {
                                        ...current.subcategory,
                                        [item.parentCategory]: getSelectedSubcategories(
                                          current.subcategory,
                                          item.parentCategory,
                                        ).includes(item.label)
                                          ? getSelectedSubcategories(
                                              current.subcategory,
                                              item.parentCategory,
                                            )
                                          : [
                                              ...getSelectedSubcategories(
                                                current.subcategory,
                                                item.parentCategory,
                                              ),
                                              item.label,
                                            ],
                                      },
                                    }));
                                    return;
                                  }
                                  setCorrectionFilterMode("category");
                                  setCorrectionFilterPath([item.label]);
                                  setSelectedCorrectionFilters((current) => ({
                                    ...current,
                                    category: current.category.includes(item.label)
                                      ? current.category
                                      : [...current.category, item.label],
                                    subcategory: {
                                      ...current.subcategory,
                                      [item.label]: current.subcategory?.[item.label] || [],
                                    },
                                  }));
                                }}
                              >
                                <span>{item.prefixedLabel}</span>
                                <span>{item.count}笔</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="correction-filter-placeholder">无匹配结果。</div>
                        )}
                      </div>
                    ) : (
                      <div className="correction-filter-placeholder">先选择商家、账户或分类，再继续筛选明细。</div>
                    )}
                    {hasActiveCorrectionFilters ? (
                      <div className="correction-filter-summary">
                        <span>合计金额</span>
                        <strong>{formatFilterAmount(filteredLedgerTotal)}</strong>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              {filteredCorrectionSuggestions.length ? (
                <div className="correction-list">
                  {correctionGroups.map((group) => (
                    <CorrectionCard
                      key={group.key}
                      items={group.items}
                      onApply={() => onCorrectionApply(group.items)}
                      onDismiss={() => onCorrectionDismiss(group.items)}
                      onManualEdit={() => onCorrectionManualEdit(group.items[0])}
                    />
                  ))}
                </div>
              ) : (
                <div className="page-note" data-tone="success">
                  当前筛选下没有需要校正的流水。
                </div>
              )}
            </div>
          ) : null}
          {!isCorrectionPanelOpen && isLedgerFilterOpen ? (
            <div className="inline-correction-panel">
              <div className="simple-sheet-head inline-correction-head">
                <h3>筛选</h3>
                <div className="sheet-head-actions">
                  <button
                    className="sheet-close-button"
                    type="button"
                    onClick={() => onLedgerFilterChange?.(false)}
                    aria-label="收起"
                  >
                    -
                  </button>
                  <button className="sheet-close-button" type="button" onClick={clearCorrectionFilters} aria-label="清空筛选">
                    ×
                  </button>
                </div>
              </div>
              <div className="correction-filter-panel correction-filter-panel-standalone">
                <div className="correction-filter-topbar">
                  {["merchant", "account", "category"].map((mode) => (
                    <button
                      key={mode}
                      className={`correction-filter-pill${correctionFilterMode === mode ? " is-active" : ""}`}
                      type="button"
                        onClick={() => {
                          setCorrectionFilterMode((current) => (current === mode ? "" : mode));
                          setCorrectionFilterPath([]);
                          setCorrectionFilterKeyword("");
                        }}
                    >
                      {mode === "merchant" ? "商家" : mode === "account" ? "账户" : "分类"}
                    </button>
                  ))}
                </div>
                {selectedCorrectionFilters.merchant || selectedCorrectionFilters.account || selectedCategoryList.length ? (
                  <div className="correction-selected-tags">
                    {selectedCorrectionFilters.merchant ? (
                      <div className="correction-selected-tag">
                        <span>商家: {selectedCorrectionFilters.merchant}</span>
                        <button
                          className="correction-selected-tag-close"
                          type="button"
                          onClick={() => setSelectedCorrectionFilters((current) => ({ ...current, merchant: "" }))}
                          aria-label="移除商家筛选"
                        >
                          ×
                        </button>
                      </div>
                    ) : null}
                    {selectedCorrectionFilters.account ? (
                      <div className="correction-selected-tag">
                        <span>账户: {selectedCorrectionFilters.account}</span>
                        <button
                          className="correction-selected-tag-close"
                          type="button"
                          onClick={() => setSelectedCorrectionFilters((current) => ({ ...current, account: "" }))}
                          aria-label="移除账户筛选"
                        >
                          ×
                        </button>
                      </div>
                    ) : null}
                    {selectedCategoryList.map((category) => (
                      <div key={category} className="correction-selected-tag">
                        <button
                          className="correction-selected-tag-main"
                          type="button"
                          onClick={() => {
                            const isSameOpen =
                              correctionFilterMode === "category" &&
                              correctionFilterPath[0] === category;
                            if (isSameOpen) {
                              setCorrectionFilterPath([]);
                              setCorrectionFilterMode("");
                              return;
                            }
                            setCorrectionFilterMode("category");
                            setCorrectionFilterPath([category]);
                          }}
                        >
                          分类: {category}
                          {(selectedCorrectionFilters.subcategory?.[category] || []).length
                            ? ` / ${selectedCorrectionFilters.subcategory[category].join("、")}`
                            : ""}
                        </button>
                        <button
                          className="correction-selected-tag-close"
                          type="button"
                          onClick={() => {
                            if (correctionFilterPath[0] === category) {
                              setCorrectionFilterPath([]);
                              setCorrectionFilterMode("");
                            }
                            setSelectedCorrectionFilters((current) => {
                              const nextSubcategory = { ...(current.subcategory || {}) };
                              delete nextSubcategory[category];
                              return {
                                ...current,
                                category: (Array.isArray(current.category) ? current.category : current.category ? [current.category] : []).filter((item) => item !== category),
                                subcategory: nextSubcategory,
                              };
                            });
                          }}
                          aria-label="移除分类筛选"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  ) : null}
                  <div className="correction-filter-search">
                    <input
                      className="correction-filter-search-input"
                      type="text"
                      value={correctionFilterKeyword}
                      placeholder="输入关键词筛选"
                      onChange={(event) => setCorrectionFilterKeyword(event.target.value)}
                    />
                    <button
                      className="correction-filter-search-secondary"
                      type="button"
                      onClick={() => setCorrectionFilterKeyword("")}
                    >
                      取消
                    </button>
                    <button
                      className="correction-filter-search-confirm"
                      type="button"
                      onClick={() => null}
                    >
                      确定
                    </button>
                  </div>
                  {correctionFilterMode ? (
                    <div className="correction-filter-browser">
                    <div className="correction-filter-crumbs">
                      <span>筛选</span>
                      <span>/</span>
                      <span>{correctionFilterMode === "merchant" ? "商家" : correctionFilterMode === "account" ? "账户" : "分类"}</span>
                      {correctionFilterPath.map((item) => (
                        <span key={item}>
                          / {item}
                          </span>
                        ))}
                      </div>
                      {!correctionSuggestions ? (
                        <div className="correction-filter-placeholder">正在准备筛选项…</div>
                      ) : visibleActiveFilterOptions.length ? (
                        <div className="correction-filter-list">
                          {visibleActiveFilterOptions.map((item) => (
                          <button
                            key={item.key}
                            className={`correction-filter-item${
                              correctionFilterMode === "category" && correctionFilterPath.length
                                ? getSelectedSubcategories(selectedCorrectionFilters.subcategory, correctionFilterPath[0]).includes(item.label)
                                  ? " is-selected"
                                  : ""
                                : correctionFilterMode === "category"
                                  ? selectedCorrectionFilters.category.includes(item.label)
                                    ? " is-selected"
                                    : ""
                                  : correctionFilterMode === "merchant"
                                    ? selectedCorrectionFilters.merchant === item.label
                                      ? " is-selected"
                                      : ""
                                    : selectedCorrectionFilters.account === item.label
                                      ? " is-selected"
                                      : ""
                            }`}
                            type="button"
                            onClick={() => {
                              if (correctionFilterMode === "category" && !correctionFilterPath.length && item.children?.length) {
                                setCorrectionFilterPath([item.label]);
                                if (item.children.length === 1) {
                                  setSelectedCorrectionFilters((current) => ({
                                    ...current,
                                    category: item.label,
                                    subcategory: item.children[0].label,
                                  }));
                                  setCorrectionFilterPath([]);
                                }
                                return;
                              }
                              setSelectedCorrectionFilters((current) =>
                                correctionFilterMode === "category" && correctionFilterPath.length
                                ? {
                                    ...current,
                                    category: (Array.isArray(current.category) ? current.category : current.category ? [current.category] : []).includes(correctionFilterPath[0])
                                      ? (Array.isArray(current.category) ? current.category : current.category ? [current.category] : [])
                                      : [...(Array.isArray(current.category) ? current.category : current.category ? [current.category] : []), correctionFilterPath[0]],
                                    subcategory: {
                                      ...(current.subcategory || {}),
                                      [correctionFilterPath[0]]: getSelectedSubcategories(current.subcategory, correctionFilterPath[0]).includes(item.label)
                                        ? getSelectedSubcategories(current.subcategory, correctionFilterPath[0]).filter((value) => value !== item.label)
                                        : [...getSelectedSubcategories(current.subcategory, correctionFilterPath[0]), item.label],
                                    },
                                  }
                                  : correctionFilterMode === "category"
                                    ? { ...current, category: item.label, subcategory: "" }
                                    : { ...current, [correctionFilterMode]: item.label },
                              );
                            if (correctionFilterMode !== "category") {
                              setCorrectionFilterMode("");
                              setCorrectionFilterPath([]);
                            }
                          }}
                          >
                            <span>{item.label}</span>
                            <span>{item.count}笔</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="correction-filter-placeholder">当前入口下没有可选项。</div>
                    )}
                    {correctionFilterMode === "category" && correctionFilterPath.length ? (
                      <div className="correction-filter-actions">
                        <button className="correction-filter-back" type="button" onClick={() => setCorrectionFilterPath([])}>
                          返回一级分类
                        </button>
                        <button
                          className="correction-filter-confirm"
                          type="button"
                          onClick={() => {
                            setCorrectionFilterMode("");
                            setCorrectionFilterPath([]);
                          }}
                        >
                          确定
                        </button>
                      </div>
                    ) : null}
                    </div>
                  ) : normalizedCorrectionFilterKeyword ? (
                    <div className="correction-filter-browser">
                      <div className="correction-filter-crumbs">
                        <span>筛选</span>
                        <span>/</span>
                        <span>搜索结果</span>
                      </div>
                      {searchableFilterOptions.length ? (
                        <div className="correction-filter-list">
                          {searchableFilterOptions.map((item) => (
                            <button
                              key={`${item.filterMode}-${item.key}`}
                              className="correction-filter-item"
                              type="button"
                              onClick={() => {
                                if (item.filterMode === "merchant") {
                                  setSelectedCorrectionFilters((current) => ({
                                    ...current,
                                    merchant: item.label,
                                  }));
                                  setCorrectionFilterKeyword("");
                                  setCorrectionFilterMode("");
                                  setCorrectionFilterPath([]);
                                  return;
                                }
                                if (item.filterMode === "account") {
                                  setSelectedCorrectionFilters((current) => ({
                                    ...current,
                                    account: item.label,
                                  }));
                                  setCorrectionFilterKeyword("");
                                  setCorrectionFilterMode("");
                                  setCorrectionFilterPath([]);
                                  return;
                                }
                                if (item.filterMode === "subcategory") {
                                  setCorrectionFilterMode("category");
                                  setCorrectionFilterPath([item.parentCategory]);
                                  setSelectedCorrectionFilters((current) => ({
                                    ...current,
                                    category: current.category.includes(item.parentCategory)
                                      ? current.category
                                      : [...current.category, item.parentCategory],
                                    subcategory: {
                                      ...current.subcategory,
                                      [item.parentCategory]: getSelectedSubcategories(
                                        current.subcategory,
                                        item.parentCategory,
                                      ).includes(item.label)
                                        ? getSelectedSubcategories(
                                            current.subcategory,
                                            item.parentCategory,
                                          )
                                        : [
                                            ...getSelectedSubcategories(
                                              current.subcategory,
                                              item.parentCategory,
                                            ),
                                            item.label,
                                            ],
                                    },
                                  }));
                                  setCorrectionFilterKeyword("");
                                  setCorrectionFilterMode("");
                                  setCorrectionFilterPath([]);
                                  return;
                                }
                                setCorrectionFilterMode("category");
                                setCorrectionFilterPath([item.label]);
                                setSelectedCorrectionFilters((current) => ({
                                  ...current,
                                  category: current.category.includes(item.label)
                                    ? current.category
                                    : [...current.category, item.label],
                                  subcategory: {
                                    ...current.subcategory,
                                    [item.label]: current.subcategory?.[item.label] || [],
                                  },
                                }));
                                setCorrectionFilterKeyword("");
                                setCorrectionFilterMode("");
                                setCorrectionFilterPath([]);
                              }}
                            >
                              <span>{item.prefixedLabel}</span>
                              <span>{item.count}笔</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="correction-filter-placeholder">无匹配结果。</div>
                      )}
                    </div>
                  ) : (
                    <div className="correction-filter-placeholder">先选择商家、账户或分类，再继续筛选明细。</div>
                  )}
                  {hasActiveCorrectionFilters ? (
                    <div className="correction-filter-summary">
                      <span>合计金额</span>
                      <strong>{formatFilterAmount(filteredLedgerTotal)}</strong>
                    </div>
                  ) : null}
                </div>
              </div>
          ) : null}
          {!isCorrectionPanelOpen && !isLedgerFilterOpen && hasActiveCorrectionFilters ? (
            <div className="inline-correction-panel collapsed-filter-panel">
              <div className="simple-sheet-head inline-correction-head">
                <h3>筛选</h3>
                <div className="sheet-head-actions">
                  <button
                    className="sheet-close-button"
                    type="button"
                    onClick={() => onLedgerFilterChange?.(true)}
                    aria-label="展开"
                  >
                    +
                  </button>
                  <button className="sheet-close-button" type="button" onClick={clearCorrectionFilters} aria-label="清空筛选">
                    ×
                  </button>
                </div>
              </div>
            </div>
            ) : null}
          {!isLedgerFilterOpen ? <div ref={stickyMonthAnchorRef} className="ledger-sticky-month-anchor" /> : null}
          {isLedgerFilterOpen
            ? hasActiveCorrectionFilters
              ? <div className="ledger-filter-results">{renderLedgerDayGroups(filteredLedgerGroups)}</div>
              : (
                <div className="ledger-filter-results page-note">
                  先选择商家、账户、分类或输入关键词，再显示筛选结果。
                </div>
              )
            : ledgerScopeMode === "year"
              ? ledgerSections.map((yearSection) => {
                  const isYearCollapsed = collapsedLedgerSections[yearSection.key] ?? true;
                  return (
                    <section key={yearSection.key} className={`ledger-year-section${isYearCollapsed ? " is-collapsed" : ""}`}>
                      <button
                        className="ledger-year-toggle"
                        type="button"
                        onClick={() => toggleLedgerSection(yearSection.key)}
                        aria-expanded={!isYearCollapsed}
                      >
                        <div className="ledger-year-header">
                          <div className="ledger-year-label">
                            <strong>{yearSection.yearLabel}年</strong>
                            <span>{yearSection.months.length}个月 · {yearSection.rowCount}笔</span>
                          </div>
                          <div className="ledger-year-summary">
                            <strong className="ledger-year-balance">
                              {formatDisplayAmount(yearSection.balance.toFixed(2))}
                            </strong>
                            <div className="ledger-year-meta">
                              <span className="ledger-month-income">收入 {formatDisplayAmount(yearSection.income.toFixed(2))}</span>
                              <span className="ledger-month-expense">支出 {formatDisplayAmount(yearSection.expense.toFixed(2))}</span>
                            </div>
                          </div>
                          <span className="ledger-year-toggle-icon" aria-hidden="true">
                            {isYearCollapsed ? "⌄" : "⌃"}
                          </span>
                        </div>
                      </button>
                      {!isYearCollapsed ? (
                        <div className="ledger-year-months">
                          {yearSection.months.map((monthSection) => renderMonthSection(monthSection, true))}
                        </div>
                      ) : null}
                    </section>
                  );
                })
              : ledgerSections.map((monthSection) => renderMonthSection(monthSection))}
          {!filteredLedgerGroups.length ? (
            <div className="page-note" data-tone="success">
              当前筛选下没有流水。
            </div>
          ) : null}
        </article>
      </div>
    </section>
  );
}

export function CaptureView({
  isActive,
  captureDraft,
  captureOptions,
  captureTemplates,
  onCaptureDraftChange,
  activePicker,
  onPickerOpen,
  onPickerClose,
  onCategorySelect,
  onMerchantSelect,
  onAccountSelect,
  onTypeChange,
  onTemplateSelect,
  onTemplateUpdate,
  onTemplateDelete,
  onSubmit,
  saveMessage,
  billImportSource,
  meituanImportPreview,
  meituanImportSummary,
  meituanImportMessage,
  isMeituanImporting,
  onBillImportSourceChange,
  onMeituanImportFile,
  onMeituanImportCommit,
  onMeituanImportCurrentPageCommit,
  onMeituanPreviewPick,
  onCategoryCreate,
  onCategoryDelete,
}) {
  const meituanImportInputRef = useRef(null);
  const [isAutoBookkeepingOpen, setIsAutoBookkeepingOpen] = useState(false);
  const [isAssistOpen, setIsAssistOpen] = useState(false);
  const [captureSection, setCaptureSection] = useState(captureDraft.type || "expense");
  const [activeTemplateEditorId, setActiveTemplateEditorId] = useState("");
  const [templateEditorDraft, setTemplateEditorDraft] = useState(null);
  const billImportMeta =
    billImportSource === "wechat"
      ? {
          buttonLabel: "选择微信账单",
          accept: ".xlsx,.xlsm",
        }
      : billImportSource === "jd"
        ? {
            buttonLabel: "选择京东账单",
            accept: ".xlsx,.xlsm,.xls,.csv",
          }
      : {
          buttonLabel: "选择美团账单",
          accept: ".xlsx,.xlsm,.xls,.csv",
        };
  const categoryOptions = captureOptions.categoriesByType[captureDraft.type] || {
    recentCategoryOptions: [],
    groupedCategoryOptions: [],
  };
  const clearField = (field) => onCaptureDraftChange(field, "");
  const clearCategory = () => {
    onCaptureDraftChange("category", "");
    onCaptureDraftChange("subcategory", "");
    onCaptureDraftChange("categoryPath", "");
  };
  const autoBookkeepingEnabled = Boolean(captureDraft.autoBookkeepingEnabled);
  const autoBookkeepingCycle = captureDraft.autoBookkeepingCycle || "daily";
  const autoBookkeepingTime = captureDraft.autoBookkeepingTime || "09:00";
  const expenseTemplates = (captureTemplates || []).filter((template) => template.type !== "income");
  const incomeTemplates = (captureTemplates || []).filter((template) => template.type === "income");

  useEffect(() => {
    if (captureSection === "template") return;
    setCaptureSection(captureDraft.type || "expense");
  }, [captureDraft.type]);

  useEffect(() => {
    if (meituanImportPreview.length || meituanImportMessage) {
      setIsAssistOpen(true);
    }
  }, [meituanImportPreview.length, meituanImportMessage]);

  function openTemplateEditor(template) {
    setActiveTemplateEditorId(template.id);
    setTemplateEditorDraft({
      ...template,
      amount: formatCaptureAmount(String(template.amount || "")),
    });
  }

  function closeTemplateEditor() {
    setActiveTemplateEditorId("");
    setTemplateEditorDraft(null);
  }

  async function handleTemplateEditorSave() {
    if (!templateEditorDraft) return;
    const success = await onTemplateUpdate(templateEditorDraft.id, {
      ...templateEditorDraft,
      amount: String(templateEditorDraft.amount || "").replace(/,/g, ""),
    });
    if (success === false) return;
    closeTemplateEditor();
  }

  async function handleTemplateEditorDelete() {
    if (!templateEditorDraft) return;
    const success = await onTemplateDelete(templateEditorDraft.id);
    if (success === false) return;
    closeTemplateEditor();
  }

  const renderTemplateList = (title, templates) => (
    <div className="capture-template-group">
      <div className="capture-template-group-title">{title}</div>
      {templates.length ? (
        <div className="capture-template-list capture-template-list-separated">
          {templates.map((template) => {
            const Icon = getCategoryIconComponent({
              category: template.category || "",
              subcategory: template.subcategory || "",
            });
            const tone = getCategoryTone({
              category: template.category || "",
              subcategory: template.subcategory || "",
            });
            return (
              <div key={template.id} className="capture-template-row">
                <button className="capture-template-main" type="button" onClick={() => openTemplateEditor(template)}>
                  <div className={`capture-template-icon tone-${tone}`}>
                    <Icon size={16} strokeWidth={2} />
                  </div>
                  <div className="capture-template-body">
                    <div className="capture-template-top">
                      <strong>{template.merchant || template.subcategory || template.category || "未命名模板"}</strong>
                      <div className="capture-template-amount">{formatDisplayAmount(template.amount)}</div>
                    </div>
                    <p className="capture-template-meta">{template.note || "模板"}</p>
                    <p className="capture-template-meta muted">
                      {[template.account, template.financialAccount].filter(Boolean).join(" · ") || "未补充账户"}
                    </p>
                    <p className="capture-template-meta muted">
                      {[
                        "自动入账",
                        AUTO_BOOKKEEPING_CYCLE_LABELS[template.autoBookkeepingCycle] || template.autoBookkeepingCycle,
                        template.autoBookkeepingTime,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </button>
                <button
                  className="capture-template-use"
                  type="button"
                  onClick={() => {
                    setCaptureSection(template.type === "income" ? "income" : "expense");
                    onTemplateSelect(template);
                  }}
                >
                  记一笔
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="page-note">还没有模板。</div>
      )}
    </div>
  );

  return (
    <section className={`mobile-view${isActive ? " is-active" : ""}`}>
      <div className="card-stack">
        <article className="mobile-card hero-capture-card">
          <div className="capture-sticky-head">
            <div className="section-head">
              <div>
                <p className="eyebrow">手动记账</p>
                <h2>录入一笔</h2>
              </div>
            </div>
            <div className="capture-type-switch" aria-label="收支方向">
              <button
                className={`switch-chip${captureSection === "expense" ? " is-active" : ""}`}
                type="button"
                onClick={() => {
                  setCaptureSection("expense");
                  onTypeChange("expense");
                }}
              >
                支出
              </button>
              <button
                className={`switch-chip${captureSection === "income" ? " is-active" : ""}`}
                type="button"
                onClick={() => {
                  setCaptureSection("income");
                  onTypeChange("income");
                }}
              >
                收入
              </button>
              <button
                className={`switch-chip${captureSection === "template" ? " is-active" : ""}`}
                type="button"
                onClick={() => setCaptureSection("template")}
              >
                模板
              </button>
            </div>
          </div>
          {captureSection === "template" ? (
            <div className="capture-template-panel capture-template-page">
              {activeTemplateEditorId && templateEditorDraft ? (
                <div className="capture-template-editor">
                  <div className="simple-sheet-head capture-template-editor-head">
                    <div>
                      <p className="eyebrow">模板设置</p>
                      <h3>{templateEditorDraft.merchant || templateEditorDraft.subcategory || templateEditorDraft.category || "编辑模板"}</h3>
                    </div>
                    <button className="sheet-close-button" type="button" onClick={closeTemplateEditor} aria-label="返回模板列表">
                      ←
                    </button>
                  </div>
                  <div className="capture-type-switch" aria-label="模板类型">
                    <button
                      className={`switch-chip${templateEditorDraft.type === "expense" ? " is-active" : ""}`}
                      type="button"
                      onClick={() => setTemplateEditorDraft((current) => ({ ...current, type: "expense" }))}
                    >
                      支出
                    </button>
                    <button
                      className={`switch-chip${templateEditorDraft.type === "income" ? " is-active" : ""}`}
                      type="button"
                      onClick={() => setTemplateEditorDraft((current) => ({ ...current, type: "income" }))}
                    >
                      收入
                    </button>
                  </div>
                  <div className="capture-amount-card capture-template-editor-amount">
                    <div className="capture-amount-label">金额</div>
                    <div className="capture-amount-input-wrap">
                      <span className="capture-amount-prefix">￥</span>
                      <input
                        className="capture-amount-input"
                        inputMode="text"
                        value={templateEditorDraft.amount}
                        onChange={(event) =>
                          setTemplateEditorDraft((current) => ({
                            ...current,
                            amount: formatCaptureAmount(event.target.value),
                          }))
                        }
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <div className="capture-form capture-template-editor-form">
                    <label className="capture-field">
                      <span>商家</span>
                      <div className="capture-field-control">
                        <input
                          className="capture-input"
                          value={templateEditorDraft.merchant || ""}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              merchant: event.target.value,
                            }))
                          }
                          placeholder="可留空"
                        />
                      </div>
                    </label>
                    <label className="capture-field">
                      <span>账户</span>
                      <div className="capture-field-control">
                        <input
                          className="capture-input"
                          value={templateEditorDraft.account || ""}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              account: event.target.value,
                            }))
                          }
                          placeholder="可留空"
                        />
                      </div>
                    </label>
                    <label className="capture-field">
                      <span>金融账户</span>
                      <div className="capture-field-control">
                        <input
                          className="capture-input"
                          value={templateEditorDraft.financialAccount || ""}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              financialAccount: event.target.value,
                            }))
                          }
                          placeholder="可留空"
                        />
                      </div>
                    </label>
                    <label className="capture-field">
                      <span>主分类</span>
                      <div className="capture-field-control">
                        <input
                          className="capture-input"
                          value={templateEditorDraft.category || ""}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              category: event.target.value,
                            }))
                          }
                          placeholder="可留空"
                        />
                      </div>
                    </label>
                    <label className="capture-field">
                      <span>子分类</span>
                      <div className="capture-field-control">
                        <input
                          className="capture-input"
                          value={templateEditorDraft.subcategory || ""}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              subcategory: event.target.value,
                            }))
                          }
                          placeholder="可留空"
                        />
                      </div>
                    </label>
                    <label className="capture-field">
                      <span>周期</span>
                      <div className="capture-field-control">
                        <select
                          className="capture-input capture-select"
                          value={templateEditorDraft.autoBookkeepingCycle || "daily"}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              autoBookkeepingCycle: event.target.value,
                            }))
                          }
                        >
                          {Object.entries(AUTO_BOOKKEEPING_CYCLE_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </label>
                    <label className="capture-field">
                      <span>时间</span>
                      <div className="capture-field-control">
                        <input
                          className="capture-input"
                          type="time"
                          value={templateEditorDraft.autoBookkeepingTime || "09:00"}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              autoBookkeepingTime: event.target.value,
                            }))
                          }
                        />
                      </div>
                    </label>
                    <label className="capture-field capture-field-wide">
                      <span>备注</span>
                      <div className="capture-field-control">
                        <input
                          className="capture-input"
                          value={templateEditorDraft.note || ""}
                          onChange={(event) =>
                            setTemplateEditorDraft((current) => ({
                              ...current,
                              note: event.target.value,
                            }))
                          }
                          placeholder="可留空"
                        />
                      </div>
                    </label>
                  </div>
                  {saveMessage ? <div className="page-note" data-tone="success">{saveMessage}</div> : null}
                  <div className="capture-actions stacked-actions capture-template-editor-actions">
                    <button className="action-button" type="button" onClick={handleTemplateEditorSave}>
                      保存模板
                    </button>
                    <button className="action-button danger-button" type="button" onClick={handleTemplateEditorDelete}>
                      删除模板
                    </button>
                    <button className="action-button secondary-button" type="button" onClick={closeTemplateEditor}>
                      返回
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {saveMessage ? <div className="page-note" data-tone="success">{saveMessage}</div> : null}
                  {renderTemplateList("支出模板", expenseTemplates)}
                  {renderTemplateList("收入模板", incomeTemplates)}
                </>
              )}
            </div>
          ) : (
            <>
              <div className="capture-amount-card">
                <div className="capture-amount-label">金额</div>
                <div className="capture-amount-input-wrap">
                  <span className="capture-amount-prefix">￥</span>
                  <input
                    className="capture-amount-input"
                    inputMode="text"
                    value={captureDraft.amount}
                    onChange={(event) => onCaptureDraftChange("amount", formatCaptureAmount(event.target.value))}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="capture-form">
            <label className="capture-field">
              <span>商家</span>
              <div className="capture-field-control">
                <button className="capture-picker" type="button" onClick={() => onPickerOpen("merchant")}>
                  <span>{captureDraft.merchant || "选择商家"}</span>
                  <b>›</b>
                </button>
                {captureDraft.merchant ? (
                  <button className="capture-clear-button" type="button" onClick={() => clearField("merchant")} aria-label="清空商家">
                    ×
                  </button>
                ) : null}
              </div>
            </label>
            <label className="capture-field">
              <span>账户</span>
              <div className="capture-field-control">
                <button className="capture-picker" type="button" onClick={() => onPickerOpen("account")}>
                  <span>{captureDraft.account || "选择账户"}</span>
                  <b>›</b>
                </button>
                {captureDraft.account ? (
                  <button className="capture-clear-button" type="button" onClick={() => clearField("account")} aria-label="清空账户">
                    ×
                  </button>
                ) : null}
              </div>
            </label>
            <label className="capture-field">
              <span>金融账户</span>
              <div className="capture-field-control">
                <input
                  className="capture-input"
                  value={captureDraft.financialAccount || ""}
                  onChange={(event) => onCaptureDraftChange("financialAccount", event.target.value)}
                  placeholder="可留空"
                />
                {captureDraft.financialAccount ? (
                  <button
                    className="capture-clear-button"
                    type="button"
                    onClick={() => clearField("financialAccount")}
                    aria-label="清空金融账户"
                  >
                    ×
                  </button>
                ) : null}
              </div>
            </label>
            <label className="capture-field">
              <span>分类</span>
              <div className="capture-field-control">
                <button className="capture-picker" type="button" onClick={() => onPickerOpen("category")}>
                  <span>{captureDraft.categoryPath || "选择分类"}</span>
                  <b>›</b>
                </button>
                {captureDraft.categoryPath ? (
                  <button className="capture-clear-button" type="button" onClick={clearCategory} aria-label="清空分类">
                    ×
                  </button>
                ) : null}
              </div>
            </label>
            <label className="capture-field capture-field-wide">
              <span>时间</span>
              <div className="capture-field-control">
                <div className="capture-native-datetime">
                  <span>{captureDraft.datetime ? formatDatetimeLabel(captureDraft.datetime) : "选择时间"}</span>
                  <input
                    className="capture-native-datetime-input"
                    type="datetime-local"
                    value={captureDraft.datetime}
                    onChange={(event) => onCaptureDraftChange("datetime", event.target.value)}
                  />
                </div>
                {captureDraft.datetime ? (
                  <button className="capture-clear-button" type="button" onClick={() => clearField("datetime")} aria-label="清空时间">
                    ×
                  </button>
                ) : null}
              </div>
            </label>
            <label className="capture-field capture-field-wide">
              <span>备注</span>
              <div className="capture-field-control">
                <input
                  className="capture-input"
                  value={captureDraft.note || ""}
                  onChange={(event) => onCaptureDraftChange("note", event.target.value)}
                  placeholder="..."
                />
                {captureDraft.note ? (
                  <button className="capture-clear-button" type="button" onClick={() => clearField("note")} aria-label="清空备注">
                    ×
                  </button>
                ) : null}
              </div>
            </label>
            <div className="capture-field capture-field-wide capture-field-stack">
              <span>自动记账</span>
              <div className="capture-field-control">
                <button className="capture-picker" type="button" onClick={() => setIsAutoBookkeepingOpen((current) => !current)}>
                  <span>{autoBookkeepingEnabled ? "已开启" : "已关闭"}</span>
                  <b>{isAutoBookkeepingOpen ? "⌃" : "›"}</b>
                </button>
              </div>
              {isAutoBookkeepingOpen ? (
                <div className="capture-auto-panel">
                  <label className="capture-auto-row">
                    <span>关闭</span>
                    <button
                      className={`capture-switch${autoBookkeepingEnabled ? " is-active" : ""}`}
                      type="button"
                      aria-pressed={autoBookkeepingEnabled}
                      onClick={() => onCaptureDraftChange("autoBookkeepingEnabled", !autoBookkeepingEnabled)}
                    >
                      <i></i>
                    </button>
                  </label>
                  <label className="capture-auto-row">
                    <span>周期</span>
                    <select
                      className="capture-inline-select"
                      value={autoBookkeepingCycle}
                      onChange={(event) => onCaptureDraftChange("autoBookkeepingCycle", event.target.value)}
                      disabled={!autoBookkeepingEnabled}
                    >
                      <option value="daily">每天一次</option>
                      <option value="workday">工作日</option>
                      <option value="weekly">每周一次</option>
                      <option value="monthly">每月一次</option>
                      <option value="quarterly">每季度一次</option>
                      <option value="halfYearly">每半年一次</option>
                      <option value="yearly">每年一次</option>
                    </select>
                  </label>
                  <label className="capture-auto-row">
                    <span>时间</span>
                    <input
                      className="capture-inline-time"
                      type="time"
                      value={autoBookkeepingTime}
                      onChange={(event) => onCaptureDraftChange("autoBookkeepingTime", event.target.value)}
                      disabled={!autoBookkeepingEnabled}
                    />
                  </label>
                </div>
              ) : null}
            </div>
              </div>
              {saveMessage ? <div className="page-note" data-tone="success">{saveMessage}</div> : null}
                <div id="capture-confirm-anchor" className="capture-actions stacked-actions">
                  <button className="action-button" type="button" onClick={onSubmit}>
                    确认入账
                  </button>
              </div>
            </>
          )}
        </article>
        {captureSection !== "template" ? (
          <article className="mobile-card capture-assist-card">
              <div className="capture-assist-shell">
                <button
                  className="capture-assist-toggle"
                  type="button"
                  onClick={() => setIsAssistOpen((current) => !current)}
                  aria-expanded={isAssistOpen}
                >
                  <div className="capture-assist-title">
                    <p className="eyebrow">辅助录入</p>
                    <strong>账单导入</strong>
                  </div>
                  <b className={`capture-assist-chevron${isAssistOpen ? " is-open" : ""}`}>⌄</b>
                </button>
                {isAssistOpen ? (
                  <div className="capture-assist-content">
                    <div className="import-panel">
                      <div className="section-head compact-section-head">
                        <div>
                          <p className="eyebrow">账单导入</p>
                        </div>
                        {meituanImportSummary ? (
                          <span className="import-summary-chip">
                            {meituanImportSummary.newCount}/{meituanImportSummary.total} 可导入
                          </span>
                        ) : null}
                      </div>
                      <div className="import-panel-actions">
                        <select
                          className="import-source-select"
                          value={billImportSource}
                          onChange={(event) => onBillImportSourceChange(event.target.value)}
                        >
                          <option value="meituan">美团账单</option>
                          <option value="wechat">微信账单</option>
                          <option value="jd">京东账单</option>
                        </select>
                        <input
                          ref={meituanImportInputRef}
                          className="import-upload-input"
                          type="file"
                          accept={billImportMeta.accept}
                          onChange={(event) => {
                            onMeituanImportFile(event.target.files?.[0] || null);
                            event.target.value = "";
                          }}
                        />
                        <button
                          className="action-button secondary-button import-upload-button"
                          type="button"
                          onClick={() => meituanImportInputRef.current?.click()}
                        >
                          {isMeituanImporting ? "解析中…" : billImportMeta.buttonLabel}
                        </button>
                        {(() => {
                          const currentPageHasNew = meituanImportPreview
                            .slice(0, 8)
                            .some((item) => item.duplicate_status === "new");
                          const hasAnyNew = Boolean(meituanImportSummary?.newCount);
                          const hasImportedPreview = meituanImportPreview.length > 0;
                          return (
                            <>
                              {hasImportedPreview ? (
                                <button
                                  className="action-button"
                                  type="button"
                                  onClick={onMeituanImportCurrentPageCommit}
                                  disabled={isMeituanImporting || !currentPageHasNew}
                                >
                                  {isMeituanImporting ? "导入中…" : currentPageHasNew ? "确认当前页新流水" : "本页无新流水"}
                                </button>
                              ) : null}
                              {hasImportedPreview ? (
                                <button
                                  className="action-button"
                                  type="button"
                                  onClick={() => onMeituanImportCommit()}
                                  disabled={isMeituanImporting || !hasAnyNew}
                                >
                                  {isMeituanImporting ? "导入中…" : hasAnyNew ? "导入全部新流水" : "无新流水可导入"}
                                </button>
                              ) : null}
                            </>
                          );
                        })()}
                      </div>
                      {meituanImportMessage ? (
                        <div className="page-note" data-tone={meituanImportPreview.length ? "success" : "default"}>
                          {meituanImportMessage}
                        </div>
                      ) : null}
                      {meituanImportPreview.length ? (
                        <div className="import-preview-list">
                          {meituanImportPreview.slice(0, 8).map((item) => (
                            <article
                              key={item.import_id}
                              className={`import-preview-card is-${item.duplicate_status}`}
                              role="button"
                              tabIndex={0}
                              onClick={() => onMeituanPreviewPick(item)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  onMeituanPreviewPick(item);
                                }
                              }}
                            >
                              <div className="import-preview-row">
                                <strong>{item.merchant || "未识别商家"}</strong>
                                <span>{formatDisplayAmount(item.type === "income" ? `+${item.amount}` : `-${item.amount}`)}</span>
                              </div>
                              <p>
                                {item.datetime.replace("T", " ")} · {item.account || "未识别账户"}
                                {item.financialAccount ? ` · ${item.financialAccount}` : ""}
                              </p>
                              <p>
                                {item.category && item.subcategory
                                  ? `${item.category} / ${item.subcategory}`
                                  : "未命中历史分类，将作为待校正流水导入"}
                              </p>
                              <b>
                                {item.duplicate_status === "new"
                                  ? "新流水"
                                  : item.duplicate_status === "duplicate"
                                    ? "疑似重复"
                                    : "建议核对"}
                              </b>
                              {item.duplicate_reason ? <p>{item.duplicate_reason}</p> : null}
                              {item.matched_row ? <p>匹配现有：{item.matched_row}</p> : null}
                            </article>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
          </article>
        ) : null}
      </div>
      {activePicker === "category" ? (
        <CategoryPickerSheet
          options={categoryOptions}
          selectedPath={captureDraft.categoryPath}
          flowLabel={captureDraft.type === "income" ? "收入" : "支出"}
          onSelect={onCategorySelect}
          onCreate={(item) => onCategoryCreate(captureDraft.type, item)}
          onDelete={(path) => onCategoryDelete(captureDraft.type, path)}
          onClose={onPickerClose}
        />
      ) : null}
      {activePicker === "merchant" ? (
        <MerchantPickerSheet
          title="选择商家"
          options={captureOptions.merchants}
          keyword={captureDraft.merchant}
          selectedValue={captureDraft.merchant}
          onSelect={onMerchantSelect}
          onClose={onPickerClose}
        />
      ) : null}
      {activePicker === "account" ? (
        <OptionListSheet
          title="选择账户"
          options={captureOptions.accounts}
          selectedValue={captureDraft.account}
          onSelect={onAccountSelect}
          onClose={onPickerClose}
        />
      ) : null}
    </section>
  );
}
