import React, { useEffect, useState } from 'react';
import { X, LogIn, LogOut, Check, AlertCircle, Copy, ClipboardPaste, History, RotateCcw, Loader2, Cloud } from 'lucide-react';
import { loginWithGoogle, logout } from '../firebase';
import { initialTripData } from '../initialData';
import { HistoryEntry, SharedTrip } from '../sync/useSharedTrip';
import { applyChanges, describeChanges } from '../sync/tripDoc';
import { buildClaudeText, parseClaudeText, PastePreview } from '../sync/claudeExchange';

interface SyncModalProps {
  shared: SharedTrip;
  onClose: () => void;
}

export function syncLabel(shared: Pick<SharedTrip, 'status' | 'pending' | 'offline'>): string {
  switch (shared.status) {
    case 'connecting': return '連線中…';
    case 'signed-out': return '登入後可編輯';
    case 'denied': return '沒有編輯權限';
    case 'empty': return '尚未建立共用行程';
    case 'error': return '同步中斷';
    default:
      if (shared.offline) return shared.pending ? '離線，連線後上傳' : '離線瀏覽中';
      return shared.pending ? '儲存中…' : '已同步';
  }
}

const formatTime = (d: Date | null) =>
  d ? d.toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '剛剛';

const primaryBtn = 'w-full py-2.5 px-4 bg-[#bc553b] hover:bg-[#a64730] disabled:opacity-50 text-white font-serif-tc transition-colors flex items-center justify-center gap-2';
const plainBtn = 'w-full py-2.5 px-4 bg-white border border-[#d9d3c8] hover:border-[#bc553b] text-[#242824] font-serif-tc transition-colors flex items-center justify-center gap-2';

export const SyncModal: React.FC<SyncModalProps> = ({ shared, onClose }) => {
  const { user, status, lastEdit, tripDoc, trip, canEdit, legacyTrip, subscribeHistory } = shared;
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [isPasting, setIsPasting] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [preview, setPreview] = useState<PastePreview | null>(null);
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (canEdit) return subscribeHistory(setHistory);
    setHistory(null);
  }, [canEdit, subscribeHistory]);

  const handleLogin = async () => {
    setMessage(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error(err);
      setMessage({ ok: false, text: '登入沒有完成。如果是從 LINE 開啟，請改用 Safari 或 Chrome 開這個網站。' });
    }
  };

  const handleCopy = async () => {
    if (!tripDoc) return;
    const text = buildClaudeText(trip, tripDoc);
    try {
      await navigator.clipboard.writeText(text);
      setCopyFallback(null);
      setMessage({ ok: true, text: '已複製，貼到和 Claude 的對話，再寫上你想怎麼改。' });
    } catch {
      setCopyFallback(text);
    }
  };

  const handlePreview = () => {
    if (!tripDoc) return;
    setMessage(null);
    try {
      const result = parseClaudeText(pasteText, tripDoc, initialTripData);
      if (!result.changes.length) {
        setMessage({ ok: true, text: '內容和目前的行程一樣，沒有需要更新的地方。' });
        return;
      }
      setPreview(result);
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : '內容無法辨識。' });
    }
  };

  const handleApply = () => {
    // 重新計算一次：預覽期間夥伴可能又改了
    if (!tripDoc) return;
    const { changes } = parseClaudeText(pasteText, tripDoc, initialTripData);
    if (changes.length && !shared.commit(changes)) return;
    setPreview(null);
    setPasteText('');
    setIsPasting(false);
    setMessage({ ok: true, text: '已更新，其他人的畫面也會同步。' });
  };

  const describe = (changes: PastePreview['changes']) =>
    tripDoc ? describeChanges(changes, tripDoc, applyChanges(tripDoc, changes)) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="同步與修改紀錄"
        className="w-full max-w-lg bg-[#fffdf8] border border-[#d9d3c8] shadow-2xl p-5 sm:p-6 relative max-h-[92vh] overflow-y-auto text-[#242824] text-xs font-sans-tc space-y-4"
      >
        <button
          onClick={onClose}
          type="button"
          aria-label="關閉視窗"
          className="absolute top-4 right-4 p-1.5 text-[#777a74] hover:text-[#bc553b]"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-serif-tc font-semibold tracking-wide pr-8">同步與修改紀錄</h3>

        {/* 帳號與狀態 */}
        <div className="bg-[#f5f1e8] border border-[#d9d3c8] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-serif-tc font-semibold text-sm flex items-center gap-1.5">
                <Cloud className="w-4 h-4 text-[#6c91a3] shrink-0" />
                <span data-testid="sync-status">{syncLabel(shared)}</span>
              </div>
              {user && <div className="text-[#777a74] mt-1 truncate">{user.displayName || ''} {user.email}</div>}
            </div>
            {user && (
              <button
                onClick={() => logout().catch(console.error)}
                type="button"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 border border-[#d9d3c8] bg-white hover:text-[#bc553b] font-serif-tc"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>登出</span>
              </button>
            )}
          </div>

          {status === 'signed-out' && (
            <button onClick={handleLogin} type="button" className={primaryBtn}>
              <LogIn className="w-4 h-4" />
              <span>使用 Google 登入</span>
            </button>
          )}
          {status === 'denied' && (
            <p className="leading-relaxed text-[#bc553b]">
              這個帳號不在可編輯名單內，目前只能瀏覽。請登出後換成有權限的 Google 帳號。
            </p>
          )}
          {status === 'error' && (
            <p className="leading-relaxed text-[#bc553b]">讀取共用行程時發生問題，請重新整理頁面再試一次。</p>
          )}
          {status === 'empty' && (
            <div className="space-y-2.5">
              <p className="leading-relaxed">
                還沒有共用行程。按下後會用
                <strong>{legacyTrip ? '這台裝置上的行程' : '網站內建的行程'}</strong>
                建立，之後大家都改同一份。請由手上行程最新的人來按。
              </p>
              <button
                onClick={async () => {
                  setIsCreating(true);
                  await shared.createShared();
                  setIsCreating(false);
                }}
                disabled={isCreating}
                type="button"
                className={primaryBtn}
              >
                {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>建立共用行程</span>
              </button>
            </div>
          )}
          {status === 'ready' && lastEdit && (
            <p className="text-[#777a74]">最後修改：{lastEdit.name}，{formatTime(lastEdit.at)}</p>
          )}
        </div>

        {message && (
          <div
            role="status"
            className={`p-2.5 border flex items-start gap-2 leading-relaxed ${
              message.ok ? 'bg-[#f1f5f3] border-[#3c5a4f] text-[#3c5a4f]' : 'bg-[#fbf0f0] border-[#bc553b] text-[#bc553b]'
            }`}
          >
            {message.ok ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        {canEdit && (
          <section className="border border-[#d9d3c8] p-3.5 space-y-2.5">
            <h4 className="font-serif-tc font-semibold text-sm">請 Claude 幫忙改</h4>
            <p className="text-[#777a74] leading-relaxed">
              只複製每日行程、航班和住宿，不含護照與保險資料。
            </p>
            <button onClick={handleCopy} type="button" className={plainBtn}>
              <Copy className="w-4 h-4" />
              <span>複製行程給 Claude</span>
            </button>
            {copyFallback && (
              <div>
                <p className="mb-1.5">瀏覽器不允許自動複製，請長按全選後複製：</p>
                <textarea
                  readOnly
                  rows={4}
                  value={copyFallback}
                  onFocus={(e) => e.target.select()}
                  className="w-full p-2 bg-[#f5f1e8] border border-[#d9d3c8] text-base"
                />
              </div>
            )}
            {!isPasting ? (
              <button onClick={() => { setIsPasting(true); setMessage(null); }} type="button" className={plainBtn}>
                <ClipboardPaste className="w-4 h-4" />
                <span>貼上更新</span>
              </button>
            ) : !preview ? (
              <div className="space-y-2">
                <textarea
                  rows={5}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  aria-label="Claude 回覆的內容"
                  placeholder="把 Claude 回覆的內容貼在這裡"
                  className="w-full p-2 bg-[#f5f1e8] border border-[#d9d3c8] text-base focus:border-[#bc553b] focus:outline-hidden"
                />
                <div className="flex gap-2">
                  <button onClick={() => { setIsPasting(false); setPasteText(''); }} type="button" className={plainBtn}>取消</button>
                  <button onClick={handlePreview} disabled={!pasteText.trim()} type="button" className={primaryBtn}>看看會改哪些</button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-semibold">會更新這些地方：</p>
                <ul data-testid="paste-preview" className="max-h-52 overflow-y-auto bg-[#f5f1e8] border border-[#d9d3c8] p-2.5 space-y-1">
                  {describe(preview.changes).map((line, i) => (
                    <li key={i} className={line.startsWith('刪除') ? 'text-[#bc553b] font-semibold' : ''}>{line}</li>
                  ))}
                </ul>
                {!preview.baseFound && (
                  <p className="text-[#bc553b] leading-relaxed">
                    這份內容不是從這台裝置複製出去的，複製之後別人做的修改可能會被蓋掉，請仔細看上面的清單。
                  </p>
                )}
                {preview.baseFound && preview.conflicts.length > 0 && (
                  <p className="text-[#bc553b] leading-relaxed">
                    其中有 {preview.conflicts.length} 處在複製之後被改過或刪除了。改過的會以 Claude 的版本為準，已刪除的不會加回來。
                  </p>
                )}
                <div className="flex gap-2">
                  <button onClick={() => setPreview(null)} type="button" className={plainBtn}>返回</button>
                  <button onClick={handleApply} type="button" className={primaryBtn}>套用更新</button>
                </div>
              </div>
            )}
          </section>
        )}

        {canEdit && (
          <section className="border border-[#d9d3c8] p-3.5">
            <h4 className="font-serif-tc font-semibold text-sm flex items-center gap-1.5 mb-2">
              <History className="w-4 h-4 text-[#6c91a3]" />
              最近修改
            </h4>
            {history === null ? (
              <p className="text-[#777a74]">讀取中…</p>
            ) : history.length === 0 ? (
              <p className="text-[#777a74]">還沒有修改紀錄。</p>
            ) : (
              <ul data-testid="history" className="divide-y divide-[#e8e3d8] max-h-72 overflow-y-auto">
                {history.map((h) => (
                  <li key={h.id} className="py-2 flex items-start justify-between gap-3">
                    <div className="min-w-0 leading-relaxed">
                      <div className="text-[#777a74]">{h.name}，{formatTime(h.at)}</div>
                      {h.summary.slice(0, 4).map((s, i) => <div key={i}>{s}</div>)}
                      {h.summary.length > 4 && <div className="text-[#777a74]">還有 {h.summary.length - 4} 項</div>}
                    </div>
                    <button
                      onClick={() => shared.undoEntry(h)}
                      type="button"
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 border border-[#d9d3c8] bg-white hover:text-[#bc553b] hover:border-[#bc553b] font-serif-tc"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>復原</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
