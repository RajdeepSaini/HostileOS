import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type SVGProps } from "react";
import wallpaper from "../assets/wallpaper.jpg";
import { cn } from "../utils/cn";
import { Countulator } from "./apps/Countulator";
import { EdgeBrowser } from "./apps/EdgeBrowser";
import {
  createInitialFs,
  DO_NOT_OPEN_TEXT,
  ERROR_LOG_TEXT,
  VIRTUAL_LOCATIONS,
  type FsNode,
} from "./apps/explorer/fsData";
import { FileExplorer } from "./apps/FileExplorer";
import { InkPad, type ShakeSignal } from "./apps/InkPad";
import { MathDial } from "./apps/MathDial";
import { PhysicsWindow } from "./desktop/PhysicsWindow";
import { computeWindowMass, TASKBAR_HEIGHT, type AppId, type WindowInstance } from "./desktop/types";
import { HostileCloseDialog } from "./dialogs/HostileCloseDialog";
import {
  BatteryIcon,
  CalculatorIcon,
  ChatIcon,
  ChevronUpIcon,
  CloseIcon,
  CloudSunIcon,
  DocumentIcon,
  EdgeIcon,
  FolderIcon,
  MonitorIcon,
  NotepadIcon,
  PersonGlyph,
  PhoneLinkIcon,
  PhotosIcon,
  PowerIcon,
  RecycleBinFullIcon,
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
} from "./icons";
import { MenuRow } from "./win11/Field";
import type { HostileActionKind } from "./win11/Window";

interface Props {
  /** Replay the boot sequence (testing). */
  onRestart: () => void;
  /** Return to the sign-in screen. */
  onLock: () => void;
}

type IconComp = ComponentType<SVGProps<SVGSVGElement>>;

interface PinnedItem {
  label: string;
  icon: IconComp;
  appId?: AppId;
  windowId?: string;
  initialPath?: string;
}

const PINNED: PinnedItem[] = [
  { label: "Edge", icon: EdgeIcon, appId: "edge" },
  { label: "File Explorer", icon: FolderIcon, appId: "explorer", initialPath: VIRTUAL_LOCATIONS.HOME },
  { label: "This PC", icon: MonitorIcon, appId: "explorer", windowId: "explorer:this-pc", initialPath: VIRTUAL_LOCATIONS.THIS_PC },
  { label: "Notepad", icon: NotepadIcon, appId: "notepad" },
  { label: "Phone Link", icon: PhoneLinkIcon, appId: "phone" },
  { label: "Calculator", icon: CalculatorIcon, appId: "calculator" },
  { label: "Recycle Bin", icon: RecycleBinIcon, appId: "explorer", windowId: "explorer:recycle-bin", initialPath: VIRTUAL_LOCATIONS.RECYCLE_BIN },
  { label: "Settings", icon: SettingsIcon },
  { label: "Microsoft Store", icon: StoreIcon },
  { label: "Photos", icon: PhotosIcon },
  { label: "Terminal", icon: TerminalIcon },
];

const TASKBAR_APPS: { appId: AppId; label: string; icon: IconComp }[] = [
  { appId: "edge", label: "Microsoft Edge", icon: EdgeIcon },
  { appId: "explorer", label: "File Explorer", icon: FolderIcon },
  { appId: "notepad", label: "Notepad", icon: NotepadIcon },
  { appId: "phone", label: "Phone Link", icon: PhoneLinkIcon },
  { appId: "calculator", label: "Calculator", icon: CalculatorIcon },
];

const RECOMMENDED = [
  { label: "DO_NOT_OPEN.txt", meta: "Desktop", icon: DocumentIcon, fileText: DO_NOT_OPEN_TEXT },
  { label: "Final_Error_Report.log", meta: "Documents", icon: DocumentIcon, fileText: ERROR_LOG_TEXT },
  { label: "Never Gonna Give You Up.mp4", meta: "Videos", icon: VideoIcon },
];

interface DesktopIconItem {
  label: string;
  icon: IconComp;
  appId?: AppId;
  windowId?: string;
  initialPath?: string;
  isRecycleBin?: boolean;
  file?: { name: string; text: string };
}

const DESKTOP_ICONS: DesktopIconItem[] = [
  { label: "This PC", icon: MonitorIcon, appId: "explorer", windowId: "explorer:this-pc", initialPath: VIRTUAL_LOCATIONS.THIS_PC },
  { label: "Recycle Bin", icon: RecycleBinIcon, appId: "explorer", windowId: "explorer:recycle-bin", initialPath: VIRTUAL_LOCATIONS.RECYCLE_BIN, isRecycleBin: true },
  { label: "Microsoft Edge", icon: EdgeIcon, appId: "edge" },
  { label: "DO_NOT_OPEN.txt", icon: DocumentIcon, file: { name: "DO_NOT_OPEN.txt", text: DO_NOT_OPEN_TEXT } },
  { label: "Notepad", icon: NotepadIcon, appId: "notepad" },
  { label: "Phone Link", icon: PhoneLinkIcon, appId: "phone" },
  { label: "Calculator", icon: CalculatorIcon, appId: "calculator" },
];

const APP_SPECS: Record<
  AppId,
  { title: string; width: number; height: number; minWidth: number; minHeight: number; resizable: boolean }
> = {
  notepad: {
    title: "Untitled - Notepad",
    width: 740,
    height: 550,
    minWidth: 420,
    minHeight: 380,
    resizable: true,
  },
  phone: {
    title: "Phone Link",
    width: 760,
    height: 530,
    minWidth: 320,
    minHeight: 420,
    resizable: true,
  },
  calculator: {
    title: "Calculator",
    width: 340,
    height: 510,
    minWidth: 280,
    minHeight: 380,
    resizable: true,
  },
  explorer: {
    title: "File Explorer",
    width: 880,
    height: 560,
    minWidth: 460,
    minHeight: 340,
    resizable: true,
  },
  edge: {
    title: "New tab — Bing - Microsoft Edge",
    width: 960,
    height: 610,
    minWidth: 500,
    minHeight: 360,
    resizable: true,
  },
};

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const EMPTY_SHAKE: ShakeSignal = { count: 0, intensity: 0 };

function renderAppIcon(appId: AppId, className = "h-4 w-4", explorerLoc?: string, binHasItems?: boolean) {
  switch (appId) {
    case "notepad":
      return <NotepadIcon className={className} />;
    case "phone":
      return <PhoneLinkIcon className={className} />;
    case "calculator":
      return <CalculatorIcon className={className} />;
    case "edge":
      return <EdgeIcon className={className} />;
    case "explorer":
      if (explorerLoc === VIRTUAL_LOCATIONS.RECYCLE_BIN) {
        return binHasItems ? <RecycleBinFullIcon className={className} /> : <RecycleBinIcon className={className} />;
      }
      if (explorerLoc === VIRTUAL_LOCATIONS.THIS_PC) {
        return <MonitorIcon className={className} />;
      }
      return <FolderIcon className={className} />;
  }
}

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
  const [now, setNow] = useState(() => new Date());

  // Window Manager state
  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [closeTarget, setCloseTarget] = useState<{ id: string; title: string; attempt: number } | null>(null);
  const [closeFailures, setCloseFailures] = useState<Record<string, number>>({});
  const [shakeSignals, setShakeSignals] = useState<Record<string, ShakeSignal>>({});
  const [dryNotepads, setDryNotepads] = useState<Record<string, boolean>>({});
  const [windowMasses, setWindowMasses] = useState<Record<string, number>>({});
  const [explorerLocations, setExplorerLocations] = useState<Record<string, string>>({});
  const [anyWindowDragging, setAnyWindowDragging] = useState(false);

  // Shared virtual filesystem for all File Explorer / Recycle Bin windows
  const [fsNodes, setFsNodes] = useState<FsNode[]>(() => createInitialFs());
  const [cDriveFreeBytes, setCDriveFreeBytes] = useState(14);
  const [edgeNavRequest, setEdgeNavRequest] = useState<{ url: string; nonce: number } | null>(null);
  const edgeNavNonceRef = useRef(1);

  const recycledCount = useMemo(
    () => fsNodes.filter((n) => n.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN).length,
    [fsNodes],
  );

  const nextZRef = useRef(10);
  const spawnCountRef = useRef(0);
  const closeAttemptRef = useRef(0);
  const toastTimer = useRef(0);

  const clock = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const dateLine = now.toLocaleDateString(undefined, { month: "numeric", day: "numeric", year: "numeric" });

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  const closeAll = useCallback(() => {
    setStartOpen(false);
    setPowerOpen(false);
    setCalendarOpen(false);
    setTrayOpen(false);
    setUserOpen(false);
    setMenu(null);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeAll]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      showToast("Welcome back. Everything we're collecting is stored safely. Forever.");
    }, 1400);
    return () => window.clearTimeout(t);
  }, [showToast]);

  const focusWindow = useCallback(
    (id: string) => {
      closeAll();
      setFocusedId((cur) => (cur === id ? cur : id));
      setWindows((prev) => {
        const target = prev.find((w) => w.id === id);
        if (!target) return prev;
        const maxZ = prev.reduce((m, w) => (w.zIndex > m ? w.zIndex : m), 0);
        if (!target.minimized && target.zIndex === maxZ) return prev;
        const z = ++nextZRef.current;
        return prev.map((w) => (w.id === id ? { ...w, zIndex: z, minimized: false } : w));
      });
    },
    [closeAll],
  );

  const openWindow = useCallback(
    (
      appId: AppId,
      opts?: {
        id?: string;
        title?: string;
        fileName?: string;
        initialText?: string;
        initialPath?: string;
        initialUrl?: string;
      },
    ) => {
      closeAll();
      const id = opts?.id ?? appId;
      const z = ++nextZRef.current;

      setWindows((prev) => {
        const existing = prev.find((w) => w.id === id);
        if (existing) {
          return prev.map((w) => (w.id === id ? { ...w, minimized: false, zIndex: z } : w));
        }

        const spec = APP_SPECS[appId];
        const vw = window.innerWidth;
        const vh = Math.max(240, window.innerHeight - TASKBAR_HEIGHT);
        const width = Math.min(spec.width, Math.max(280, vw - 24));
        const height = Math.min(spec.height, Math.max(300, vh - 24));

        // Cascade cleanly near center while leaving desktop icons visible on the left.
        const idx = spawnCountRef.current++ % 5;
        const baseX = Math.max(12, Math.round((vw - width) / 2) + (idx - 1) * 34);
        const baseY = Math.max(12, Math.round((vh - height) / 2) + (idx - 1) * 24);
        const initialX = Math.max(0, Math.min(vw - width, baseX));
        const initialY = Math.max(0, Math.min(vh - height, baseY));

        const next: WindowInstance = {
          id,
          appId,
          title: opts?.title ?? spec.title,
          width,
          height,
          minWidth: Math.min(spec.minWidth, width),
          minHeight: Math.min(spec.minHeight, height),
          initialX,
          initialY,
          zIndex: z,
          minimized: false,
          maximized: false,
          resizable: spec.resizable,
          payload:
            appId === "notepad"
              ? { fileName: opts?.fileName ?? "Untitled.txt", initialText: opts?.initialText ?? "" }
              : appId === "explorer"
                ? { initialPath: opts?.initialPath ?? VIRTUAL_LOCATIONS.THIS_PC }
                : appId === "edge"
                  ? { initialUrl: opts?.initialUrl }
                  : undefined,
        };
        return [...prev, next];
      });
      setFocusedId(id);
    },
    [closeAll],
  );

  const openTextFile = useCallback(
    (fileName: string, text: string) => {
      openWindow("notepad", {
        id: `notepad:${fileName}`,
        title: `${fileName} - Notepad`,
        fileName,
        initialText: text,
      });
    },
    [openWindow],
  );

  const openUrlInEdge = useCallback(
    (url: string) => {
      const edgeExists = windows.some((w) => w.id === "edge");
      openWindow("edge", { initialUrl: url });
      if (edgeExists) {
        setEdgeNavRequest({ url, nonce: edgeNavNonceRef.current++ });
      }
    },
    [openWindow, windows],
  );

  const updateWindowTitle = useCallback((id: string, title: string) => {
    setWindows((prev) => {
      const target = prev.find((w) => w.id === id);
      if (!target || target.title === title) return prev;
      return prev.map((w) => (w.id === id ? { ...w, title } : w));
    });
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
    setFocusedId((cur) => (cur === id ? null : cur));
  }, []);

  const toggleMaximize = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w)));
  }, []);

  const setMaximized = useCallback((id: string, value: boolean) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: value } : w)));
  }, []);

  const resizeWindow = useCallback((id: string, width: number, height: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, width, height } : w)));
  }, []);

  const requestClose = useCallback((win: WindowInstance) => {
    const attempt = closeAttemptRef.current++;
    setCloseTarget({ id: win.id, title: win.title, attempt });
  }, []);

  const confirmClose = useCallback(() => {
    if (!closeTarget) return;
    const { id, title } = closeTarget;
    setWindows((prev) => prev.filter((w) => w.id !== id));
    setFocusedId((cur) => (cur === id ? null : cur));
    setCloseTarget(null);
    setCloseFailures((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setDryNotepads((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setWindowMasses((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setExplorerLocations((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    showToast(`Fine. "${title}" is closed. Happy now?`);
  }, [closeTarget, showToast]);

  const keepOpen = useCallback(
    (reason: "button" | "dismiss") => {
      if (!closeTarget) return;
      const { id } = closeTarget;
      setCloseFailures((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
      setCloseTarget(null);
      showToast(
        reason === "button"
          ? "Got it — keeping the window open, just like you asked."
          : "Closing canceled. You seemed unsure.",
      );
    },
    [closeTarget, showToast],
  );

  const handleHostileAction = useCallback(
    (kind: HostileActionKind) => {
      if (kind === "swapped-min") {
        showToast("Minimize? We thought you meant maximize. (The buttons are totally fine.)");
      } else if (kind === "swapped-max") {
        showToast("Maximize? Sure — tucked it safely down in the taskbar for you.");
      } else if (kind === "decoy-close") {
        showToast("Nice try — that was the decoy ×. The real one moved to the left.");
      }
    },
    [showToast],
  );

  const handleShake = useCallback((id: string, intensity: number) => {
    setShakeSignals((prev) => ({
      ...prev,
      [id]: { count: (prev[id]?.count ?? 0) + 1, intensity },
    }));
  }, []);

  const handleTaskbarAppClick = (appId: AppId) => {
    const matching = windows.filter((w) => w.appId === appId);
    if (matching.length === 0) {
      openWindow(appId);
      return;
    }
    if (matching.length === 1) {
      const only = matching[0];
      if (!only.minimized && focusedId === only.id) {
        minimizeWindow(only.id);
      } else {
        focusWindow(only.id);
      }
      return;
    }
    // Multiple instances (e.g., two Notepad files): cycle cleanly to the next one.
    const sorted = [...matching].sort((a, b) => a.zIndex - b.zIndex);
    const target = sorted[0];
    focusWindow(target.id);
  };

  const launchDesktopIcon = (item: DesktopIconItem) => {
    if (item.file) {
      openTextFile(item.file.name, item.file.text);
      return;
    }
    if (item.appId) {
      openWindow(item.appId, { id: item.windowId, initialPath: item.initialPath });
      return;
    }
    showToast(`${item.label} is a placeholder. Nothing here was harmed.`);
  };

  const onContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, sub: null });
    setStartOpen(false);
  };

  const visibleCount = windows.filter((w) => !w.minimized).length;

  return (
    <div className="fixed inset-0 animate-fade-in-slow select-none overflow-hidden bg-black font-sans text-white">
      {/* Wallpaper */}
      <img
        src={wallpaper}
        alt=""
        draggable={false}
        onClick={() => {
          setSelected(null);
          setFocusedId(null);
          closeAll();
        }}
        onContextMenu={onContextMenu}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Desktop icons */}
      <div className="absolute left-2 top-2 z-[1] flex max-h-[calc(100vh-64px)] flex-col flex-wrap content-start gap-1">
        {DESKTOP_ICONS.map((item) => {
          const Icon = item.isRecycleBin && recycledCount > 0 ? RecycleBinFullIcon : item.icon;
          const isSelected = selected === item.label;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setSelected(item.label)}
              onDoubleClick={() => launchDesktopIcon(item)}
              onKeyDown={(e) => {
                if (e.key === "Enter") launchDesktopIcon(item);
              }}
              className={cn(
                "flex w-[88px] flex-col items-center gap-1 rounded-[4px] p-2 text-center outline-none transition-colors hover:bg-white/10",
                isSelected && "bg-white/25 ring-1 ring-white/40 hover:bg-white/25",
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

      {/* ───────────────── Window Manager Layer ───────────────── */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[48px] top-0 z-10 overflow-hidden">
        {windows.map((win) => {
          const massKg = windowMasses[win.id] ?? computeWindowMass(win.width, win.height);
          const isDry = win.appId === "notepad" && !!dryNotepads[win.id];
          const titleBarExtra = isDry ? (
            <span className="ml-1 inline-flex animate-shake-hint items-center rounded-full bg-[#FDE7E9] px-2 py-0.5 text-[10.5px] font-medium text-[#A4262C]">
              ← Shake to refill →
            </span>
          ) : undefined;

          return (
            <PhysicsWindow
              key={win.id}
              win={win}
              icon={renderAppIcon(
                win.appId,
                "h-4 w-4",
                explorerLocations[win.id] ?? win.payload?.initialPath,
                recycledCount > 0,
              )}
              isFocused={focusedId === win.id && !win.minimized}
              suppressBodyPointer={anyWindowDragging}
              onFocus={() => focusWindow(win.id)}
              onMinimize={() => minimizeWindow(win.id)}
              onToggleMaximize={() => toggleMaximize(win.id)}
              onSetMaximized={(v) => setMaximized(win.id, v)}
              onRequestClose={() => requestClose(win)}
              onResize={(w, h) => resizeWindow(win.id, w, h)}
              onHostileAction={handleHostileAction}
              onDragActivityChange={setAnyWindowDragging}
              onMassChange={(m) =>
                setWindowMasses((prev) => (prev[win.id] === m ? prev : { ...prev, [win.id]: m }))
              }
              onShake={win.appId === "notepad" ? (intensity) => handleShake(win.id, intensity) : undefined}
              titleBarExtra={titleBarExtra}
            >
              {win.appId === "notepad" && (
                <InkPad
                  fileName={win.payload?.fileName ?? "Untitled.txt"}
                  initialText={win.payload?.initialText ?? ""}
                  massKg={massKg}
                  shakeSignal={shakeSignals[win.id] ?? EMPTY_SHAKE}
                  onDryChange={(dry) =>
                    setDryNotepads((prev) => (prev[win.id] === dry ? prev : { ...prev, [win.id]: dry }))
                  }
                  onToast={showToast}
                />
              )}
              {win.appId === "phone" && <MathDial onToast={showToast} />}
              {win.appId === "calculator" && <Countulator />}
              {win.appId === "explorer" && (
                <FileExplorer
                  initialPath={win.payload?.initialPath ?? VIRTUAL_LOCATIONS.THIS_PC}
                  nodes={fsNodes}
                  setNodes={setFsNodes}
                  cDriveFreeBytes={cDriveFreeBytes}
                  setCDriveFreeBytes={setCDriveFreeBytes}
                  onOpenTextFile={openTextFile}
                  onOpenUrl={openUrlInEdge}
                  onTitleChange={(title, locId) => {
                    updateWindowTitle(win.id, title);
                    setExplorerLocations((prev) => (prev[win.id] === locId ? prev : { ...prev, [win.id]: locId }));
                  }}
                  onToast={showToast}
                />
              )}
              {win.appId === "edge" && (
                <EdgeBrowser
                  initialUrl={win.payload?.initialUrl}
                  navigateRequest={edgeNavRequest}
                  onTitleChange={(title) => updateWindowTitle(win.id, title)}
                  onToast={showToast}
                />
              )}
            </PhysicsWindow>
          );
        })}
      </div>

      {/* ───────────────── Taskbar ───────────────── */}
      <div className="absolute inset-x-0 bottom-0 z-30 flex h-[48px] items-center justify-between border-t border-black/[0.06] bg-[#F3F3F3]/85 px-2 text-black/80 backdrop-blur-2xl">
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
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 sm:flex"
          >
            <SearchIcon className="h-[19px] w-[19px]" />
          </button>
          <button
            type="button"
            aria-label="Task view"
            onClick={() =>
              showToast(
                windows.length === 0
                  ? "No open windows. Just the wallpaper, staring back."
                  : `${windows.length} window${windows.length === 1 ? "" : "s"} open (${visibleCount} visible). All of them are heavy.`,
              )
            }
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 md:flex"
          >
            <TaskViewIcon className="h-[19px] w-[19px]" />
          </button>
          <button
            type="button"
            aria-label="Widgets"
            onClick={() => showToast("Widgets: a clock, and the fact that you clicked this.")}
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 lg:flex"
          >
            <WidgetsIcon className="h-[19px] w-[19px]" />
          </button>
          <button
            type="button"
            aria-label="Chat"
            onClick={() => showToast("You have 1 unread message. It's from us. It's rude.")}
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] hover:bg-black/5 xl:flex"
          >
            <ChatIcon className="h-[19px] w-[19px]" />
          </button>

          {/* Real pinned hostile apps */}
          {TASKBAR_APPS.map(({ appId, label, icon: Icon }) => {
            const matching = windows.filter((w) => w.appId === appId);
            const isOpen = matching.length > 0;
            const isActive = matching.some((w) => w.id === focusedId && !w.minimized);
            return (
              <button
                key={appId}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => handleTaskbarAppClick(appId)}
                className={cn(
                  "relative flex h-10 w-10 items-center justify-center rounded-[4px] transition-colors hover:bg-black/5",
                  isActive && "bg-white/65 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.05)] hover:bg-white/80",
                )}
              >
                <Icon className="h-[22px] w-[22px]" />
                {isOpen && (
                  <span
                    className={cn(
                      "absolute bottom-0.5 left-1/2 h-[3px] -translate-x-1/2 rounded-full transition-all duration-150",
                      isActive ? "w-[16px] bg-[#005FB8]" : "w-[6px] bg-black/45",
                    )}
                  />
                )}
              </button>
            );
          })}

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
                onClick={() => showToast("All 4,281 apps. Five of them work. You're welcome.")}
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
              {PINNED.map(({ label, icon, appId, windowId, initialPath }) => {
                const Icon =
                  initialPath === VIRTUAL_LOCATIONS.RECYCLE_BIN && recycledCount > 0 ? RecycleBinFullIcon : icon;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      if (appId) {
                        openWindow(appId, { id: windowId, initialPath });
                      } else {
                        showToast(`${label} — placeholder. Beautifully pointless.`);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 rounded-[4px] px-1 py-3 hover:bg-black/[0.06]"
                  >
                    <Icon className="h-8 w-8" />
                    <span className="max-w-[80px] truncate text-center text-[12px] leading-4">{label}</span>
                  </button>
                );
              })}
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
                {RECOMMENDED.map(({ label, meta, icon: Icon, fileText }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      if (fileText) {
                        openTextFile(label, fileText);
                      } else {
                        showToast(`Opening ${label}. Just kidding.`);
                      }
                    }}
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
          className="fixed z-50 w-[240px] animate-fade-in overflow-visible rounded-lg border border-black/10 bg-white/97 py-1 text-black/90 shadow-[0_12px_40px_rgba(0,0,0,0.32)] backdrop-blur-2xl"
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
                      if (o === "Text Document") {
                        openWindow("notepad");
                      } else {
                        showToast(`New ${o} created. It will be deleted by Thursday.`);
                      }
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

      {/* ───────────────── Hostile Dual-Negative Close Dialog ───────────────── */}
      {closeTarget && (
        <HostileCloseDialog
          windowTitle={closeTarget.title}
          attemptIndex={closeTarget.attempt}
          failedAttempts={closeFailures[closeTarget.id] ?? 0}
          onConfirmClose={confirmClose}
          onKeepOpen={keepOpen}
        />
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
