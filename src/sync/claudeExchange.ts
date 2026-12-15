/** 與 Claude 交換行程：複製出去的內容不含個資，貼回來時只套用有改的地方。 */
import { TripPlan } from '../types';
import { normalizeTrip } from '../utils/tripUtils';
import { Change, TripDoc, diffDocs, fromDoc, rebaseChanges, toDoc } from './tripDoc';

const BASE_KEY = 'aomori-claude-bases';

type Bases = { id: string; doc: TripDoc }[];

function readBases(): Bases {
  try {
    const v = JSON.parse(localStorage.getItem(BASE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function buildClaudeText(trip: TripPlan, doc: TripDoc): string {
  const base = Date.now().toString(36);
  try {
    localStorage.setItem(BASE_KEY, JSON.stringify([{ id: base, doc }, ...readBases()].slice(0, 5)));
  } catch {
    // 存不了就退回成與目前版本比較
  }
  const payload = { base, days: trip.days, flights: trip.flights, stays: trip.stays };
  return [
    '這是我們目前的青森行程。請依我的需求修改，並回傳「完整」的 JSON：',
    '保留 base 和沒有要改的 id、天數與項目；新增的項目不用寫 id。',
    '',
    JSON.stringify(payload, null, 1)
  ].join('\n');
}

export interface PastePreview {
  changes: Change[];
  conflicts: Change[];
  baseFound: boolean;
}

export function parseClaudeText(text: string, current: TripDoc, template: TripPlan): PastePreview {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('找不到行程內容，請把 Claude 回覆的整段 JSON 貼上。');
  let raw: any;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error('內容不完整或格式有誤，請重新複製整段 JSON。');
  }
  if (!Array.isArray(raw?.days) || raw.days.length === 0 || !raw.days.every((d: any) => Array.isArray(d?.stops))) {
    throw new Error('內容缺少每日行程（days），請 Claude 回傳完整的 JSON。');
  }
  const base = readBases().find((b) => b.id === raw.base);
  const baseDoc = base?.doc ?? current;
  const baseTrip = fromDoc(baseDoc, template);
  const edited = normalizeTrip({
    ...baseTrip,
    days: raw.days,
    flights: Array.isArray(raw.flights) ? raw.flights : baseTrip.flights,
    stays: Array.isArray(raw.stays) ? raw.stays : baseTrip.stays
  });
  if (!edited) throw new Error('內容無法辨識。');
  const { apply, conflicts } = rebaseChanges(current, diffDocs(baseDoc, toDoc(edited, baseDoc)), false);
  return { changes: apply, conflicts, baseFound: !!base };
}
