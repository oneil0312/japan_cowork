/**
 * 共用行程的資料模型與合併邏輯（純函式，不依賴 Firestore）。
 *
 * 雲端文件把陣列拆成以 id 為 key 的 map，每次只寫入真正變動的欄位，
 * 因此兩個人同時改不同項目（或同一項目的不同欄位）都會被保留。
 */
import { TripPlan, DayPlan, ItineraryItem, FlightInfo, Accommodation, ChecklistItem } from '../types';

export type Fields = Record<string, any>;
export type Collection = 'days' | 'stops' | 'flights' | 'stays' | 'checklist';

export interface TripDoc {
  meta: Fields;
  days: Record<string, Fields>;
  stops: Record<string, Fields>;
  flights: Record<string, Fields>;
  stays: Record<string, Fields>;
  checklist: Record<string, Fields>;
}

/** 單一欄位（或整個項目）的變動。before / after 缺席代表當時不存在。 */
export interface Change {
  path: string[];
  before?: any;
  after?: any;
}

export const COLLECTIONS: Collection[] = ['days', 'stops', 'flights', 'stays', 'checklist'];

const META_KEYS = [
  'title', 'subtitle', 'eyebrow', 'poem', 'dateRange', 'startDate', 'departureTime',
  'arrivalTime', 'description', 'sealText', 'winterNote', 'mapNodes'
] as const;

export function isEqual(a: any, b: any): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => k in b && isEqual(a[k], b[k]));
}

/** 移除 undefined（Firestore 不接受）並複製一份 */
function clean<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

/**
 * 依新順序決定排序值：盡量沿用舊值，只替真正移動過的項目取中間值，
 * 避免一次搬動就改寫整天所有項目。
 */
export function assignOrders(ids: string[], old: Record<string, number | undefined>): Record<string, number> {
  const known = ids.map((id, i) => ({ i, v: old[id] })).filter((x): x is { i: number; v: number } => typeof x.v === 'number');
  // 最長遞增子序列 = 不需要移動的項目
  const best: number[] = [];
  const prev: number[] = [];
  known.forEach((x, k) => {
    best[k] = 1;
    prev[k] = -1;
    for (let j = 0; j < k; j++) {
      if (known[j].v < x.v && best[j] + 1 > best[k]) {
        best[k] = best[j] + 1;
        prev[k] = j;
      }
    }
  });
  const result: (number | undefined)[] = ids.map(() => undefined);
  if (known.length) {
    let k = best.indexOf(Math.max(...best));
    while (k !== -1) {
      result[known[k].i] = known[k].v;
      k = prev[k];
    }
  }
  for (let i = 0; i < ids.length; i++) {
    if (result[i] !== undefined) continue;
    let end = i;
    while (end < ids.length && result[end] === undefined) end++;
    const lo = i > 0 ? (result[i - 1] as number) : undefined;
    const hi = end < ids.length ? (result[end] as number) : undefined;
    const n = end - i;
    for (let j = 0; j < n; j++) {
      if (lo !== undefined && hi !== undefined) result[i + j] = lo + ((hi - lo) * (j + 1)) / (n + 1);
      else if (lo !== undefined) result[i + j] = lo + 1000 * (j + 1);
      else if (hi !== undefined) result[i + j] = hi - 1000 * (n - j);
      else result[i + j] = 1000 * (j + 1);
    }
    i = end - 1;
  }
  return Object.fromEntries(ids.map((id, i) => [id, result[i] as number]));
}

function pickOrders(entries: Record<string, Fields> | undefined, ids: string[]) {
  return Object.fromEntries(ids.map((id) => [id, entries?.[id]?.order as number | undefined]));
}

export function toDoc(trip: TripPlan, prev?: TripDoc): TripDoc {
  const used: Record<string, Set<string>> = {};
  const uniqueId = (col: Collection, id: string | undefined) => {
    const set = (used[col] ??= new Set());
    const base = id || `${col}-${Math.random().toString(36).slice(2, 9)}`;
    let out = base;
    for (let n = 2; set.has(out); n++) out = `${base}-${n}`;
    set.add(out);
    return out;
  };

  const meta: Fields = {};
  META_KEYS.forEach((k) => {
    if (trip[k] !== undefined) meta[k] = trip[k];
  });

  const list = <T extends { id: string }>(col: 'flights' | 'stays' | 'checklist', items: T[]) => {
    const withIds = items.map((item) => ({ item, id: uniqueId(col, item.id) }));
    const ids = withIds.map((x) => x.id);
    const orders = assignOrders(ids, pickOrders(prev?.[col], ids));
    return Object.fromEntries(
      withIds.map(({ item, id }) => {
        const { id: _omit, ...rest } = item;
        return [id, { ...rest, order: orders[id] }];
      })
    );
  };

  const days: Record<string, Fields> = {};
  const stops: Record<string, Fields> = {};
  const dayIds = trip.days.map((d) => uniqueId('days', d.id));
  const dayOrders = assignOrders(dayIds, pickOrders(prev?.days, dayIds));
  trip.days.forEach((d, i) => {
    const dayId = dayIds[i];
    const { id: _omit, stops: dayStops, ...rest } = d;
    days[dayId] = { ...rest, order: dayOrders[dayId] };

    const stopIds = dayStops.map((s) => uniqueId('stops', s.id));
    // 從別天搬來的項目，舊排序值沒有意義
    const old = Object.fromEntries(
      stopIds.map((id) => [id, prev?.stops[id]?.dayId === dayId ? prev.stops[id].order : undefined])
    );
    const orders = assignOrders(stopIds, old);
    dayStops.forEach((s, j) => {
      const { id: _sid, ...fields } = s;
      stops[stopIds[j]] = { ...fields, dayId, order: orders[stopIds[j]] };
    });
  });

  return clean({
    meta,
    days,
    stops,
    flights: list('flights', trip.flights),
    stays: list('stays', trip.stays),
    checklist: list('checklist', trip.checklist)
  });
}

function sorted(entries: Record<string, Fields> | undefined) {
  return Object.entries(entries || {}).sort(
    ([ia, a], [ib, b]) => (a.order ?? 0) - (b.order ?? 0) || (ia < ib ? -1 : 1)
  );
}

export function fromDoc(doc: TripDoc, base: TripPlan): TripPlan {
  const strip = ([id, { order: _o, ...rest }]: [string, Fields]) => ({ ...rest, id });

  // 缺少必要欄位 = 項目已被刪除後才到達的零星更新，忽略
  const dayEntries = sorted(doc.days).filter(([, d]) => typeof d.date === 'string');
  const days: DayPlan[] = dayEntries.map(([id, { order: _o, ...d }]) => ({
    id,
    date: d.date,
    week: d.week || '',
    title: d.title || '',
    desc: d.desc || '',
    stamp: d.stamp,
    mapRegions: Array.isArray(d.mapRegions) ? d.mapRegions : [],
    stops: []
  }));

  const byId = new Map(days.map((d) => [d.id, d]));
  sorted(doc.stops).forEach(([id, { order: _o, dayId, ...s }]) => {
    if (typeof s.location !== 'string' || !dayId || !days.length) return;
    // 所屬的那天剛好被別人刪掉時，放到最後一天，不要讓內容消失
    const day = byId.get(dayId) || days[days.length - 1];
    day.stops.push({ ...s, id, time: s.time || '', notes: s.notes || '' } as ItineraryItem);
  });

  return {
    ...base,
    ...doc.meta,
    days,
    flights: sorted(doc.flights).filter(([, f]) => typeof f.route === 'string').map(strip) as FlightInfo[],
    stays: sorted(doc.stays).filter(([, f]) => typeof f.name === 'string').map(strip) as Accommodation[],
    checklist: sorted(doc.checklist).filter(([, f]) => typeof f.text === 'string').map(strip) as ChecklistItem[]
  };
}

function diffFields(a: Fields, b: Fields, prefix: string[]): Change[] {
  const out: Change[] = [];
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach((k) => {
    if (isEqual(a[k], b[k])) return;
    const c: Change = { path: [...prefix, k] };
    if (a[k] !== undefined) c.before = a[k];
    if (b[k] !== undefined) c.after = b[k];
    out.push(c);
  });
  return out;
}

export function diffDocs(a: TripDoc, b: TripDoc): Change[] {
  const out = diffFields(a.meta || {}, b.meta || {}, ['meta']);
  COLLECTIONS.forEach((col) => {
    const ca = a[col] || {};
    const cb = b[col] || {};
    new Set([...Object.keys(ca), ...Object.keys(cb)]).forEach((id) => {
      if (!ca[id]) out.push({ path: [col, id], after: cb[id] });
      else if (!cb[id]) out.push({ path: [col, id], before: ca[id] });
      else out.push(...diffFields(ca[id], cb[id], [col, id]));
    });
  });
  return out;
}

export function getAt(doc: TripDoc, path: string[]): any {
  return path.reduce<any>((v, k) => (v === undefined || v === null ? undefined : v[k]), doc);
}

export function applyChanges(doc: TripDoc, changes: Change[]): TripDoc {
  const next = clean(doc) as any;
  changes.forEach(({ path, after }) => {
    let target = next;
    path.slice(0, -1).forEach((k) => {
      target = target[k] ??= {};
    });
    const last = path[path.length - 1];
    if (after === undefined) delete target[last];
    else target[last] = clean(after);
  });
  return next;
}

/**
 * 把「從某個舊版本算出來的變動」套到目前版本。
 * - 項目已被別人刪除：略過
 * - 別人也改過同一欄位：strict 時略過（復原用），否則仍套用並回報
 */
export function rebaseChanges(current: TripDoc, changes: Change[], strict: boolean) {
  const apply: Change[] = [];
  const conflicts: Change[] = [];
  changes.forEach((c) => {
    const now = getAt(current, c.path);
    if (isEqual(now, c.after)) return; // 已經是目標狀態
    const entityGone = c.path.length === 3 && getAt(current, c.path.slice(0, 2)) === undefined;
    const touched = !isEqual(now, c.before);
    if (entityGone || touched) conflicts.push(c);
    if (entityGone || (strict && touched)) return;
    const next: Change = { path: c.path };
    if (now !== undefined) next.before = now;
    if (c.after !== undefined) next.after = c.after;
    apply.push(next);
  });
  return { apply, conflicts };
}

export function invertChanges(changes: Change[]): Change[] {
  return changes.map(({ path, before, after }) => {
    const c: Change = { path };
    if (after !== undefined) c.before = after;
    if (before !== undefined) c.after = before;
    return c;
  });
}

/** 表單存檔時只取使用者真的改過的欄位，避免用開啟表單時的舊內容蓋掉夥伴的修改 */
export function changedFields<T extends object>(opened: T, edited: T): Partial<T> {
  const out: Partial<T> = {};
  (Object.keys(edited) as (keyof T)[]).forEach((k) => {
    if (!isEqual(opened[k], edited[k])) out[k] = edited[k];
  });
  return out;
}

const FIELD_LABELS: Record<string, string> = {
  time: '時間', location: '名稱', notes: '備註', category: '分類', isMustVisit: '必去', mapQuery: '地圖搜尋字',
  cost: '費用', date: '日期', week: '星期', title: '標題', desc: '說明', stamp: '印記', mapRegions: '地圖區域',
  label: '標籤', route: '路線', flightNumber: '班次', type: '類型', name: '名稱', dates: '日期', symbol: '徽記',
  link: '連結', text: '內容', winterNote: '冬季提醒'
};

/** 把變動整理成給人看的文字，一個項目一行 */
export function describeChanges(changes: Change[], before: TripDoc, after: TripDoc): string[] {
  const groups = new Map<string, Change[]>();
  changes.forEach((c) => {
    const key = c.path[0] === 'meta' ? 'meta' : c.path.slice(0, 2).join('\u0000');
    groups.set(key, [...(groups.get(key) || []), c]);
  });
  const lines: string[] = [];
  const reordered = new Set<string>();
  const deletedDays = new Set(
    changes.filter((c) => c.path[0] === 'days' && c.path.length === 2 && c.after === undefined).map((c) => c.path[1])
  );
  groups.forEach((list) => {
    const [col, id] = list[0].path;
    if (col === 'meta') {
      const onlyNote = list.every((c) => c.path[1] === 'winterNote');
      lines.push(onlyNote ? '修改冬季提醒' : '修改封面與旅程設定');
      return;
    }
    const was = getAt(before, [col, id]);
    const now = getAt(after, [col, id]);
    const item = now || was || {};
    const name = item.location || item.title || item.route || item.name || item.text || '項目';
    const dayOf = (e: any) => (after.days?.[e?.dayId] || before.days?.[e?.dayId])?.date || '';
    const where = col === 'stops' ? `${dayOf(item)} ` : col === 'days' ? `${item.date || ''} ` : '';
    const whole = list.find((c) => c.path.length === 2);
    if (whole) {
      if (whole.after === undefined) {
        if (col === 'stops' && deletedDays.has(was?.dayId)) return; // 併入「刪除整天」
        lines.push(`刪除 ${where}「${name}」`);
      } else {
        lines.push(`新增 ${where}「${name}」`);
      }
      return;
    }
    const keys = list.map((c) => c.path[2]);
    if (keys.includes('dayId')) lines.push(`把「${name}」移到 ${dayOf(now)}`);
    const other = keys.filter((k) => k !== 'order' && k !== 'dayId');
    if (other.length === 1 && other[0] === 'completed') {
      lines.push(`${now?.completed ? '完成' : '取消完成'} ${where}「${name}」`);
    } else if (other.length === 1 && other[0] === 'checked') {
      lines.push(`${now?.checked ? '勾選' : '取消勾選'}「${name}」`);
    } else if (other.length) {
      const labels = [...new Set(other.map((k) => FIELD_LABELS[k] || '內容'))].join('、');
      lines.push(`修改 ${where}「${name}」的${labels}`);
    } else if (!keys.includes('dayId')) {
      const label = `調整 ${where}順序`.replace(/\s+/g, ' ');
      if (!reordered.has(label)) lines.push(label);
      reordered.add(label);
    }
  });
  return lines;
}
