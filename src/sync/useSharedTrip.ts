import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection, deleteField, doc, FieldPath, limit, onSnapshot, orderBy, query,
  runTransaction, serverTimestamp, writeBatch
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { initialTripData } from '../initialData';
import { EmergencyInfo, TripPlan } from '../types';
import { normalizeTrip } from '../utils/tripUtils';
import {
  applyChanges, Change, COLLECTIONS, describeChanges, diffDocs, fromDoc, invertChanges, rebaseChanges, toDoc, TripDoc
} from './tripDoc';

const SHARED_TRIP_ID = 'aomori-2027';
const LEGACY_KEY = 'aomori-travel-planner-v2';
const PRIVATE_KEY = 'aomori-private-v1';
const JOINED_KEY = 'aomori-shared-joined';

const tripRef = doc(db, 'sharedTrips', SHARED_TRIP_ID);
const historyRef = collection(tripRef, 'history');

export type SyncStatus =
  | 'connecting'   // 確認登入或讀取中
  | 'signed-out'   // 未登入：唯讀
  | 'denied'       // 帳號不在名單：唯讀
  | 'empty'        // 有權限，但還沒建立共用行程
  | 'ready'        // 已同步，可編輯
  | 'error';

export interface HistoryEntry {
  id: string;
  at: Date | null;
  name: string;
  summary: string[];
  changes: Change[];
}

interface PrivateInfo {
  emergencyInfo: EmergencyInfo;
  weatherCityKey: string;
}

const storage = {
  get(key: string) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { /* 無法寫入時僅影響本機偏好 */ }
  }
};

/** 改版前存在這台裝置上的行程 */
function readLegacyTrip(): TripPlan | null {
  try {
    const saved = storage.get(LEGACY_KEY);
    return saved ? normalizeTrip(JSON.parse(saved)) : null;
  } catch {
    return null;
  }
}

/** 護照、保險等個資只留在這台裝置 */
function readPrivate(legacy: TripPlan | null): PrivateInfo {
  try {
    const saved = JSON.parse(storage.get(PRIVATE_KEY) || 'null');
    if (saved) return { emergencyInfo: saved.emergencyInfo || {}, weatherCityKey: saved.weatherCityKey || 'aomori' };
  } catch {
    // 壞掉就從舊資料重建
  }
  return { emergencyInfo: legacy?.emergencyInfo || {}, weatherCityKey: legacy?.weatherCityKey || 'aomori' };
}

function toTripDoc(data: any): TripDoc {
  const out: any = { meta: data.meta || {} };
  COLLECTIONS.forEach((c) => { out[c] = data[c] || {}; });
  return out;
}

const nameOf = (user: User) => user.displayName || user.email?.split('@')[0] || '旅伴';

export function useSharedTrip(onMessage: (message: string) => void) {
  const [legacyTrip] = useState(readLegacyTrip);
  const [privateInfo, setPrivateInfo] = useState(() => readPrivate(legacyTrip));
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SyncStatus>('connecting');
  const [tripDoc, setTripDoc] = useState<TripDoc | null>(null);
  const [pending, setPending] = useState(false);
  const [offline, setOffline] = useState(false);
  const [lastEdit, setLastEdit] = useState<{ name: string; at: Date | null } | null>(null);
  const [hasJoined, setHasJoined] = useState(() => storage.get(JOINED_KEY) === '1');

  const docRef = useRef<TripDoc | null>(null);
  const userRef = useRef<User | null>(null);
  const statusRef = useRef<SyncStatus>('connecting');
  const messageRef = useRef(onMessage);
  messageRef.current = onMessage;
  statusRef.current = status;

  useEffect(() => {
    storage.set(PRIVATE_KEY, JSON.stringify(privateInfo));
  }, [privateInfo]);

  useEffect(() => onAuthStateChanged(auth, (u) => {
    userRef.current = u;
    setUser(u);
    setStatus(u ? 'connecting' : 'signed-out');
  }), []);

  useEffect(() => {
    docRef.current = null;
    setTripDoc(null);
    setLastEdit(null);
    setPending(false);
    if (!user) return;
    return onSnapshot(
      tripRef,
      { includeMetadataChanges: true },
      (snap) => {
        setPending(snap.metadata.hasPendingWrites);
        setOffline(snap.metadata.fromCache);
        if (!snap.exists()) {
          // 離線快取查無資料不代表雲端沒有
          if (!snap.metadata.fromCache) setStatus('empty');
          return;
        }
        const data = snap.data({ serverTimestamps: 'estimate' });
        docRef.current = toTripDoc(data);
        setTripDoc(docRef.current);
        setLastEdit({ name: data.updatedByName || '', at: data.updatedAt?.toDate?.() ?? null });
        setStatus('ready');
        storage.set(JOINED_KEY, '1');
        setHasJoined(true);
      },
      (err) => {
        console.error('同步失敗', err);
        docRef.current = null;
        setTripDoc(null);
        setStatus(err.code === 'permission-denied' ? 'denied' : 'error');
      }
    );
  }, [user]);

  /** 寫入一組變動，並留下可復原的紀錄 */
  const commit = useCallback((changes: Change[], summaryPrefix = '') => {
    const current = docRef.current;
    const u = userRef.current;
    if (!current || !u || statusRef.current !== 'ready' || !changes.length) return false;
    const next = applyChanges(current, changes);
    const summary = describeChanges(changes, current, next).map((s) => summaryPrefix + s);

    const pairs: any[] = [];
    changes.forEach((c) => pairs.push(new FieldPath(...c.path), c.after === undefined ? deleteField() : c.after));
    const batch = writeBatch(db);
    batch.update(tripRef, 'updatedAt', serverTimestamp(), 'updatedByName', nameOf(u), ...pairs);
    batch.set(doc(historyRef), { at: serverTimestamp(), name: nameOf(u), email: u.email, summary, changes });

    docRef.current = next;
    setTripDoc(next);
    batch.commit().catch((err) => {
      console.error('儲存失敗', err);
      messageRef.current('剛才的修改沒有存成功，已還原成雲端版本，請再試一次');
    });
    return true;
  }, []);

  const base: TripPlan = { ...initialTripData, ...privateInfo };
  const fallback = !hasJoined && legacyTrip ? { ...legacyTrip, ...privateInfo } : base;
  const trip = tripDoc ? fromDoc(tripDoc, base) : fallback;

  const setTrip = useCallback((updater: TripPlan | ((prev: TripPlan) => TripPlan)) => {
    const current = docRef.current;
    if (!current || statusRef.current !== 'ready') {
      messageRef.current('目前是唯讀模式，請先用有權限的 Google 帳號登入');
      return;
    }
    const prev = fromDoc(current, initialTripData);
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (next === prev) return;
    commit(diffDocs(current, toDoc(next, current)));
  }, [commit]);

  /** 第一次使用：把這台裝置上的行程建立成共用行程 */
  const createShared = useCallback(async () => {
    const u = userRef.current;
    if (!u) return;
    const source = readLegacyTrip() ?? initialTripData;
    try {
      await runTransaction(db, async (tx) => {
        if ((await tx.get(tripRef)).exists()) return; // 夥伴搶先建立了，直接用他的
        tx.set(tripRef, { ...toDoc(source), updatedAt: serverTimestamp(), updatedByName: nameOf(u) });
      });
    } catch (err) {
      console.error('建立共用行程失敗', err);
      messageRef.current('建立共用行程失敗，請確認網路後再試一次');
    }
  }, []);

  const undoEntry = useCallback((entry: HistoryEntry) => {
    const current = docRef.current;
    if (!current) return;
    const { apply, conflicts } = rebaseChanges(current, invertChanges(entry.changes), true);
    if (!apply.length) {
      messageRef.current(conflicts.length ? '這些內容之後又被改過，無法直接復原' : '這筆修改已經復原過了');
      return;
    }
    if (commit(apply, '復原：')) {
      messageRef.current(conflicts.length ? '已復原，後來又被改過的部分維持現狀' : '已復原這筆修改');
    }
  }, [commit]);

  const subscribeHistory = useCallback((onData: (entries: HistoryEntry[]) => void) => onSnapshot(
    query(historyRef, orderBy('at', 'desc'), limit(30)),
    (snap) => onData(snap.docs.map((d) => {
      const v = d.data({ serverTimestamps: 'estimate' });
      return { id: d.id, at: v.at?.toDate?.() ?? null, name: v.name || '', summary: v.summary || [], changes: v.changes || [] };
    })),
    (err) => console.error('讀取修改紀錄失敗', err)
  ), []);

  return {
    trip, tripDoc, user, status, pending, offline, lastEdit,
    canEdit: status === 'ready',
    legacyTrip,
    setTrip, setPrivateInfo, commit, createShared, undoEntry, subscribeHistory
  };
}

export type SharedTrip = ReturnType<typeof useSharedTrip>;
