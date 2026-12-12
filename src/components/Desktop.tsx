import { useEffect, useMemo, useRef, useState } from "react";
import wallpaper from "../assets/wallpaper.jpg";
import { cn } from "../utils/cn";
import {
  ChatIcon,
  ChevronUpIcon,
  CloseIcon,
  CloudSunIcon,
  DocumentIcon,
  EdgeIcon,
  FolderIcon,
  MonitorIcon,
  PersonGlyph,
  PhotosIcon,
  PowerIcon,
  RecycleBinIcon,
  SearchIcon,
  SettingsIcon,
  StartIcon,
  StoreIcon,
  TaskViewIcon,
  TerminalIcon,
  VideoIcon,
  VolumeIcon,
  WidgetsIcon,
  WifiIcon,
  BatteryIcon,
} from "./icons";
import { MenuRow } from "./win11/Field";

interface Props {
  /** Replay the boot sequence (testing). */
  onRestart: () => void;
  /** Return to the sign-in screen. */
  onLock: () => void;
}

const PINNED = [
  { label: "Edge", icon: EdgeIcon, accent: "#1C6DD0" },
  { label: "File Explorer", icon: FolderIcon, accent: "#F7C948" },
  { label: "Microsoft Store", icon: StoreIcon, accent: "#7C9BD1" },
  { label: "Photos", icon: PhotosIcon, accent: "#4E8FE0" },
  { label: "Settings", icon: SettingsIcon, accent: "#6E7B8B" },
  { label: "Terminal", icon: TerminalIcon, accent: "#2B2B2B" },
];

const RECOMMENDED = [
  { label: "DO_NOT_OPEN.txt", meta: "Desktop", icon: DocumentIcon },
  { label: "Never Gonna Give You Up.mp4", meta: "Videos", icon: VideoIcon },
  { label: "Final_Error_Report.log", meta: "System", icon: DocumentIcon },
];

const DESKTOP_ICONS = [
  { label: "This PC", icon: MonitorIcon },
  { label: "Recycle Bin", icon: RecycleBinIcon },
  { label: "DO_NOT_OPEN.txt", icon: DocumentIcon },
];

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function CalendarPanel() {
  const today = new Date();
  const monthLabel = today.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const cells = useMemo(() => {
    const list: (number | null)[] = [];
    for (let i = 0; i < offset; i++) list.push(null);
    for (let d = 1; d <= days; d++) list.push(d);
    return list;
  }, [offset, days]);

  return (
    <div className="w-[320px] animate-rise-in rounded-lg border border-black/10 bg-white/97 p-5 text-black/90 shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
      <div className="text-[14px] font-semibold">{monthLabel}</div>
      <div className="mt-3 grid grid-cols-7 gap-y-1 text-center text-[12px] text-black/50">
        {WEEKDAYS.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-y-1 text-center text-[13px]">
        {cells.map((d, i) => (
          <div
            key={i}
            className={cn(
              "flex h-8 items-center justify-center rounded-full",
              d === today.getDate() && "bg-[#005FB8] font-semibold text-white",
              d === null && "opacity-0",
            )}
          >
            {d}
          </div>
        ))}
      </div>
      <div className="mt-4 border-t border-black/10 pt-3 text-[12px] text-black/55">
        3 meetings · 1 dentist · 0 regrets
      </div>
    </div>
  );
}

export function Desktop({ onRestart, onLock }: Props) {
  const [startOpen, setStartOpen] = useState(false);
  const [powerOpen, setPowerOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; sub: string | null } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [userOpen, setUserOpen] = useState(false);

  const toastTimer = useRef(0);
  const now = new Date();
  const clock = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const dateLine = now.toLocaleDateString(undefined, { month: "numeric", day: "numeric", year: "numeric" });

  useEffect(
    () => () => {
      window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  };

  const closeAll = () => {
    setStartOpen(false);
    setPowerOpen(false);
    setCalendarOpen(false);
    setTrayOpen(false);
    setUserOpen(false);
    setMenu(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      showToast("Welcome back. Everything we're collecting is stored safely. Forever.");
    }, 1400);
    return () => window.clearTimeout(t);
  }, []);

  const onContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, sub: null });
    setStartOpen(false);
  };

  return (
    <div className="fixed inset-0 animate-fade-in-slow select-none overflow-hidden bg-black font-sans text-white">
      {/* Wallpaper */}
      <img
        src={wallpaper}
        alt=""
        draggable={false}
        onContextMenu={onContextMenu}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Desktop icons */}
      <div className="absolute left-2 top-2 grid grid-cols-[repeat(auto-fill,88px)] gap-1">
        {DESKTOP_ICONS.map((item) => {
          const Icon = item.icon;
          const isSelected = selected === item.label;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setSelected(item.label)}
              onDoubleClick={() =>
                showToast(
                  item.label === "DO_NOT_OPEN.txt"
                    ? "You opened it. It's just the text 'DO NOT OPEN'. We're as surprised as you are."
                    : `${item.label} is a placeholder. Nothing here was harmed.`,
                )
              }
              className={cn(
                "flex w-[88px] flex-col items-center gap-1 rounded-[2px] p-2 text-center",
                isSelected && "bg-white/25 ring-1 ring-white/40",
              )}
            >
              <Icon className="h-10 w-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
              <span className="text-[12px] leading-4 text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.8)]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ───────────────── Taskbar ───────────────── */}
      <div className="absolute inset-x-0 bottom-0 z-30 flex h-[48px] items-center justify-between bg-[#F3F3F3]/85 px-2 text-black/80 backdrop-blur-2xl">
        {/* left */}
        <div className="flex flex-1 items-center gap-1">
          <button
            type="button"
            onClick={() => showToast("21°C. Mild. Untrustworthy.")}
            className="hidden items-center gap-2 rounded-[4px] px-2 py-1 text-[12px] hover:bg-black/5 sm:flex"
          >
            <CloudSunIcon className="h-5 w-5" />
            <span className="tabular-nums">21°C</span>
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setUserOpen((v) => !v);
                setStartOpen(false);
              }}
              className="flex items-center gap-2 rounded-[4px] px-2 py-1 text-[12px] hover:bg-black/5"
            >
              <PersonGlyph className="h-6 w-6 text-black/60" />
              <span className="hidden md:inline">HostileOS User</span>
            </button>
            {userOpen && (
              <div className="absolute bottom-11 left-0 w-56 animate-rise-in overflow-hidden rounded-lg border border-black/10 bg-white/97 p-1 text-black/90 shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
                <MenuRow
                  onClick={() => {
                    setUserOpen(false);
                    onLock();
                  }}
                >
                  Lock
                </MenuRow>
                <MenuRow
                  onClick={() => {
                    setUserOpen(false);
                    onRestart();
                  }}
                >
                  Restart
                </MenuRow>
              </div>
            )}
          </div>
        </div>

        {/* center */}
        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
          <button
            type="button"
            aria-label="Start"
            onClick={() => {
              setStartOpen((v) => !v);
              setPowerOpen(false);
              setCalendarOpen(false);
              setTrayOpen(false);
              setToast(null);
            }}
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5",
              startOpen && "bg-black/10",
            )}
          >
            <StartIcon className="h-[22px] w-[22px] text-[#0A5FC6]" />
          </button>
          <button
            type="button"
            aria-label="Search"
            onClick={() => showToast("Search found 0 results. It also searched itself.")}
            className="flex h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5"
          >
            <SearchIcon className="h-[19px] w-[19px]" />
          </button>
          <button
            type="button"
            aria-label="Task view"
            onClick={() => showToast("No other windows. Just this one. And the one you imagined.")}
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 sm:flex"
          >
            <TaskViewIcon className="h-[19px] w-[19px]" />
          </button>
          <button
            type="button"
            aria-label="Widgets"
            onClick={() => showToast("Widgets: a clock, and the fact that you clicked this.")}
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 md:flex"
          >
            <WidgetsIcon className="h-[19px] w-[19px]" />
          </button>
          <button
            type="button"
            aria-label="Chat"
            onClick={() => showToast("You have 1 unread message. It's from us. It's rude.")}
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 lg:flex"
          >
            <ChatIcon className="h-[19px] w-[19px]" />
          </button>
          {PINNED.slice(0, 3).map(({ label, icon: Icon, accent }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={() => showToast(`${label} — this is a placeholder. We ran out of budget.`)}
              className="relative hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 md:flex"
            >
              <Icon className="h-[21px] w-[21px]" />
              <span className="absolute bottom-0.5 left-1/2 h-[3px] w-[16px] -translate-x-1/2 rounded-full bg-black/45" />
              <span className="sr-only" style={{ color: accent }} />
            </button>
          ))}
        </div>

        {/* right */}
        <div className="flex flex-1 items-center justify-end gap-1">
          <div className="relative">
            <button
              type="button"
              aria-label="System tray"
              onClick={() => {
                setTrayOpen((v) => !v);
                setStartOpen(false);
                setCalendarOpen(false);
              }}
              className="hidden h-10 items-center gap-2 rounded-[4px] px-2 hover:bg-black/5 md:flex"
            >
              <ChevronUpIcon className="h-4 w-4" />
              <WifiIcon className="h-4 w-4" />
              <VolumeIcon className="h-4 w-4" />
              <BatteryIcon className="h-4 w-4" />
            </button>
            {trayOpen && (
              <div className="absolute bottom-11 right-0 w-[320px] animate-rise-in rounded-lg border border-black/10 bg-white/97 p-4 text-black/90 shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Wi-Fi", icon: WifiIcon, on: true },
                    { label: "Sound", icon: VolumeIcon, on: false },
                    { label: "Battery", icon: BatteryIcon, on: true },
                  ].map(({ label, icon: Icon, on }) => (
                    <div
                      key={label}
                      className="flex flex-col items-center gap-1.5 rounded-md border border-black/10 p-3 text-[12px]"
                    >
                      <Icon className={cn("h-5 w-5", on ? "text-[#0A5FC6]" : "text-black/40")} />
                      {label}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between rounded-md bg-black/[0.04] px-3 py-2 text-[12px]">
                  <span>Brightness</span>
                  <span className="h-1 w-24 rounded-full bg-black/15">
                    <span className="block h-1 w-16 rounded-full bg-[#0A5FC6]" />
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-md bg-black/[0.04] px-3 py-2 text-[12px]">
                  <span>Volume</span>
                  <span className="h-1 w-24 rounded-full bg-black/15">
                    <span className="block h-1 w-3 rounded-full bg-[#0A5FC6]" />
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setCalendarOpen((v) => !v);
              setStartOpen(false);
              setTrayOpen(false);
            }}
            className="flex h-10 flex-col items-end justify-center rounded-[4px] px-2 text-[12px] leading-[14px] hover:bg-black/5"
          >
            <span className="tabular-nums">{clock}</span>
            <span className="hidden tabular-nums sm:inline">{dateLine}</span>
          </button>
        </div>
      </div>

      {/* ───────────────── Start menu ───────────────── */}
      {startOpen && (
        <div className="absolute bottom-[56px] left-1/2 z-40 -translate-x-1/2">
          <div className="w-[640px] max-w-[94vw] animate-rise-in rounded-lg border border-black/10 bg-[#FDFDFD]/96 p-6 text-black/90 shadow-[0_16px_56px_rgba(0,0,0,0.35)] backdrop-blur-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-full border border-black/25 bg-white px-3 text-[13px] text-black/50">
              <SearchIcon className="h-4 w-4 shrink-0 text-black/50" />
              <span className="truncate">Search for apps, settings, and documents</span>
            </div>
            <button
              type="button"
              onClick={() => showToast("All 4,281 apps. None of them work.")}
              className="h-8 rounded-full border border-black/25 px-4 text-[13px] hover:bg-black/5"
            >
              All apps
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <span className="text-[14px] font-semibold">Pinned</span>
            <button
              type="button"
              onClick={() => showToast("All apps >")}
              className="text-[13px] text-black/60 hover:underline"
            >
              All apps &gt;
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-6">
            {PINNED.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => showToast(`${label} — placeholder. Beautifully pointless.`)}
                className="flex flex-col items-center gap-1.5 rounded-[4px] px-1 py-3 hover:bg-black/[0.06]"
              >
                <Icon className="h-8 w-8" />
                <span className="max-w-[80px] truncate text-center text-[12px] leading-4">{label}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 border-t border-black/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold">Recommended</span>
              <button
                type="button"
                onClick={() => showToast("More recommended files. Fewer regrets.")}
                className="text-[13px] text-black/60 hover:underline"
              >
                More &gt;
              </button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {RECOMMENDED.map(({ label, meta, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => showToast(`Opening ${label}. Just kidding.`)}
                  className="flex items-center gap-3 rounded-[4px] px-2 py-2 text-left hover:bg-black/[0.06]"
                >
                  <Icon className="h-7 w-7 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] leading-4">{label}</span>
                    <span className="block truncate text-[11px] leading-4 text-black/50">{meta}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-4">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10">
                <PersonGlyph className="h-5 w-5" />
              </span>
              <span className="text-[13px]">HostileOS User</span>
            </div>
            <div className="relative">
              <button
                type="button"
                aria-label="Power"
                onClick={() => setPowerOpen((v) => !v)}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-black/[0.07]",
                  powerOpen && "bg-black/10",
                )}
              >
                <PowerIcon className="h-4 w-4" />
              </button>
              {powerOpen && (
                <div className="absolute bottom-10 right-0 z-50 w-56 animate-rise-in overflow-hidden rounded-lg border border-black/10 bg-white/97 p-1 shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
                  <MenuRow
                    onClick={() => {
                      closeAll();
                      showToast("Sleep is not supported. Try again, but louder.");
                    }}
                  >
                    Sleep
                  </MenuRow>
                  <MenuRow
                    onClick={() => {
                      closeAll();
                      showToast("Shutting down. (Not shutting down.)");
                    }}
                  >
                    Shut down
                  </MenuRow>
                  <MenuRow
                    onClick={() => {
                      closeAll();
                      onRestart();
                    }}
                  >
                    Restart
                  </MenuRow>
                  <div className="px-3 pb-1.5 pt-1 text-[11px] leading-4 text-black/50">
                    Restart replays the boot sequence. For testing. Obviously.
                  </div>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────── Calendar flyout ───────────────── */}
      {calendarOpen && (
        <div className="absolute bottom-[56px] right-3 z-40">
          <CalendarPanel />
        </div>
      )}

      {/* ───────────────── Desktop right-click menu ───────────────── */}
      {menu && (
        <div
          className="fixed z-50 w-[240px] animate-fade-in overflow-hidden rounded-lg border border-black/10 bg-white/97 py-1 text-black/90 shadow-[0_12px_40px_rgba(0,0,0,0.32)] backdrop-blur-2xl"
          style={{ left: Math.min(menu.x, window.innerWidth - 250), top: Math.min(menu.y, window.innerHeight - 340) }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <MenuRow
            chevron
            onClick={() => setMenu((m) => (m ? { ...m, sub: m.sub === "view" ? null : "view" } : m))}
          >
            View
          </MenuRow>
          <MenuRow
            chevron
            onClick={() => setMenu((m) => (m ? { ...m, sub: m.sub === "sort" ? null : "sort" } : m))}
          >
            Sort by
          </MenuRow>
          <MenuRow
            chevron
            onClick={() => setMenu((m) => (m ? { ...m, sub: m.sub === "new" ? null : "new" } : m))}
          >
            New
          </MenuRow>
          <MenuRow onClick={() => showToast("Refreshing. Nothing changes. Ever.")}>Refresh</MenuRow>
          <div className="my-1 h-px bg-black/10" />
          <MenuRow onClick={() => showToast("Display settings: 100% brightness of truth.")}>
            Display settings
          </MenuRow>
          <MenuRow onClick={() => showToast("Personalize: the wallpaper was always going to be this.")}>
            Personalize
          </MenuRow>

          {menu.sub && (
            <div className="absolute left-[236px] top-0 w-[190px] overflow-hidden rounded-lg border border-black/10 bg-white/97 py-1 shadow-[0_12px_40px_rgba(0,0,0,0.32)] backdrop-blur-2xl">
              {menu.sub === "view" &&
                ["Large icons", "Medium icons", "Small icons", "Tiles"].map((o) => (
                  <MenuRow key={o} onClick={() => showToast(`${o} selected. Deeply meaningless.`)}>
                    {o}
                  </MenuRow>
                ))}
              {menu.sub === "sort" &&
                ["Name", "Size", "Item type", "Date modified"].map((o) => (
                  <MenuRow key={o} onClick={() => showToast(`Sorted by ${o}.`)}>
                    {o}
                  </MenuRow>
                ))}
              {menu.sub === "new" &&
                ["Folder", "Shortcut", "Text Document"].map((o) => (
                  <MenuRow
                    key={o}
                    onClick={() => {
                      setMenu(null);
                      showToast(`New ${o} created. It will be deleted by Thursday.`);
                    }}
                  >
                    {o}
                  </MenuRow>
                ))}
            </div>
          )}
        </div>
      )}

      {/* dismiss popovers */}
      {(menu || startOpen || calendarOpen || trayOpen || userOpen || powerOpen) && (
        <button type="button" aria-label="Close" onClick={closeAll} className="fixed inset-0 z-20 cursor-default" />
      )}

      {/* ───────────────── Toast ───────────────── */}
      {toast && (
        <div className="absolute bottom-[60px] right-4 z-50 flex w-[360px] max-w-[92vw] items-start gap-3 animate-rise-in rounded-lg border border-black/10 bg-[#F3F3F3]/97 p-4 text-black/90 shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0A5FC6]">
            <StartIcon className="h-4 w-4 text-white" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold leading-4">HostileOS</span>
            <span className="mt-1 block text-[13px] leading-5 text-black/70">{toast}</span>
          </span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setToast(null)}
            className="rounded-[4px] p-1 text-black/60 hover:bg-black/5"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
