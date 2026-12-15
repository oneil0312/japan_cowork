import React, { useState, useEffect, useCallback, useRef } from 'react';
import { initialTripData } from './initialData';
import { getNextDayInfo } from './utils/tripUtils';
import { useSharedTrip } from './sync/useSharedTrip';
import { changedFields } from './sync/tripDoc';
import { Trash2 } from 'lucide-react';
import { TripPlan, ItineraryItem, DayPlan, FlightInfo, Accommodation, ChecklistItem, EmergencyInfo } from './types';
import { NavigationRail } from './components/NavigationRail';
import { HeroSection } from './components/HeroSection';
import { DayTabs } from './components/DayTabs';
import { DayPanel } from './components/DayPanel';
import { SideColumn } from './components/SideColumn';
import { StopEditModal } from './components/StopEditModal';
import { DayEditModal } from './components/DayEditModal';
import { TripSettingsModal } from './components/TripSettingsModal';
import { BackupModal } from './components/BackupModal';
import { PrintView } from './components/PrintView';
import { SyncModal } from './components/SyncModal';
import { EmergencyModal } from './components/EmergencyModal';

export default function App() {
  // Current active day index
  const [activeDayIndex, setActiveDayIndex] = useState(0);

  // Modals state
  const [isStopModalOpen, setIsStopModalOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<ItineraryItem | null>(null);
  const [isDayModalOpen, setIsDayModalOpen] = useState(false);
  const [editingDayIndex, setEditingDayIndex] = useState(0);
  // 開啟表單當下的內容：同步更新不會重置表單，存檔時也只寫入真正改過的欄位
  const [editingDay, setEditingDay] = useState<DayPlan | null>(null);
  const [settingsTrip, setSettingsTrip] = useState<TripPlan | null>(null);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isPrintViewOpen, setIsPrintViewOpen] = useState(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  // Day deletion confirmation state
  const [dayToDelete, setDayToDelete] = useState<{ index: number; day: DayPlan } | null>(null);

  // Undo delete toast state
  const [toast, setToast] = useState<{
    message: string;
    undoAction?: () => void;
  } | null>(null);

  // Show auto-dismissing toast (新的 toast 會取消前一個的計時器)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((message: string, undoAction?: () => void) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undoAction });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const shared = useSharedTrip(showToast);
  const { trip, setTrip, canEdit, setPrivateInfo } = shared;

  // Ensure activeDayIndex remains valid
  useEffect(() => {
    if (activeDayIndex >= trip.days.length) {
      setActiveDayIndex(Math.max(0, trip.days.length - 1));
    }
  }, [trip.days.length, activeDayIndex]);

  /** 唯讀時提示登入，不執行修改 */
  const requireEdit = () => {
    if (!canEdit) setIsCloudModalOpen(true);
    return canEdit;
  };

  const currentDay = trip.days[activeDayIndex] || trip.days[0];

  // ================= STOPS MANAGEMENT =================
  const handleOpenAddStop = () => {
    if (!requireEdit()) return;
    setEditingStop(null);
    setIsStopModalOpen(true);
  };

  const handleOpenEditStop = (item: ItineraryItem) => {
    if (!requireEdit()) return;
    setEditingStop(item);
    setIsStopModalOpen(true);
  };

  const handleSaveStop = (savedItem: ItineraryItem, targetDayId: string) => {
    if (!canEdit) return;
    const opened = editingStop;
    const currentStop = trip.days.flatMap((d) => d.stops).find((s) => s.id === savedItem.id);
    if (opened && !currentStop) {
      showToast(`「${opened.location}」剛被其他人刪除，這次修改沒有儲存`);
      return;
    }
    if (!trip.days.some((d) => d.id === targetDayId)) {
      showToast('所選的那天剛被其他人刪除，請重新選擇');
      return;
    }
    const sourceDayId = currentDay?.id;
    setTrip((prev) => {
      if (!opened) {
        return {
          ...prev,
          days: prev.days.map((d) => (d.id === targetDayId ? { ...d, stops: [...d.stops, savedItem] } : d))
        };
      }
      const edits = changedFields(opened, { ...savedItem, completed: opened.completed });
      const existing = prev.days.flatMap((d) => d.stops).find((s) => s.id === savedItem.id);
      if (!existing) return prev;
      const merged = { ...existing, ...edits };
      const moveTo = targetDayId !== sourceDayId ? targetDayId : null;
      return {
        ...prev,
        days: prev.days.map((d) => {
          if (moveTo && d.id === moveTo) {
            return { ...d, stops: [...d.stops.filter((s) => s.id !== savedItem.id), merged] };
          }
          if (moveTo) return { ...d, stops: d.stops.filter((s) => s.id !== savedItem.id) };
          return { ...d, stops: d.stops.map((s) => (s.id === savedItem.id ? merged : s)) };
        })
      };
    });

    showToast(`已儲存行程項目「${savedItem.location}」`);
  };

  const handleDeleteStop = (stopId: string) => {
    if (!requireEdit()) return;
    // Find stop to support Undo
    let deletedItem: ItineraryItem | null = null;
    let originalDayId: string | null = null;
    let originalIndex = -1;

    for (const d of trip.days) {
      const idx = d.stops.findIndex((s) => s.id === stopId);
      if (idx !== -1) {
        deletedItem = d.stops[idx];
        originalDayId = d.id;
        originalIndex = idx;
        break;
      }
    }

    if (!deletedItem || !originalDayId) return;

    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) => ({
        ...d,
        stops: d.stops.filter((s) => s.id !== stopId)
      }))
    }));

    showToast(`已刪除「${deletedItem.location}」`, () => {
      // Undo callback
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((d) => {
          if (d.id === originalDayId && deletedItem) {
            const newStops = [...d.stops];
            newStops.splice(originalIndex, 0, deletedItem);
            return { ...d, stops: newStops };
          }
          return d;
        })
      }));
    });
  };

  // Reorder stops within a day (Drag & Drop or Move Up/Down)
  const handleReorderStops = (dayId: string, startIndex: number, endIndex: number) => {
    setTrip((prev) => {
      const updatedDays = prev.days.map((d) => {
        if (d.id !== dayId) return d;
        const newStops = [...d.stops];
        const [movedItem] = newStops.splice(startIndex, 1);
        newStops.splice(endIndex, 0, movedItem);
        return { ...d, stops: newStops };
      });
      return { ...prev, days: updatedDays };
    });
  };

  // Move stop to another day directly
  const handleMoveStopToDay = (stopId: string, targetDayId: string) => {
    if (!requireEdit()) return;
    setTrip((prev) => {
      let movedStop: ItineraryItem | null = null;
      prev.days.forEach((d) => {
        const found = d.stops.find((s) => s.id === stopId);
        if (found) movedStop = found;
      });
      if (!movedStop) return prev;

      const updatedDays = prev.days.map((d) => {
        if (d.id === targetDayId && movedStop) {
          return { ...d, stops: [...d.stops, movedStop] };
        }
        return { ...d, stops: d.stops.filter((s) => s.id !== stopId) };
      });
      return { ...prev, days: updatedDays };
    });
    showToast(`行程已成功移動到所選日程！`);
  };

  // Toggle completed status
  const handleToggleComplete = (stopId: string) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) => ({
        ...d,
        stops: d.stops.map((s) =>
          s.id === stopId ? { ...s, completed: !s.completed } : s
        )
      }))
    }));
  };

  // ================= DAYS MANAGEMENT =================
  const handleAddDay = () => {
    if (!requireEdit()) return;
    const nextDayNum = trip.days.length + 1;
    // 依上一天推算下一天（處理月底與跨年進位）
    const lastDay = trip.days[trip.days.length - 1];
    const next = getNextDayInfo(lastDay?.date, trip.startDate);
    const nextDate = next?.date ?? `1/${nextDayNum + 1}`;
    const nextWeek = next?.week ?? 'SUN';

    const newDay: DayPlan = {
      id: `day-${Date.now()}`,
      date: nextDate,
      week: nextWeek,
      title: `第 ${nextDayNum} 天行程安排`,
      desc: '規劃充實而從容的一日，享受旅行的每分每秒。',
      stamp: `青森冬旅 · DAY ${nextDayNum}`,
      mapRegions: ['aomo'],
      stops: []
    };

    setTrip((prev) => ({
      ...prev,
      days: [...prev.days, newDay]
    }));

    setActiveDayIndex(trip.days.length);
    showToast(`已新增 Day ${nextDayNum} (${nextDate})`);
  };

  const handleRequestDeleteDay = (index: number) => {
    if (!requireEdit()) return;
    if (trip.days.length <= 1) {
      showToast('至少需要保留一天日程');
      return;
    }
    const day = trip.days[index];
    if (!day) return;
    setDayToDelete({ index, day });
  };

  const handleConfirmDeleteDay = () => {
    if (!dayToDelete) return;
    const { index } = dayToDelete;
    const removedDay = trip.days.find((d) => d.id === dayToDelete.day.id);
    if (!removedDay || trip.days.length <= 1) {
      setDayToDelete(null);
      return;
    }
    const originalIndex = index;

    setTrip((prev) => ({
      ...prev,
      days: prev.days.filter((d) => d.id !== removedDay.id)
    }));

    setActiveDayIndex((curr) => {
      if (curr >= trip.days.length - 1) return Math.max(0, trip.days.length - 2);
      return curr;
    });

    setDayToDelete(null);

    showToast(`已刪除 Day ${originalIndex + 1} (${removedDay.date || removedDay.title})`, () => {
      setTrip((prev) => {
        const restored = [...prev.days];
        restored.splice(originalIndex, 0, removedDay);
        return { ...prev, days: restored };
      });
      setActiveDayIndex(originalIndex);
    });
  };

  const handleDuplicateDay = (index: number) => {
    if (!requireEdit()) return;
    const dayToClone = trip.days[index];
    const clonedDay: DayPlan = {
      ...dayToClone,
      id: `day-${Date.now()}`,
      title: `${dayToClone.title} (副本)`,
      stamp: `${dayToClone.stamp || '旅行手帳'} (副本)`,
      stops: dayToClone.stops.map((s) => ({
        ...s,
        id: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      }))
    };

    const newDays = [...trip.days];
    newDays.splice(index + 1, 0, clonedDay);

    setTrip((prev) => ({ ...prev, days: newDays }));
    setActiveDayIndex(index + 1);
    showToast(`已成功複製 Day ${index + 1} 至下一日程`);
  };

  const handleMoveDay = (fromIndex: number, toIndex: number) => {
    if (!requireEdit()) return;
    if (toIndex < 0 || toIndex >= trip.days.length) return;
    const newDays = [...trip.days];
    const [moved] = newDays.splice(fromIndex, 1);
    newDays.splice(toIndex, 0, moved);
    setTrip((prev) => ({ ...prev, days: newDays }));
    setActiveDayIndex(toIndex);
  };

  const handleOpenEditDayInfo = (index: number) => {
    if (!requireEdit()) return;
    setEditingDayIndex(index);
    setEditingDay(trip.days[index] || null);
    setIsDayModalOpen(true);
  };

  const handleSaveDayInfo = (updatedDay: DayPlan) => {
    if (!canEdit || !editingDay) return;
    const { stops: _stops, ...edits } = changedFields(editingDay, updatedDay);
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.id === updatedDay.id ? { ...d, ...edits } : d))
    }));
    showToast(`已儲存第 ${editingDayIndex + 1} 天概況資訊`);
  };

  // ================= OTHER UPDATES =================
  const handleUpdateFlights = (flights: FlightInfo[]) => {
    if (!requireEdit()) return;
    setTrip((prev) => ({ ...prev, flights }));
    showToast('航班資訊已更新');
  };

  const handleUpdateStays = (stays: Accommodation[]) => {
    if (!requireEdit()) return;
    setTrip((prev) => ({ ...prev, stays }));
    showToast('住宿資料已更新');
  };

  const handleUpdateChecklist = (checklist: ChecklistItem[]) => {
    if (!requireEdit()) return;
    setTrip((prev) => ({ ...prev, checklist }));
  };

  const handleUpdateWinterNote = (winterNote: string) => {
    if (!requireEdit()) return;
    setTrip((prev) => ({ ...prev, winterNote }));
    showToast('已更新冬季旅遊注意事項');
  };

  const handleUpdateTripSettings = (updated: Partial<TripPlan>) => {
    if (!canEdit || !settingsTrip) return;
    setTrip((prev) => ({ ...prev, ...changedFields(settingsTrip, { ...settingsTrip, ...updated }) }));
    showToast('手帳封面與旅程設定已儲存');
  };

  const handleUpdateWeatherCity = (weatherCityKey: string) => {
    setPrivateInfo((prev) => ({ ...prev, weatherCityKey }));
  };

  const handleSaveEmergencyInfo = (emergencyInfo: EmergencyInfo) => {
    setPrivateInfo((prev) => ({ ...prev, emergencyInfo }));
    showToast('緊急聯絡與保險備忘已存在這台裝置');
  };

  // 只換回行程、航班與住宿；準備清單、提醒與個資都保留
  const handleResetToDefault = () => {
    if (!requireEdit()) return;
    const { days, flights, stays } = initialTripData;
    setTrip((prev) => ({ ...prev, days, flights, stays }));
    setActiveDayIndex(0);
    showToast('已還原為內建行程，可在「同步與修改紀錄」復原');
  };

  const handleImportTrip = (imported: TripPlan) => {
    if (!requireEdit()) return;
    setTrip(imported);
    const info = imported.emergencyInfo;
    if (info && Object.values(info).some(Boolean)) {
      setPrivateInfo((prev) => ({ ...prev, emergencyInfo: info }));
    }
    setActiveDayIndex(0);
  };

  const openTripSettings = () => {
    if (requireEdit()) setSettingsTrip(trip);
  };

  return (
    <div className={`min-h-screen flex flex-col bg-[#f5f1e8] text-[#242824] ${canEdit ? '' : 'read-only'}`}>
      {/* Shell Layout: Left Rail + Main Content */}
      <div className="w-full max-w-[1440px] mx-auto flex flex-col lg:grid lg:grid-cols-[180px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)] min-h-screen">
        {/* Navigation Rail */}
        <NavigationRail
          trip={trip}
          shared={shared}
          onOpenAddStop={handleOpenAddStop}
          onOpenTripSettings={openTripSettings}
          onOpenBackupModal={() => setIsBackupOpen(true)}
          onOpenCloudModal={() => setIsCloudModalOpen(true)}
          onOpenPrintView={() => setIsPrintViewOpen(true)}
          onOpenEmergencyModal={() => setIsEmergencyModalOpen(true)}
        />

        {/* Main Content Area */}
        <main className="min-w-0 px-4 sm:px-6 md:px-10 lg:px-12 py-6 sm:py-8 lg:py-10 space-y-8">
          {/* Hero Section & Flights */}
          <HeroSection
            trip={trip}
            shared={shared}
            onEditTrip={openTripSettings}
            onUpdateFlights={handleUpdateFlights}
            onOpenCloud={() => setIsCloudModalOpen(true)}
          />

          {/* Daily Itinerary Section */}
          <section id="itinerary" className="pt-2">
            {/* Section Title */}
            <div className="flex items-baseline justify-between border-b border-[#d9d3c8] pb-2.5 mb-5">
              <h2 className="font-serif-tc text-2xl sm:text-3xl font-semibold tracking-wide text-[#242824] flex items-baseline gap-3">
                每日行程
                <small className="font-sans-tc text-xs font-normal text-[#777a74] tracking-[0.2em]">
                  DAILY PLAN
                </small>
              </h2>
              <div className="text-xs font-serif-tc text-[#777a74]">
                第 {activeDayIndex + 1} 天 / 共 {trip.days.length} 天
              </div>
            </div>

            {/* Day Tabs */}
            <DayTabs
              days={trip.days}
              activeDayIndex={activeDayIndex}
              onSelectDay={(idx) => setActiveDayIndex(idx)}
              onAddDay={handleAddDay}
              onDeleteDay={handleRequestDeleteDay}
              onDuplicateDay={handleDuplicateDay}
              onMoveDay={handleMoveDay}
              onEditDayInfo={handleOpenEditDayInfo}
            />

            {/* 2-Column Grid: Timeline (1.65fr) & Side Column (.85fr) */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)] gap-8 items-start">
              {/* Left Column: Itinerary Timeline */}
              <div className="min-w-0">
                {currentDay && (
                  <DayPanel
                    day={currentDay}
                    dayIndex={activeDayIndex}
                    totalDays={trip.days.length}
                    allDays={trip.days}
                    onAddStop={handleOpenAddStop}
                    onEditStop={handleOpenEditStop}
                    onDeleteStop={handleDeleteStop}
                    onReorderStops={handleReorderStops}
                    onToggleComplete={handleToggleComplete}
                    onEditDay={() => handleOpenEditDayInfo(activeDayIndex)}
                    onMoveStopToDay={handleMoveStopToDay}
                    onDeleteDay={handleRequestDeleteDay}
                  />
                )}
              </div>

              {/* Right Column: Map, Stays, Checklist, Advisory */}
              <div className="min-w-0">
                <SideColumn
                  currentDay={currentDay}
                  currentDayIndex={activeDayIndex}
                  allDays={trip.days}
                  mapNodes={trip.mapNodes}
                  stays={trip.stays}
                  checklist={trip.checklist}
                  winterNote={trip.winterNote}
                  weatherCityKey={trip.weatherCityKey}
                  onSelectDay={(idx) => setActiveDayIndex(idx)}
                  onUpdateStays={handleUpdateStays}
                  onUpdateChecklist={handleUpdateChecklist}
                  onUpdateWinterNote={handleUpdateWinterNote}
                  onUpdateWeatherCity={handleUpdateWeatherCity}
                  onOpenEmergency={() => setIsEmergencyModalOpen(true)}
                />
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="border-t border-[#d9d3c8] pt-6 pb-8 text-xs text-[#777a74] flex flex-col sm:flex-row justify-between items-center gap-3 font-serif-tc">
            <span>{trip.title} · 旅行規劃手帳 © {new Date().getFullYear()}</span>
            <span>静けさを、旅する。在白色的季節遇見最靜謐的旅程</span>
          </footer>
        </main>
      </div>

      {/* Undo / Feedback Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#242824] text-[#fffdf8] px-4 py-2.5 shadow-2xl flex items-center gap-4 text-xs font-serif-tc border border-[#3c423c] animate-in slide-in-from-bottom-2 duration-150">
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button
              onClick={() => {
                toast.undoAction?.();
                setToast(null);
              }}
              className="text-[#bc553b] hover:underline font-bold"
            >
              復原 (Undo)
            </button>
          )}
        </div>
      )}

      {/* Stop Edit Modal (Add or Edit) */}
      <StopEditModal
        isOpen={isStopModalOpen}
        onClose={() => setIsStopModalOpen(false)}
        onSave={handleSaveStop}
        initialItem={editingStop}
        currentDayId={currentDay?.id || trip.days[0]?.id}
        allDays={trip.days}
      />

      {/* Day Edit Modal */}
      <DayEditModal
        isOpen={isDayModalOpen}
        onClose={() => setIsDayModalOpen(false)}
        onSave={handleSaveDayInfo}
        day={editingDay}
        dayIndex={editingDayIndex}
        availableNodes={trip.mapNodes}
        totalDays={trip.days.length}
        onDeleteDay={handleRequestDeleteDay}
      />

      {/* In-App Confirm Delete Day Modal */}
      {dayToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#d9d3c8] shadow-2xl p-6 relative">
            <h3 className="font-serif-tc text-lg font-bold text-[#bc553b] flex items-center gap-2 mb-2">
              <Trash2 className="w-5 h-5 text-[#bc553b]" />
              <span>確認刪除日程</span>
            </h3>
            <p className="font-sans-tc text-sm text-[#242824] leading-relaxed mb-3">
              確定要刪除 <strong>Day {dayToDelete.index + 1}（{dayToDelete.day.date} · {dayToDelete.day.title}）</strong> 嗎？
            </p>
            {dayToDelete.day.stops.length > 0 && (
              <div className="bg-[#fbf0f0] border border-[#f1d0d0] text-xs text-[#bc553b] p-3 mb-4 leading-relaxed font-sans-tc">
                ⚠️ 此天內安排的 <strong>{dayToDelete.day.stops.length} 個行程景點</strong> 將會一併移除。
                <div className="text-[11px] text-[#777a74] mt-1">（刪除後仍可點擊畫面下方「復原」按鈕立即還原）</div>
              </div>
            )}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#d9d3c8]">
              <button
                type="button"
                onClick={() => setDayToDelete(null)}
                className="px-4 py-2 text-xs font-serif-tc text-[#777a74] hover:text-[#242824] hover:bg-[#f5f1e8] border border-[#d9d3c8] transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteDay}
                className="px-5 py-2 text-xs font-serif-tc text-white bg-[#bc553b] hover:bg-[#a64730] transition-colors shadow-xs tracking-wider"
              >
                確認刪除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Trip Settings Modal */}
      {settingsTrip && (
        <TripSettingsModal
          isOpen
          onClose={() => setSettingsTrip(null)}
          trip={settingsTrip}
          onSave={handleUpdateTripSettings}
        />
      )}

      {/* Backup and Restore Modal */}
      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        trip={trip}
        canEdit={canEdit}
        onImportTrip={handleImportTrip}
        onResetToDefault={handleResetToDefault}
      />

      {/* Print / PDF Friendly Booklet View */}
      {isPrintViewOpen && (
        <PrintView
          trip={trip}
          onClose={() => setIsPrintViewOpen(false)}
        />
      )}

      {/* 同步狀態、修改紀錄、與 Claude 交換行程 */}
      {isCloudModalOpen && <SyncModal shared={shared} onClose={() => setIsCloudModalOpen(false)} />}

      {/* Emergency Assistance & Japanese Phrases Modal */}
      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        emergencyInfo={trip.emergencyInfo}
        onSaveEmergencyInfo={handleSaveEmergencyInfo}
      />
    </div>
  );
}
