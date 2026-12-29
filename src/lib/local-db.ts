import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";

type RecordRow = Record<string, unknown>;

type ModelName =
  | "trip"
  | "tripPlan"
  | "countryStage"
  | "itineraryStop"
  | "itineraryDay"
  | "dayActivity"
  | "flight"
  | "transitLeg"
  | "todoTask"
  | "bookingLink"
  | "riskAndPlanB"
  | "budgetItem"
  | "budgetScenarioToggle"
  | "tripNote"
  | "gearItem"
  | "gearExclusion"
  | "mapPin"
  | "mapRouteLeg"
  | "weatherSegment"
  | "wishlistItem"
  | "flexDayAllocation";

const MODEL_NAMES: readonly ModelName[] = [
  "trip",
  "tripPlan",
  "countryStage",
  "itineraryStop",
  "itineraryDay",
  "dayActivity",
  "flight",
  "transitLeg",
  "todoTask",
  "bookingLink",
  "riskAndPlanB",
  "budgetItem",
  "budgetScenarioToggle",
  "tripNote",
  "gearItem",
  "gearExclusion",
  "mapPin",
  "mapRouteLeg",
  "weatherSegment",
  "wishlistItem",
  "flexDayAllocation",
] as const;

type StoreData = Record<ModelName, RecordRow[]>;

interface RelationDef {
  target: ModelName;
  type: "one" | "many";
  /** For `one`: FK field on source. For `many`: FK field on target. */
  foreignKey: string;
}

const RELATIONS: Record<ModelName, Record<string, RelationDef>> = {
  trip: {
    plans: { target: "tripPlan", type: "many", foreignKey: "tripId" },
    stages: { target: "countryStage", type: "many", foreignKey: "tripId" },
    stops: { target: "itineraryStop", type: "many", foreignKey: "tripId" },
    days: { target: "itineraryDay", type: "many", foreignKey: "tripId" },
    flights: { target: "flight", type: "many", foreignKey: "tripId" },
    transitLegs: { target: "transitLeg", type: "many", foreignKey: "tripId" },
    todoTasks: { target: "todoTask", type: "many", foreignKey: "tripId" },
    bookingLinks: { target: "bookingLink", type: "many", foreignKey: "tripId" },
    risks: { target: "riskAndPlanB", type: "many", foreignKey: "tripId" },
    budgetItems: { target: "budgetItem", type: "many", foreignKey: "tripId" },
    scenarioToggles: { target: "budgetScenarioToggle", type: "many", foreignKey: "tripId" },
    tripNotes: { target: "tripNote", type: "many", foreignKey: "tripId" },
    gearItems: { target: "gearItem", type: "many", foreignKey: "tripId" },
    gearExclusions: { target: "gearExclusion", type: "many", foreignKey: "tripId" },
    mapPins: { target: "mapPin", type: "many", foreignKey: "tripId" },
    mapRouteLegs: { target: "mapRouteLeg", type: "many", foreignKey: "tripId" },
    weatherSegments: { target: "weatherSegment", type: "many", foreignKey: "tripId" },
    wishlistItems: { target: "wishlistItem", type: "many", foreignKey: "tripId" },
    flexAllocations: { target: "flexDayAllocation", type: "many", foreignKey: "tripId" },
  },
  tripPlan: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  countryStage: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    stops: { target: "itineraryStop", type: "many", foreignKey: "stageId" },
    bookingLinks: { target: "bookingLink", type: "many", foreignKey: "stageId" },
    risks: { target: "riskAndPlanB", type: "many", foreignKey: "stageId" },
  },
  itineraryStop: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    stage: { target: "countryStage", type: "one", foreignKey: "stageId" },
    days: { target: "itineraryDay", type: "many", foreignKey: "stopId" },
    todoTasks: { target: "todoTask", type: "many", foreignKey: "stopId" },
    budgetItems: { target: "budgetItem", type: "many", foreignKey: "stopId" },
  },
  itineraryDay: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    stop: { target: "itineraryStop", type: "one", foreignKey: "stopId" },
    activities: { target: "dayActivity", type: "many", foreignKey: "dayId" },
  },
  dayActivity: {
    day: { target: "itineraryDay", type: "one", foreignKey: "dayId" },
  },
  flight: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    todoTasks: { target: "todoTask", type: "many", foreignKey: "flightId" },
    budgetItems: { target: "budgetItem", type: "many", foreignKey: "flightId" },
  },
  transitLeg: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  todoTask: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    stop: { target: "itineraryStop", type: "one", foreignKey: "stopId" },
    flight: { target: "flight", type: "one", foreignKey: "flightId" },
  },
  bookingLink: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    stage: { target: "countryStage", type: "one", foreignKey: "stageId" },
  },
  riskAndPlanB: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    stage: { target: "countryStage", type: "one", foreignKey: "stageId" },
  },
  budgetItem: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
    stop: { target: "itineraryStop", type: "one", foreignKey: "stopId" },
    flight: { target: "flight", type: "one", foreignKey: "flightId" },
  },
  budgetScenarioToggle: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  tripNote: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  gearItem: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  gearExclusion: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  mapPin: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  mapRouteLeg: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  weatherSegment: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  wishlistItem: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
  flexDayAllocation: {
    trip: { target: "trip", type: "one", foreignKey: "tripId" },
  },
};

const CASCADE_RULES: Partial<
  Record<ModelName, Array<{ target: ModelName; foreignKey: string; action: "cascade" | "setNull" }>>
> = {
  trip: MODEL_NAMES.filter((m) => m !== "trip" && m !== "dayActivity").map((target) => ({
    target,
    foreignKey: "tripId",
    action: "cascade" as const,
  })),
  countryStage: [
    { target: "itineraryStop", foreignKey: "stageId", action: "cascade" },
    { target: "bookingLink", foreignKey: "stageId", action: "setNull" },
    { target: "riskAndPlanB", foreignKey: "stageId", action: "setNull" },
  ],
  itineraryStop: [
    { target: "itineraryDay", foreignKey: "stopId", action: "cascade" },
    { target: "todoTask", foreignKey: "stopId", action: "setNull" },
    { target: "budgetItem", foreignKey: "stopId", action: "setNull" },
  ],
  itineraryDay: [{ target: "dayActivity", foreignKey: "dayId", action: "cascade" }],
  flight: [
    { target: "todoTask", foreignKey: "flightId", action: "setNull" },
    { target: "budgetItem", foreignKey: "flightId", action: "setNull" },
  ],
};

const MODEL_DEFAULTS: Record<ModelName, RecordRow> = {
  trip: {
    coverImage: "/images/destinations/komodo-rinjani.png",
    homeCurrency: "EUR",
    isActive: false,
    isSeeded: false,
    notes: null,
  },
  tripPlan: {
    isActive: false,
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  countryStage: {
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  itineraryStop: {
    plan73Note: null,
    isBundledNight: false,
    isOptional: false,
    lat: null,
    lng: null,
    imageUrl: null,
    bookingStatus: "UNBOOKED",
    bookedHostelName: null,
    bookedAddress: null,
    bookedConfirmation: null,
    bookedPriceEur: null,
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  itineraryDay: {
    holidayOrClosure: null,
    isTransitDay: false,
    isBufferDay: false,
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  dayActivity: {
    timeSlot: null,
    localCostAmount: null,
    localCurrency: null,
    eurCost: null,
    operationalWarning: null,
    holidayClosureTag: null,
    bookingUrl: null,
    imageUrl: null,
    isCompleted: false,
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  flight: {
    flightNumber: null,
    baggageTrapWarning: null,
    transitRiskNote: null,
    bookingUrl: null,
    bookingStatus: "RESEARCHING",
    pnrCode: null,
    bookedPriceEur: null,
    isRecommended: false,
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Audit.docx",
    notes: null,
    isUserCreated: false,
  },
  transitLeg: {
    bookingUrl: null,
    criticalWarning: null,
    bookingStatus: "UNBOOKED",
    pnrCode: null,
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  todoTask: {
    dueDate: null,
    priority: "MEDIUM",
    status: "TODO",
    linkedUrl: null,
    bookingRef: null,
    stopId: null,
    flightId: null,
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  bookingLink: {
    countryCode: null,
    stageId: null,
    isOfficialGov: false,
    scamWarning: null,
    sourceDoc: "Audit.docx",
    notes: null,
    isUserCreated: false,
  },
  riskAndPlanB: {
    status: "MONITORING",
    countryCode: null,
    stageId: null,
    planBDeltaEur: 0,
    liveCheckUrl: null,
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Audit.docx",
    notes: null,
    isUserCreated: false,
  },
  budgetItem: {
    countryCode: null,
    localAmount: null,
    localCurrency: null,
    actualPaidEur: null,
    actualLocalAmount: null,
    actualLocalCurrency: null,
    isPaid: false,
    stopId: null,
    flightId: null,
    verificationStatus: "VERIFIED_IN_DOC",
    sourceDoc: "Audit.docx",
    notes: null,
    isUserCreated: false,
  },
  budgetScenarioToggle: {
    minDeltaEur: null,
    maxDeltaEur: null,
    isEnabled: false,
    sourceDoc: "Audit.docx",
    notes: null,
    isUserCreated: false,
  },
  tripNote: {
    tagsJson: "[]",
    entityType: null,
    entityId: null,
    isPinned: false,
    sourceDoc: "Both",
    notes: null,
    isUserCreated: false,
  },
  gearItem: {
    status: "TO_BUY",
    selectedTier: "BUDGET",
    quantity: 1,
    wornOnTransit: false,
    actualPaidEur: null,
    includedInMainBudget: false,
    isEssential: true,
    retailerName: null,
    purchaseUrl: null,
    altPurchaseUrl: null,
    linkStatus: "RETAILER_SEARCH_LINK",
    imageUrl: null,
    tripTags: "[]",
    notes: null,
    isUserCreated: false,
  },
  gearExclusion: {},
  mapPin: {
    countryCode: null,
    styleKey: "pin",
    priceTier: "NONE",
    priceLabel: null,
    estimatedEur: null,
    isOffRoute: false,
    isOptional: false,
    status: "PLANNED",
    notes: null,
    isUserCreated: false,
  },
  mapRouteLeg: {
    width: 3.5,
  },
  weatherSegment: {
    countryCode: null,
    dawnNote: null,
    isCheckpoint: false,
    checkpointAction: null,
  },
  wishlistItem: {
    productUrl: null,
    specNote: null,
    status: "AVAILABLE",
    claimedBy: null,
    notes: null,
    isUserCreated: false,
  },
  flexDayAllocation: {
    isSelected: false,
    mapPinSlug: null,
    notes: null,
    isUserCreated: false,
  },
};

interface CacheEntry {
  store: StoreData;
  mtimeMs: number;
}

const globalForLocalDb = globalThis as unknown as {
  __localTripDbCache?: Map<string, CacheEntry>;
};

function getCacheMap(): Map<string, CacheEntry> {
  if (!globalForLocalDb.__localTripDbCache) {
    globalForLocalDb.__localTripDbCache = new Map<string, CacheEntry>();
  }
  return globalForLocalDb.__localTripDbCache;
}

/**
 * Clears the in-memory JSON store cache (used in persistence tests to simulate an app restart).
 */
export function resetLocalDbCache(): void {
  getCacheMap().clear();
}

function createEmptyStore(): StoreData {
  const store = {} as StoreData;
  for (const name of MODEL_NAMES) {
    store[name] = [];
  }
  return store;
}

function resolveStorePath(explicitPath?: string): string {
  if (explicitPath) return path.resolve(explicitPath);
  if (process.env.LOCAL_STORE_PATH) return path.resolve(process.env.LOCAL_STORE_PATH);

  const bundledPath = path.join(process.cwd(), "data", "trip-store.json");
  if (process.env.VERCEL === "1") {
    const tmpPath = path.join("/tmp", "trip-store.json");
    if (!fs.existsSync(tmpPath) && fs.existsSync(bundledPath)) {
      fs.copyFileSync(bundledPath, tmpPath);
    }
    return tmpPath;
  }
  return bundledPath;
}

function generateCuid(): string {
  const rand = crypto.randomBytes(8).toString("hex");
  return `cl${Date.now().toString(36)}${rand}`;
}

function isPlainObject(val: unknown): val is RecordRow {
  return typeof val === "object" && val !== null && !Array.isArray(val) && !(val instanceof Date);
}

function cloneRow(row: RecordRow): RecordRow {
  const copy: RecordRow = { ...row };
  if (typeof copy.createdAt === "string") copy.createdAt = new Date(copy.createdAt);
  if (typeof copy.updatedAt === "string") copy.updatedAt = new Date(copy.updatedAt);
  return copy;
}

function serializeValue(val: unknown): unknown {
  if (val instanceof Date) return val.toISOString();
  return val;
}

function matchesWhere(row: RecordRow, where?: RecordRow): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === "AND" && Array.isArray(cond)) {
      if (!cond.every((c) => matchesWhere(row, isPlainObject(c) ? c : undefined))) return false;
      continue;
    }
    if (key === "OR" && Array.isArray(cond)) {
      if (!cond.some((c) => matchesWhere(row, isPlainObject(c) ? c : undefined))) return false;
      continue;
    }
    if (key === "NOT") {
      if (isPlainObject(cond) && matchesWhere(row, cond)) return false;
      continue;
    }
    if ((key === "tripId_date" || key === "tripId_dayNumber") && isPlainObject(cond)) {
      if (!matchesWhere(row, cond)) return false;
      continue;
    }

    const rowVal = row[key];
    if (cond === null) {
      if (rowVal !== null && rowVal !== undefined) return false;
      continue;
    }
    if (isPlainObject(cond)) {
      if ("in" in cond && Array.isArray(cond.in)) {
        if (!cond.in.includes(rowVal)) return false;
      }
      if ("not" in cond) {
        if (cond.not === null) {
          if (rowVal === null || rowVal === undefined) return false;
        } else if (rowVal === cond.not) {
          return false;
        }
      }
      if ("equals" in cond) {
        if (rowVal !== cond.equals) return false;
      }
      if ("contains" in cond && typeof cond.contains === "string") {
        if (typeof rowVal !== "string" || !rowVal.toLowerCase().includes(cond.contains.toLowerCase())) {
          return false;
        }
      }
      continue;
    }
    if (rowVal !== cond) return false;
  }
  return true;
}

function compareValues(a: unknown, b: unknown, dir: "asc" | "desc"): number {
  const aNull = a === null || a === undefined;
  const bNull = b === null || b === undefined;
  if (aNull && bNull) return 0;
  if (aNull) return 1;
  if (bNull) return -1;

  let cmp = 0;
  if (typeof a === "number" && typeof b === "number") {
    cmp = a - b;
  } else if (typeof a === "boolean" && typeof b === "boolean") {
    cmp = a === b ? 0 : a ? 1 : -1;
  } else {
    cmp = String(a).localeCompare(String(b));
  }
  return dir === "desc" ? -cmp : cmp;
}

function sortRows(rows: RecordRow[], orderBy?: unknown): RecordRow[] {
  if (!orderBy) return rows;
  const specs: RecordRow[] = Array.isArray(orderBy)
    ? orderBy.filter(isPlainObject)
    : isPlainObject(orderBy)
      ? [orderBy]
      : [];
  if (specs.length === 0) return rows;

  return [...rows].sort((a, b) => {
    for (const spec of specs) {
      for (const [field, rawDir] of Object.entries(spec)) {
        const dir: "asc" | "desc" = rawDir === "desc" ? "desc" : "asc";
        const cmp = compareValues(a[field], b[field], dir);
        if (cmp !== 0) return cmp;
      }
    }
    return 0;
  });
}

function cascadeDelete(store: StoreData, model: ModelName, id: unknown): void {
  const rules = CASCADE_RULES[model];
  if (!rules || id === undefined || id === null) return;

  for (const rule of rules) {
    if (rule.action === "setNull") {
      for (const row of store[rule.target]) {
        if (row[rule.foreignKey] === id) {
          row[rule.foreignKey] = null;
        }
      }
    } else {
      const toRemove = store[rule.target].filter((r) => r[rule.foreignKey] === id);
      if (toRemove.length > 0) {
        store[rule.target] = store[rule.target].filter((r) => r[rule.foreignKey] !== id);
        for (const removed of toRemove) {
          cascadeDelete(store, rule.target, removed.id);
        }
      }
    }
  }
}

interface QueryArgs {
  where?: RecordRow;
  orderBy?: unknown;
  include?: RecordRow;
  select?: RecordRow;
  data?: RecordRow | RecordRow[];
  create?: RecordRow;
  update?: RecordRow;
  take?: number;
  skip?: number;
  _max?: RecordRow;
  skipDuplicates?: boolean;
}

/**
 * Creates a PrismaClient-compatible, zero-database local JSON file store backed by
 * `data/trip-store.json` (with in-memory mtime caching and atomic writes).
 */
export function createLocalDbClient(explicitPath?: string): PrismaClient {
  const filePath = resolveStorePath(explicitPath);
  let txDepth = 0;

  function loadStore(): StoreData {
    const cache = getCacheMap();
    const exists = fs.existsSync(filePath);
    if (!exists) {
      const empty = createEmptyStore();
      if (txDepth === 0) {
        cache.set(filePath, { store: empty, mtimeMs: -1 });
      }
      return empty;
    }

    const stat = fs.statSync(filePath);
    const cached = cache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      return cached.store;
    }

    try {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed: unknown = JSON.parse(raw);
      const store = createEmptyStore();
      if (isPlainObject(parsed)) {
        for (const name of MODEL_NAMES) {
          const arr = parsed[name];
          if (Array.isArray(arr)) {
            store[name] = arr.filter(isPlainObject);
          }
        }
      }
      cache.set(filePath, { store, mtimeMs: stat.mtimeMs });
      return store;
    } catch (error: unknown) {
      console.error(`Failed to read local store at ${filePath}:`, error);
      throw error;
    }
  }

  function flushStore(store: StoreData): void {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store), "utf8");
    fs.renameSync(tmpPath, filePath);
    const stat = fs.statSync(filePath);
    getCacheMap().set(filePath, { store, mtimeMs: stat.mtimeMs });
  }

  function persistIfOutsideTx(store: StoreData): void {
    if (txDepth === 0) {
      flushStore(store);
    }
  }

  function materializeRow(
    store: StoreData,
    model: ModelName,
    row: RecordRow,
    include?: RecordRow,
    select?: RecordRow,
  ): RecordRow {
    if (select) {
      const out: RecordRow = {};
      for (const [key, spec] of Object.entries(select)) {
        if (!spec) continue;
        if (key === "_count" && isPlainObject(spec) && isPlainObject(spec.select)) {
          const counts: RecordRow = {};
          for (const [relKey, want] of Object.entries(spec.select)) {
            if (!want) continue;
            const relDef = RELATIONS[model][relKey];
            if (relDef && relDef.type === "many") {
              counts[relKey] = store[relDef.target].filter(
                (r) => r[relDef.foreignKey] === row.id,
              ).length;
            }
          }
          out._count = counts;
          continue;
        }
        const relDef = RELATIONS[model][key];
        if (relDef) {
          out[key] = resolveRelation(store, relDef, row, isPlainObject(spec) ? spec : undefined);
        } else {
          const val = row[key];
          out[key] =
            (key === "createdAt" || key === "updatedAt") && typeof val === "string"
              ? new Date(val)
              : val;
        }
      }
      return out;
    }

    const result = cloneRow(row);
    if (include) {
      for (const [relKey, spec] of Object.entries(include)) {
        if (!spec) continue;
        if (relKey === "_count" && isPlainObject(spec) && isPlainObject(spec.select)) {
          const counts: RecordRow = {};
          for (const [subKey, want] of Object.entries(spec.select)) {
            if (!want) continue;
            const relDef = RELATIONS[model][subKey];
            if (relDef && relDef.type === "many") {
              counts[subKey] = store[relDef.target].filter(
                (r) => r[relDef.foreignKey] === row.id,
              ).length;
            }
          }
          result._count = counts;
          continue;
        }
        const relDef = RELATIONS[model][relKey];
        if (relDef) {
          result[relKey] = resolveRelation(
            store,
            relDef,
            row,
            isPlainObject(spec) ? spec : undefined,
          );
        }
      }
    }
    return result;
  }

  function resolveRelation(
    store: StoreData,
    relDef: RelationDef,
    parentRow: RecordRow,
    spec?: RecordRow,
  ): RecordRow | RecordRow[] | null {
    const subInclude = spec && isPlainObject(spec.include) ? spec.include : undefined;
    const subSelect = spec && isPlainObject(spec.select) ? spec.select : undefined;
    const subWhere = spec && isPlainObject(spec.where) ? spec.where : undefined;
    const subOrderBy = spec ? spec.orderBy : undefined;

    if (relDef.type === "one") {
      const fkVal = parentRow[relDef.foreignKey];
      if (fkVal === null || fkVal === undefined) return null;
      const targetRow = store[relDef.target].find((r) => r.id === fkVal);
      return targetRow
        ? materializeRow(store, relDef.target, targetRow, subInclude, subSelect)
        : null;
    }

    let related = store[relDef.target].filter((r) => r[relDef.foreignKey] === parentRow.id);
    if (subWhere) {
      related = related.filter((r) => matchesWhere(r, subWhere));
    }
    related = sortRows(related, subOrderBy);
    return related.map((r) => materializeRow(store, relDef.target, r, subInclude, subSelect));
  }

  function buildNewRow(model: ModelName, data: RecordRow): RecordRow {
    const nowIso = new Date().toISOString();
    const defaults = MODEL_DEFAULTS[model];
    const row: RecordRow = { ...defaults };

    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined) {
        row[k] = serializeValue(v);
      }
    }

    if (!row.id || typeof row.id !== "string") {
      row.id = generateCuid();
    }
    if (!row.createdAt) row.createdAt = nowIso;
    if (!row.updatedAt) row.updatedAt = nowIso;
    return row;
  }

  function createDelegate(model: ModelName) {
    return {
      async findMany(args?: QueryArgs): Promise<RecordRow[]> {
        const store = loadStore();
        let rows = store[model].filter((r) => matchesWhere(r, args?.where));
        rows = sortRows(rows, args?.orderBy);
        if (typeof args?.skip === "number" && args.skip > 0) {
          rows = rows.slice(args.skip);
        }
        if (typeof args?.take === "number" && args.take >= 0) {
          rows = rows.slice(0, args.take);
        }
        return rows.map((r) => materializeRow(store, model, r, args?.include, args?.select));
      },

      async findFirst(args?: QueryArgs): Promise<RecordRow | null> {
        const store = loadStore();
        let rows = store[model].filter((r) => matchesWhere(r, args?.where));
        rows = sortRows(rows, args?.orderBy);
        const match = rows[0];
        return match ? materializeRow(store, model, match, args?.include, args?.select) : null;
      },

      async findUnique(args?: QueryArgs): Promise<RecordRow | null> {
        const store = loadStore();
        const match = store[model].find((r) => matchesWhere(r, args?.where));
        return match ? materializeRow(store, model, match, args?.include, args?.select) : null;
      },

      async count(args?: QueryArgs): Promise<number> {
        const store = loadStore();
        return store[model].filter((r) => matchesWhere(r, args?.where)).length;
      },

      async aggregate(args?: QueryArgs): Promise<RecordRow> {
        const store = loadStore();
        const rows = store[model].filter((r) => matchesWhere(r, args?.where));
        const result: RecordRow = {};
        if (args?._max) {
          const maxOut: RecordRow = {};
          for (const [field, want] of Object.entries(args._max)) {
            if (!want) continue;
            let best: unknown = null;
            for (const r of rows) {
              const v = r[field];
              if (v === null || v === undefined) continue;
              if (best === null || compareValues(v, best, "asc") > 0) {
                best = v;
              }
            }
            maxOut[field] = best;
          }
          result._max = maxOut;
        }
        return result;
      },

      async create(args: QueryArgs): Promise<RecordRow> {
        const store = loadStore();
        const data = isPlainObject(args.data) ? args.data : {};
        const row = buildNewRow(model, data);
        store[model].push(row);
        persistIfOutsideTx(store);
        return materializeRow(store, model, row, args.include, args.select);
      },

      async createMany(args: QueryArgs): Promise<{ count: number }> {
        const store = loadStore();
        const list = Array.isArray(args.data) ? args.data : [];
        let inserted = 0;
        for (const item of list) {
          if (!isPlainObject(item)) continue;
          if (args.skipDuplicates && typeof item.slug === "string") {
            if (store[model].some((r) => r.slug === item.slug)) continue;
          }
          store[model].push(buildNewRow(model, item));
          inserted += 1;
        }
        persistIfOutsideTx(store);
        return { count: inserted };
      },

      async update(args: QueryArgs): Promise<RecordRow> {
        const store = loadStore();
        const idx = store[model].findIndex((r) => matchesWhere(r, args.where));
        if (idx === -1) {
          throw new Error(`Record not found for ${model}.update`);
        }
        const existing = store[model][idx]!;
        const data = isPlainObject(args.data) ? args.data : {};
        for (const [k, v] of Object.entries(data)) {
          if (v !== undefined) {
            existing[k] = serializeValue(v);
          }
        }
        existing.updatedAt = new Date().toISOString();
        persistIfOutsideTx(store);
        return materializeRow(store, model, existing, args.include, args.select);
      },

      async updateMany(args: QueryArgs): Promise<{ count: number }> {
        const store = loadStore();
        const data = isPlainObject(args.data) ? args.data : {};
        const nowIso = new Date().toISOString();
        let count = 0;
        for (const row of store[model]) {
          if (!matchesWhere(row, args.where)) continue;
          for (const [k, v] of Object.entries(data)) {
            if (v !== undefined) {
              row[k] = serializeValue(v);
            }
          }
          row.updatedAt = nowIso;
          count += 1;
        }
        if (count > 0) {
          persistIfOutsideTx(store);
        }
        return { count };
      },

      async upsert(args: QueryArgs): Promise<RecordRow> {
        const store = loadStore();
        const existing = store[model].find((r) => matchesWhere(r, args.where));
        if (existing) {
          const updateData = isPlainObject(args.update) ? args.update : {};
          for (const [k, v] of Object.entries(updateData)) {
            if (v !== undefined) {
              existing[k] = serializeValue(v);
            }
          }
          existing.updatedAt = new Date().toISOString();
          persistIfOutsideTx(store);
          return materializeRow(store, model, existing, args.include, args.select);
        }
        const createData = isPlainObject(args.create) ? args.create : {};
        const created = buildNewRow(model, createData);
        store[model].push(created);
        persistIfOutsideTx(store);
        return materializeRow(store, model, created, args.include, args.select);
      },

      async delete(args: QueryArgs): Promise<RecordRow> {
        const store = loadStore();
        const idx = store[model].findIndex((r) => matchesWhere(r, args.where));
        if (idx === -1) {
          throw new Error(`Record not found for ${model}.delete`);
        }
        const [removed] = store[model].splice(idx, 1);
        if (removed) {
          cascadeDelete(store, model, removed.id);
        }
        persistIfOutsideTx(store);
        return removed ? materializeRow(store, model, removed, args.include, args.select) : {};
      },

      async deleteMany(args?: QueryArgs): Promise<{ count: number }> {
        const store = loadStore();
        const toRemove = store[model].filter((r) => matchesWhere(r, args?.where));
        if (toRemove.length === 0) return { count: 0 };
        store[model] = store[model].filter((r) => !matchesWhere(r, args?.where));
        for (const removed of toRemove) {
          cascadeDelete(store, model, removed.id);
        }
        persistIfOutsideTx(store);
        return { count: toRemove.length };
      },
    };
  }

  const clientObj: Record<string, unknown> = {};
  for (const model of MODEL_NAMES) {
    clientObj[model] = createDelegate(model);
  }

  clientObj.$transaction = async <T>(
    arg: ((tx: PrismaClient) => Promise<T>) | Array<Promise<unknown>>,
  ): Promise<T | unknown[]> => {
    if (Array.isArray(arg)) {
      return Promise.all(arg);
    }
    const store = loadStore();
    const snapshot = JSON.stringify(store);
    txDepth += 1;
    try {
      const result = await arg(clientObj as unknown as PrismaClient);
      txDepth -= 1;
      if (txDepth === 0) {
        flushStore(store);
      }
      return result;
    } catch (error: unknown) {
      txDepth -= 1;
      const restored = JSON.parse(snapshot) as StoreData;
      for (const name of MODEL_NAMES) {
        store[name] = restored[name];
      }
      throw error;
    }
  };

  clientObj.$disconnect = async (): Promise<void> => {
    return Promise.resolve();
  };

  return clientObj as unknown as PrismaClient;
}
