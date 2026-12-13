import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type MouseEvent, type SetStateAction } from "react";
import { cn } from "../../utils/cn";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BroomIcon,
  ChevronRightIcon,
  CloseIcon,
  CloudIcon,
  CopyIcon,
  CutIcon,
  DriveIcon,
  FolderIcon,
  GridIcon,
  HomeIcon,
  InfoIcon,
  ListIcon,
  MonitorIcon,
  PasteIcon,
  PlusIcon,
  RecycleBinFullIcon,
  RecycleBinIcon,
  RefreshIcon,
  RenameIcon,
  ReplayIcon,
  SearchIcon,
  SortIcon,
  TrashIcon,
  UacShieldIcon,
} from "../icons";
import { MenuRow } from "../win11/Field";
import {
  DiskCleanupModal,
  EmptyBinModal,
  FileInUseModal,
  FileTransferModal,
  GuiltDeleteModal,
  PropertiesModal,
  renderFsNodeIcon,
  StackedUacModal,
  type UacRequest,
} from "./explorer/ExplorerDialogs";
import {
  getBinJudgment,
  getBreadcrumbs,
  getLocationLabel,
  isEditableTextFile,
  SEARCH_SPAM_DLLS,
  validateHostileRename,
  VIRTUAL_LOCATIONS,
  type FsNode,
} from "./explorer/fsData";

type SortColumn = "name" | "date" | "type" | "size";
type ViewMode = "details" | "grid";

interface ClipboardState {
  nodeId: string;
  mode: "copy" | "move";
}

interface TransferState {
  node: FsNode;
  mode: "copy" | "move";
  destId: string;
}

interface Props {
  initialPath?: string;
  nodes: FsNode[];
  setNodes: Dispatch<SetStateAction<FsNode[]>>;
  cDriveFreeBytes: number;
  setCDriveFreeBytes: Dispatch<SetStateAction<number>>;
  onOpenTextFile: (fileName: string, text: string) => void;
  onOpenUrl: (url: string) => void;
  onTitleChange?: (title: string, locationId: string) => void;
  onToast: (msg: string) => void;
}

const ABSURD_SORT_LABELS: Record<SortColumn, string> = {
  name: "last letter",
  date: "emotional attachment",
  type: "suspiciousness",
  size: "alphabetical size label",
};

const QUICK_ACCESS_IDS = [
  VIRTUAL_LOCATIONS.DESKTOP,
  VIRTUAL_LOCATIONS.DOCUMENTS,
  VIRTUAL_LOCATIONS.DOWNLOADS,
  VIRTUAL_LOCATIONS.PICTURES,
  VIRTUAL_LOCATIONS.VIDEOS,
  VIRTUAL_LOCATIONS.EMPTY,
];

function isWritableFolder(loc: string, nodes: FsNode[]) {
  if (
    loc === VIRTUAL_LOCATIONS.HOME ||
    loc === VIRTUAL_LOCATIONS.THIS_PC ||
    loc === VIRTUAL_LOCATIONS.RECYCLE_BIN
  ) {
    return false;
  }
  if (loc === VIRTUAL_LOCATIONS.DRIVE_C || loc === VIRTUAL_LOCATIONS.DRIVE_Z) return true;
  return nodes.some((n) => n.id === loc && n.kind === "folder");
}

function getLastLetter(name: string) {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  return (base.trim().slice(-1) || "a").toLowerCase();
}

export function FileExplorer({
  initialPath = VIRTUAL_LOCATIONS.THIS_PC,
  nodes,
  setNodes,
  cDriveFreeBytes,
  setCDriveFreeBytes,
  onOpenTextFile,
  onOpenUrl,
  onTitleChange,
  onToast,
}: Props) {
  const [history, setHistory] = useState<string[]>([initialPath]);
  const [histIdx, setHistIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("details");
  const [sortCol, setSortCol] = useState<SortColumn>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [sortBanner, setSortBanner] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<ClipboardState | null>(null);

  // Search + perpetual green indexing bar
  const [searchQuery, setSearchQuery] = useState("");
  const [indexProgress, setIndexProgress] = useState(0);
  const [showRealMatches, setShowRealMatches] = useState(false);

  // Inline rename
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renameFails, setRenameFails] = useState(0);

  // Modals & context menu
  const [uacRequest, setUacRequest] = useState<UacRequest | null>(null);
  const [diskCleanupOpen, setDiskCleanupOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FsNode | null>(null);
  const [emptyBinOpen, setEmptyBinOpen] = useState(false);
  const [propertiesTarget, setPropertiesTarget] = useState<FsNode | null>(null);
  const [transfer, setTransfer] = useState<TransferState | null>(null);
  const [fileInUse, setFileInUse] = useState<{
    node: FsNode;
    actionWord: "renamed" | "moved";
    onSuccess: () => void;
  } | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; node: FsNode | null } | null>(null);
  const [newMenuOpen, setNewMenuOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const unlockedUntilRef = useRef<Record<string, number>>({});
  const backCountRef = useRef(0);
  const idCounterRef = useRef(1);
  const sortBannerTimer = useRef(0);

  const locationId = history[histIdx] ?? VIRTUAL_LOCATIONS.THIS_PC;
  const locationLabel = getLocationLabel(locationId, nodes);
  const breadcrumbs = useMemo(() => getBreadcrumbs(locationId, nodes), [locationId, nodes]);
  const recycledItems = useMemo(
    () => nodes.filter((n) => n.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN),
    [nodes],
  );

  // Sync window title with current folder.
  const onTitleChangeRef = useRef(onTitleChange);
  onTitleChangeRef.current = onTitleChange;
  useEffect(() => {
    const title =
      locationId === VIRTUAL_LOCATIONS.RECYCLE_BIN
        ? "Recycle Bin"
        : locationId === VIRTUAL_LOCATIONS.THIS_PC
          ? "This PC"
          : `${locationLabel} - File Explorer`;
    onTitleChangeRef.current?.(title, locationId);
  }, [locationId, locationLabel]);

  // Perpetual green indexing bar when searching (creeps asymptotically and never reaches 100%).
  const isSearching = searchQuery.trim().length > 0;
  useEffect(() => {
    if (!isSearching) {
      setIndexProgress(0);
      setShowRealMatches(false);
      return;
    }
    setIndexProgress(12);
    setShowRealMatches(false);
    const matchTimer = window.setTimeout(() => setShowRealMatches(true), 1400);
    const id = window.setInterval(() => {
      setIndexProgress((p) => {
        if (p < 55) return p + 3.2;
        if (p < 80) return p + 0.9;
        if (p < 93) return p + 0.18;
        if (p < 97.5) return p + 0.03;
        return 94.2; // subtly slips back and creeps forever!
      });
    }, 180);
    return () => {
      window.clearTimeout(matchTimer);
      window.clearInterval(id);
    };
  }, [isSearching, searchQuery]);

  useEffect(() => () => window.clearTimeout(sortBannerTimer.current), []);

  const pushLocation = useCallback(
    (targetId: string) => {
      setSelectedId(null);
      setRenamingId(null);
      setRenameError(null);
      setSearchQuery("");
      setCtxMenu(null);
      setNewMenuOpen(false);
      if (history[histIdx] === targetId) return;
      const sliced = history.slice(0, histIdx + 1);
      setHistory([...sliced, targetId]);
      setHistIdx(sliced.length);
    },
    [histIdx, history],
  );

  const navigateTo = useCallback(
    (targetId: string) => {
      const targetNode = nodes.find((n) => n.id === targetId);
      const isProtected = targetId === VIRTUAL_LOCATIONS.DRIVE_Z || !!targetNode?.protected;
      const unlocked = (unlockedUntilRef.current[targetId] ?? 0) > Date.now();

      if (isProtected && !unlocked) {
        const label =
          targetId === VIRTUAL_LOCATIONS.DRIVE_Z
            ? "open Restricted Vault (Z:)"
            : `open protected folder "${targetNode?.name ?? "System32"}"`;
        setUacRequest({
          actionLabel: label,
          programName: "explorer.exe",
          onApprove: () => {
            unlockedUntilRef.current[targetId] = Date.now() + 45_000;
            pushLocation(targetId);
            onToast("Access granted for 45 seconds. Don't breathe on anything.");
          },
          onDeny: () => {
            onToast("Access denied. Probably for the best.");
          },
        });
        return;
      }
      pushLocation(targetId);
    },
    [nodes, onToast, pushLocation],
  );

  // Sabotaged Back (←): jumps 2 steps back or detours somewhere unexpected!
  const handleSabotagedBack = () => {
    if (histIdx <= 0) return;
    setSelectedId(null);
    setRenamingId(null);
    setSearchQuery("");
    const count = ++backCountRef.current;

    if (count % 3 === 0) {
      // Unexpected detour!
      const detours = [
        { id: VIRTUAL_LOCATIONS.RECYCLE_BIN, name: "Recycle Bin" },
        { id: VIRTUAL_LOCATIONS.EMPTY, name: "Empty Folder (Light!)" },
        { id: VIRTUAL_LOCATIONS.PICTURES, name: "Pictures" },
      ].filter((d) => d.id !== locationId);
      const pick = detours[count % detours.length];
      pushLocation(pick.id);
      onToast(`Back button took a scenic detour to ${pick.name}.`);
      return;
    }

    if (histIdx >= 2) {
      // Classic "oops jumped 2 folders back"
      setHistIdx((i) => Math.max(0, i - 2));
      onToast("Back jumped two folders back. (It was feeling enthusiastic.)");
      return;
    }

    setHistIdx((i) => Math.max(0, i - 1));
  };

  const handleForward = () => {
    if (histIdx >= history.length - 1) return;
    setSelectedId(null);
    setRenamingId(null);
    setSearchQuery("");
    setHistIdx((i) => Math.min(history.length - 1, i + 1));
  };

  const handleUp = () => {
    if (breadcrumbs.length >= 2) {
      navigateTo(breadcrumbs[breadcrumbs.length - 2].id);
    } else if (locationId !== VIRTUAL_LOCATIONS.THIS_PC) {
      navigateTo(VIRTUAL_LOCATIONS.THIS_PC);
    }
  };

  const handleSortClick = (col: SortColumn) => {
    const nextAsc = sortCol === col ? !sortAsc : true;
    setSortCol(col);
    setSortAsc(nextAsc);
    const msg = `Sorted by ${ABSURD_SORT_LABELS[col]} (${nextAsc ? "ascending" : "descending"}).`;
    setSortBanner(msg);
    window.clearTimeout(sortBannerTimer.current);
    sortBannerTimer.current = window.setTimeout(() => setSortBanner(null), 3200);
  };

  const visibleNodes = useMemo(() => {
    let list: FsNode[];
    if (isSearching) {
      const q = searchQuery.trim().toLowerCase();
      const realMatches = showRealMatches
        ? nodes.filter(
            (n) =>
              n.parentId !== VIRTUAL_LOCATIONS.RECYCLE_BIN &&
              n.kind !== "dll" &&
              n.name.toLowerCase().includes(q),
          )
        : [];
      // Flood with irrelevant .dll files FIRST!
      list = [...SEARCH_SPAM_DLLS, ...realMatches];
      return list;
    }

    list = nodes.filter((n) => n.parentId === locationId);

    const sorted = [...list].sort((a, b) => {
      // Keep folders slightly grouped only on initial default? No — absurd sorting ignores sanity!
      let cmp = 0;
      if (sortCol === "name") {
        cmp = getLastLetter(a.name).localeCompare(getLastLetter(b.name));
        if (cmp === 0) cmp = a.name.localeCompare(b.name);
      } else if (sortCol === "date") {
        cmp = b.emotionalAttachment - a.emotionalAttachment;
      } else if (sortCol === "type") {
        cmp = b.suspiciousness - a.suspiciousness;
      } else {
        cmp = (a.sizeLabel || "0").localeCompare(b.sizeLabel || "0");
      }
      return sortAsc ? cmp : -cmp;
    });
    return sorted;
  }, [isSearching, locationId, nodes, searchQuery, showRealMatches, sortAsc, sortCol]);

  const selectedNode = useMemo(
    () => visibleNodes.find((n) => n.id === selectedId) ?? nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId, visibleNodes],
  );

  const openNode = (node: FsNode) => {
    if (node.id.startsWith("spam-dll-")) {
      onToast(`${node.name} is an irrelevant system DLL. Why would you open it?`);
      return;
    }
    if (node.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN) {
      onToast(`"${node.name}" refuses to open from the trash. Restore it first.`);
      return;
    }
    if (node.kind === "folder") {
      navigateTo(node.id);
      return;
    }
    if (isEditableTextFile(node)) {
      onOpenTextFile(node.name, node.content ?? "");
      return;
    }
    if (node.kind === "url" && node.url) {
      onOpenUrl(node.url);
      return;
    }
    if (node.kind === "exe") {
      if (node.name.toLowerCase().includes("chrome")) {
        onToast("Microsoft Edge intercepted ChromeSetup.exe for your emotional safety.");
      } else {
        onToast(`"${node.name}" ran in the background and downloaded 0 bytes of RAM.`);
      }
      return;
    }
    if (node.kind === "video") {
      onToast(`Playing "${node.name}" in your head. You're welcome.`);
      return;
    }
    if (node.kind === "image") {
      onToast(`Photos preview: "${node.name}" is staring back at you (${node.vibe}).`);
      return;
    }
    onToast(`Windows can't open "${node.name}". Try asking Bing.`);
  };

  // Start rename — occasionally hits "File in Use" first!
  const beginRename = (node: FsNode) => {
    if (node.id.startsWith("spam-dll-") || node.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN) return;
    if (node.system && node.kind === "folder") {
      onToast(`"${node.name}" is a protected system folder. It likes its name.`);
      return;
    }
    const startInline = () => {
      setViewMode("details");
      setRenamingId(node.id);
      setRenameDraft(node.name);
      setRenameError(null);
      setRenameFails(0);
    };
    // Trigger "File in Use" on first rename of non-folder files half the time (deterministic-ish via name length)
    if (node.kind !== "folder" && node.name.length % 2 === 0) {
      setFileInUse({ node, actionWord: "renamed", onSuccess: () => { setFileInUse(null); startInline(); } });
    } else {
      startInline();
    }
  };

  const commitRename = () => {
    if (!renamingId) return;
    const node = nodes.find((n) => n.id === renamingId);
    if (!node) {
      setRenamingId(null);
      return;
    }
    const nextName = renameDraft.trim();
    if (nextName === node.name) {
      setRenamingId(null);
      setRenameError(null);
      return;
    }
    const err = validateHostileRename(nextName, renameFails);
    if (err) {
      setRenameError(err);
      setRenameFails((f) => f + 1);
      return;
    }
    setNodes((prev) => prev.map((n) => (n.id === renamingId ? { ...n, name: nextName } : n)));
    onToast(
      renameFails >= 2
        ? `Vowel-exemption waiver granted. Renamed to "${nextName}".`
        : `Renamed to "${nextName}". Remarkably consonant-rich.`,
    );
    setRenamingId(null);
    setRenameError(null);
    setRenameFails(0);
  };

  const handleCopy = (node: FsNode, mode: "copy" | "move") => {
    if (node.id.startsWith("spam-dll-")) return;
    setClipboard({ nodeId: node.id, mode });
    onToast(
      mode === "copy"
        ? `Copied "${node.name}". Paste it anywhere to enjoy a dramatic progress bar.`
        : `Cut "${node.name}". Ready to move (eventually).`,
    );
  };

  const handlePaste = () => {
    if (!clipboard) return;
    if (!isWritableFolder(locationId, nodes)) {
      onToast("Can't paste here. Open a real folder like Documents or Desktop.");
      return;
    }
    const src = nodes.find((n) => n.id === clipboard.nodeId);
    if (!src) {
      setClipboard(null);
      return;
    }
    const startTransfer = () => {
      setTransfer({ node: src, mode: clipboard.mode, destId: locationId });
    };
    if (clipboard.mode === "move") {
      setFileInUse({
        node: src,
        actionWord: "moved",
        onSuccess: () => {
          setFileInUse(null);
          startTransfer();
        },
      });
    } else {
      startTransfer();
    }
  };

  const finishTransfer = () => {
    if (!transfer) return;
    const { node, mode, destId } = transfer;
    if (mode === "copy") {
      const dot = node.name.lastIndexOf(".");
      const copyName =
        dot > 0 ? `${node.name.slice(0, dot)} - Copy${node.name.slice(dot)}` : `${node.name} - Copy`;
      const newNode: FsNode = {
        ...node,
        id: `copy-${Date.now()}-${idCounterRef.current++}`,
        parentId: destId,
        name: copyName,
        createdLabel: "After an eternity",
        modifiedLabel: "Just now",
      };
      setNodes((prev) => [...prev, newNode]);
      onToast(`Copied "${copyName}". That only took 4,382 theoretical days.`);
    } else {
      setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, parentId: destId } : n)));
      setClipboard(null);
      onToast(`Moved "${node.name}" to ${getLocationLabel(destId, nodes)}.`);
    }
    setTransfer(null);
  };

  const handleDeleteRequest = (node: FsNode) => {
    if (node.id.startsWith("spam-dll-")) {
      onToast("You can't delete search-spam DLLs. They live here now.");
      return;
    }
    if (node.system && node.kind === "folder") {
      setUacRequest({
        actionLabel: `delete system folder "${node.name}"`,
        programName: "explorer.exe",
        onApprove: () => onToast(`Nice try. "${node.name}" is glued to the motherboard.`),
        onDeny: () => onToast("Wise choice."),
      });
      return;
    }
    if (node.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN) {
      setEmptyBinOpen(true);
      return;
    }
    setDeleteTarget(node);
  };

  const confirmDeleteToBin = () => {
    if (!deleteTarget) return;
    const fromLabel = getLocationLabel(deleteTarget.parentId ?? VIRTUAL_LOCATIONS.DRIVE_C, nodes);
    setNodes((prev) =>
      prev.map((n) =>
        n.id === deleteTarget.id
          ? {
              ...n,
              deletedFromId: n.parentId ?? VIRTUAL_LOCATIONS.DOCUMENTS,
              deletedFromLabel: fromLabel,
              deletedAtLabel: "Just now (heartlessly)",
              parentId: VIRTUAL_LOCATIONS.RECYCLE_BIN,
            }
          : n,
      ),
    );
    setSelectedId(null);
    onToast(`"${deleteTarget.name}" moved to Recycle Bin. It is silently judging you.`);
    setDeleteTarget(null);
  };

  const restoreNode = (node: FsNode) => {
    const dest = node.deletedFromId ?? VIRTUAL_LOCATIONS.DOCUMENTS;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === node.id
          ? {
              ...n,
              parentId: dest,
              deletedFromId: undefined,
              deletedFromLabel: undefined,
              deletedAtLabel: undefined,
            }
          : n,
      ),
    );
    setSelectedId(null);
    onToast(`Restored "${node.name}". It says "we'll talk about this later."`);
  };

  const restoreAll = () => {
    setNodes((prev) =>
      prev.map((n) =>
        n.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN
          ? {
              ...n,
              parentId: n.deletedFromId ?? VIRTUAL_LOCATIONS.DOCUMENTS,
              deletedFromId: undefined,
              deletedFromLabel: undefined,
              deletedAtLabel: undefined,
            }
          : n,
      ),
    );
    onToast("All files restored. The Recycle Bin feels strangely empty inside.");
  };

  const confirmEmptyBin = () => {
    const count = recycledItems.length;
    setNodes((prev) => prev.filter((n) => n.parentId !== VIRTUAL_LOCATIONS.RECYCLE_BIN));
    setCDriveFreeBytes((b) => b + count * 2);
    setEmptyBinOpen(false);
    setSelectedId(null);
    onToast(`Emptied ${count} file${count === 1 ? "" : "s"}. Freed ${count * 2} bytes. Hope it was worth it.`);
  };

  const createNewItem = (kind: "folder" | "text") => {
    setNewMenuOpen(false);
    const dest = isWritableFolder(locationId, nodes) ? locationId : VIRTUAL_LOCATIONS.DOCUMENTS;
    const n = idCounterRef.current++;
    const created: FsNode =
      kind === "folder"
        ? {
            id: `new-folder-${Date.now()}-${n}`,
            parentId: dest,
            name: `New folder (${n})`,
            kind: "folder",
            typeLabel: "File folder",
            sizeBytes: 0,
            sizeLabel: "",
            sizeOnDiskLabel: "1.2 GB",
            createdLabel: "Next Tuesday",
            modifiedLabel: "Just now",
            accessedLabel: "Right now",
            emotionalAttachment: 30,
            suspiciousness: 10,
            vibe: "Fresh & naive",
          }
        : {
            id: `new-txt-${Date.now()}-${n}`,
            parentId: dest,
            name: `New Text Document (${n}).txt`,
            kind: "text",
            typeLabel: "Text Document",
            sizeBytes: 0,
            sizeLabel: "0 KB",
            sizeOnDiskLabel: "4.0 GB",
            createdLabel: "Next Tuesday",
            modifiedLabel: "Just now",
            accessedLabel: "Right now",
            emotionalAttachment: 50,
            suspiciousness: 12,
            vibe: "Blank canvas",
            content: "",
          };
    setNodes((prev) => [...prev, created]);
    if (dest !== locationId) {
      pushLocation(dest);
    }
    setSelectedId(created.id);
    onToast(`Created "${created.name}" (somehow consuming ${created.sizeOnDiskLabel} on disk).`);
  };

  const triggerSystem32CleanupUac = () => {
    setDiskCleanupOpen(false);
    setUacRequest({
      actionLabel: "permanently delete C:\\Windows\\System32 (465.2 GB)",
      programName: "cleanmgr.exe",
      onApprove: () => {
        setCDriveFreeBytes((b) => b + 3);
        onToast(
          "Deleting System32... Access Denied! System32 is currently holding the pixels together. Freed 3 bytes instead.",
        );
      },
      onDeny: () => {
        onToast("Disk Cleanup cancelled. Local Disk (C:) remains aggressively full.");
      },
    });
  };

  const openContextMenu = (e: MouseEvent, node: FsNode | null) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = rootRef.current?.getBoundingClientRect();
    const x = rect ? e.clientX - rect.left : e.clientX;
    const y = rect ? e.clientY - rect.top : e.clientY;
    if (node) setSelectedId(node.id);
    setCtxMenu({ x, y, node });
  };

  const inRecycleBin = locationId === VIRTUAL_LOCATIONS.RECYCLE_BIN;
  const inThisPc = locationId === VIRTUAL_LOCATIONS.THIS_PC;
  const inHome = locationId === VIRTUAL_LOCATIONS.HOME;
  const canPaste = !!clipboard && isWritableFolder(locationId, nodes);

  return (
    <div
      ref={rootRef}
      className="relative flex h-full flex-col select-none bg-[#F9F9F9] text-[13px] text-black/90"
      onClick={() => {
        setCtxMenu(null);
        setNewMenuOpen(false);
      }}
    >
      {/* ── Navigation & Address Bar ── */}
      <div className="flex shrink-0 items-center gap-1 border-b border-black/[0.06] bg-[#F3F3F3] px-2 py-1.5">
        <button
          type="button"
          title="Back (unpredictable)"
          disabled={histIdx <= 0}
          onClick={handleSabotagedBack}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-black/[0.06] disabled:opacity-35"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Forward"
          disabled={histIdx >= history.length - 1}
          onClick={handleForward}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-black/[0.06] disabled:opacity-35"
        >
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Up one level"
          disabled={inThisPc}
          onClick={handleUp}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-black/[0.06] disabled:opacity-35"
        >
          <ArrowUpIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Refresh"
          onClick={() => onToast("Refreshed. Every file is still looking at you.")}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-black/[0.06]"
        >
          <RefreshIcon className="h-3.5 w-3.5" />
        </button>

        {/* Address bar with perpetual green indexing progress bar */}
        <div className="relative flex h-7 min-w-0 flex-1 items-center overflow-hidden rounded-[4px] border border-black/15 bg-white px-2">
          {isSearching && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 animate-index-shimmer transition-[width] duration-200"
              style={{
                width: `${indexProgress.toFixed(2)}%`,
                backgroundImage:
                  "linear-gradient(90deg, rgba(22,163,74,0.28) 0%, rgba(74,222,128,0.44) 50%, rgba(22,163,74,0.28) 100%)",
                backgroundSize: "200% 100%",
              }}
            />
          )}
          <div className="relative z-[1] flex min-w-0 items-center gap-0.5 overflow-hidden text-[12px]">
            {isSearching ? (
              <span className="truncate font-medium text-[#14532D]">
                Search Results in {locationLabel} — Indexing… ({indexProgress.toFixed(1)}%)
              </span>
            ) : (
              breadcrumbs.map((crumb, idx) => (
                <span key={crumb.id} className="flex shrink-0 items-center gap-0.5">
                  {idx > 0 && <ChevronRightIcon className="h-3 w-3 text-black/40" />}
                  <button
                    type="button"
                    onClick={() => navigateTo(crumb.id)}
                    className="rounded-[3px] px-1.5 py-0.5 hover:bg-black/[0.06]"
                  >
                    {crumb.label}
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Search box */}
        <div className="relative flex h-7 w-[170px] shrink-0 items-center rounded-[4px] border border-black/15 bg-white px-2 sm:w-[210px]">
          <SearchIcon className="mr-1.5 h-3.5 w-3.5 shrink-0 text-black/45" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${locationLabel}`}
            className="w-full min-w-0 bg-transparent text-[12px] outline-none placeholder:text-black/45"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery("")}
              className="ml-1 rounded p-0.5 text-black/50 hover:bg-black/[0.06]"
            >
              <CloseIcon className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* ── Command Bar ── */}
      <div className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-black/[0.07] bg-[#F3F3F3]/70 px-2 py-1 text-[12px]">
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setNewMenuOpen((v) => !v);
            }}
            className="inline-flex h-7 items-center gap-1 rounded-[4px] px-2 hover:bg-black/[0.06]"
          >
            <PlusIcon className="h-3.5 w-3.5 text-[#005FB8]" />
            <span>New</span>
          </button>
          {newMenuOpen && (
            <div className="absolute left-0 top-8 z-30 w-44 rounded-lg border border-black/12 bg-white p-1 shadow-lg">
              <MenuRow onClick={() => createNewItem("folder")}>Folder</MenuRow>
              <MenuRow onClick={() => createNewItem("text")}>Text Document</MenuRow>
            </div>
          )}
        </div>

        <span className="mx-1 h-4 w-px bg-black/12" />

        <button
          type="button"
          title="Cut"
          disabled={!selectedNode || inRecycleBin}
          onClick={() => selectedNode && handleCopy(selectedNode, "move")}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-black/[0.06] disabled:opacity-35"
        >
          <CutIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Copy"
          disabled={!selectedNode || inRecycleBin}
          onClick={() => selectedNode && handleCopy(selectedNode, "copy")}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-black/[0.06] disabled:opacity-35"
        >
          <CopyIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title={clipboard ? `Paste (${clipboard.mode})` : "Paste"}
          disabled={!canPaste}
          onClick={handlePaste}
          className={cn(
            "flex h-7 items-center gap-1 rounded-[4px] px-2 hover:bg-black/[0.06] disabled:opacity-35",
            canPaste && "bg-[#005FB8]/10 text-[#004A8F]",
          )}
        >
          <PasteIcon className="h-3.5 w-3.5" />
          {canPaste && <span className="hidden text-[11px] sm:inline">Paste</span>}
        </button>
        <button
          type="button"
          title="Rename"
          disabled={!selectedNode || inRecycleBin}
          onClick={() => selectedNode && beginRename(selectedNode)}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-black/[0.06] disabled:opacity-35"
        >
          <RenameIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Delete"
          disabled={!selectedNode}
          onClick={() => selectedNode && handleDeleteRequest(selectedNode)}
          className="flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[#FDE7E9] hover:text-[#C42B1C] disabled:opacity-35"
        >
          <TrashIcon className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 h-4 w-px bg-black/12" />

        <button
          type="button"
          title="Sort by absurd criteria"
          onClick={() => {
            const cols: SortColumn[] = ["name", "date", "type", "size"];
            handleSortClick(cols[(cols.indexOf(sortCol) + 1) % cols.length]);
          }}
          className="inline-flex h-7 items-center gap-1 rounded-[4px] px-2 hover:bg-black/[0.06]"
        >
          <SortIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sort</span>
        </button>
        <button
          type="button"
          title="Toggle view"
          onClick={() => setViewMode((v) => (v === "details" ? "grid" : "details"))}
          className="inline-flex h-7 items-center gap-1 rounded-[4px] px-2 hover:bg-black/[0.06]"
        >
          {viewMode === "details" ? <GridIcon className="h-3.5 w-3.5" /> : <ListIcon className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">View</span>
        </button>
        <button
          type="button"
          title="Properties"
          disabled={!selectedNode}
          onClick={() => selectedNode && setPropertiesTarget(selectedNode)}
          className="inline-flex h-7 items-center gap-1 rounded-[4px] px-2 hover:bg-black/[0.06] disabled:opacity-35"
        >
          <InfoIcon className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Properties</span>
        </button>

        {/* Contextual actions */}
        {(inThisPc || locationId === VIRTUAL_LOCATIONS.DRIVE_C) && (
          <>
            <span className="mx-1 h-4 w-px bg-black/12" />
            <button
              type="button"
              onClick={() => setDiskCleanupOpen(true)}
              className="inline-flex h-7 items-center gap-1.5 rounded-[4px] bg-[#FDE7E9]/80 px-2.5 font-medium text-[#A4262C] hover:bg-[#FDE7E9]"
            >
              <BroomIcon className="h-3.5 w-3.5" />
              Disk Cleanup
            </button>
          </>
        )}

        {inRecycleBin && (
          <>
            <span className="mx-1 h-4 w-px bg-black/12" />
            <button
              type="button"
              disabled={recycledItems.length === 0}
              onClick={() => setEmptyBinOpen(true)}
              className="inline-flex h-7 items-center gap-1.5 rounded-[4px] px-2.5 text-[#A4262C] hover:bg-[#FDE7E9] disabled:opacity-35"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Empty Recycle Bin
            </button>
            <button
              type="button"
              disabled={recycledItems.length === 0}
              onClick={restoreAll}
              className="inline-flex h-7 items-center gap-1.5 rounded-[4px] px-2.5 hover:bg-black/[0.06] disabled:opacity-35"
            >
              <ReplayIcon className="h-3.5 w-3.5" />
              Restore all
            </button>
            {selectedNode && selectedNode.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN && (
              <button
                type="button"
                onClick={() => restoreNode(selectedNode)}
                className="inline-flex h-7 items-center gap-1 rounded-[4px] bg-[#005FB8]/10 px-2.5 font-medium text-[#004A8F] hover:bg-[#005FB8]/15"
              >
                Restore selected
              </button>
            )}
          </>
        )}
      </div>

      {/* ── Main Split: Sidebar + Content ── */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside className="hidden w-[184px] shrink-0 overflow-y-auto border-r border-black/[0.07] bg-[#F3F3F3]/55 p-1.5 sm:block">
          {[
            { id: VIRTUAL_LOCATIONS.HOME, label: "Home", icon: <HomeIcon className="h-4 w-4 text-[#005FB8]" /> },
            { id: VIRTUAL_LOCATIONS.DESKTOP, label: "Desktop", icon: <FolderIcon className="h-4 w-4" /> },
            { id: VIRTUAL_LOCATIONS.DOCUMENTS, label: "Documents", icon: <FolderIcon className="h-4 w-4" /> },
            { id: VIRTUAL_LOCATIONS.DOWNLOADS, label: "Downloads", icon: <FolderIcon className="h-4 w-4" /> },
            { id: VIRTUAL_LOCATIONS.PICTURES, label: "Pictures", icon: <FolderIcon className="h-4 w-4" /> },
            { id: VIRTUAL_LOCATIONS.VIDEOS, label: "Videos", icon: <FolderIcon className="h-4 w-4" /> },
            { id: VIRTUAL_LOCATIONS.EMPTY, label: "Empty Folder", icon: <FolderIcon className="h-4 w-4 opacity-70" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={cn(
                "flex h-7 w-full items-center gap-2 rounded-[4px] px-2 text-left text-[12.5px] transition-colors",
                locationId === item.id && !isSearching
                  ? "bg-black/[0.08] font-medium"
                  : "hover:bg-black/[0.045]",
              )}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}

          <div className="my-1.5 h-px bg-black/[0.08]" />

          <button
            type="button"
            onClick={() => navigateTo(VIRTUAL_LOCATIONS.THIS_PC)}
            className={cn(
              "flex h-7 w-full items-center gap-2 rounded-[4px] px-2 text-left text-[12.5px]",
              inThisPc && !isSearching ? "bg-black/[0.08] font-medium" : "hover:bg-black/[0.045]",
            )}
          >
            <MonitorIcon className="h-4 w-4 text-black/75" />
            <span className="truncate">This PC</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo(VIRTUAL_LOCATIONS.DRIVE_C)}
            className={cn(
              "flex h-7 w-full items-center gap-2 rounded-[4px] pl-5 pr-2 text-left text-[12px]",
              locationId === VIRTUAL_LOCATIONS.DRIVE_C && !isSearching
                ? "bg-black/[0.08] font-medium"
                : "hover:bg-black/[0.045]",
            )}
          >
            <DriveIcon danger className="h-4 w-4 shrink-0" />
            <span className="truncate">Local Disk (C:)</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo(VIRTUAL_LOCATIONS.SYSTEM32)}
            className={cn(
              "flex h-7 w-full items-center gap-2 rounded-[4px] pl-7 pr-2 text-left text-[12px]",
              locationId === VIRTUAL_LOCATIONS.SYSTEM32 && !isSearching
                ? "bg-black/[0.08] font-medium"
                : "hover:bg-black/[0.045]",
            )}
          >
            <UacShieldIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">System32</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo(VIRTUAL_LOCATIONS.DRIVE_Z)}
            className={cn(
              "flex h-7 w-full items-center gap-2 rounded-[4px] pl-5 pr-2 text-left text-[12px]",
              locationId === VIRTUAL_LOCATIONS.DRIVE_Z && !isSearching
                ? "bg-black/[0.08] font-medium"
                : "hover:bg-black/[0.045]",
            )}
          >
            <UacShieldIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Vault (Z:)</span>
          </button>

          <div className="my-1.5 h-px bg-black/[0.08]" />

          <button
            type="button"
            onClick={() => navigateTo(VIRTUAL_LOCATIONS.RECYCLE_BIN)}
            className={cn(
              "flex h-7 w-full items-center justify-between gap-2 rounded-[4px] px-2 text-left text-[12.5px]",
              inRecycleBin && !isSearching ? "bg-black/[0.08] font-medium" : "hover:bg-black/[0.045]",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              {recycledItems.length > 0 ? (
                <RecycleBinFullIcon className="h-4 w-4 shrink-0" />
              ) : (
                <RecycleBinIcon className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">Recycle Bin</span>
            </span>
            {recycledItems.length > 0 && (
              <span className="rounded-full bg-[#C42B1C]/12 px-1.5 text-[10.5px] font-semibold text-[#A4262C] tabular-nums">
                {recycledItems.length}
              </span>
            )}
          </button>
        </aside>

        {/* Content Pane */}
        <main
          className="relative min-w-0 flex-1 overflow-y-auto bg-white"
          onClick={() => setSelectedId(null)}
          onContextMenu={(e) => openContextMenu(e, null)}
        >
          {sortBanner && (
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#005FB8]/15 bg-[#EBF3FC] px-3 py-1.5 text-[11.5px] text-[#004A8F]">
              <span>{sortBanner}</span>
              <button type="button" onClick={() => setSortBanner(null)} className="hover:underline">
                Dismiss
              </button>
            </div>
          )}

          {/* ── THIS PC VIEW ── */}
          {inThisPc && !isSearching && (
            <div className="space-y-6 p-4">
              <section>
                <h3 className="mb-2.5 text-[12.5px] font-semibold text-black/75">Folders (6)</h3>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  {QUICK_ACCESS_IDS.map((fid) => {
                    const f = nodes.find((n) => n.id === fid);
                    if (!f) return null;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(f.id);
                        }}
                        onDoubleClick={() => navigateTo(f.id)}
                        className={cn(
                          "flex items-center gap-3 rounded-[6px] border border-transparent px-3 py-2 text-left transition-colors hover:bg-black/[0.04]",
                          selectedId === f.id && "border-[#005FB8]/30 bg-[#005FB8]/[0.08]",
                        )}
                      >
                        <FolderIcon className="h-9 w-9 shrink-0" />
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px] font-medium">{f.name}</span>
                          <span className="block truncate text-[11px] text-black/45">{f.vibe}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2.5 text-[12.5px] font-semibold text-black/75">Devices and drives (3)</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {/* Cursed Local Disk (C:) */}
                  <div
                    onDoubleClick={() => navigateTo(VIRTUAL_LOCATIONS.DRIVE_C)}
                    className="animate-angry-drive flex cursor-default flex-col gap-2 rounded-[6px] border border-[#C42B1C]/55 bg-[#FFF5F5] p-3 transition-colors hover:bg-[#FDECEC]"
                  >
                    <div className="flex items-center gap-3">
                      <DriveIcon danger className="h-11 w-11 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-semibold text-[#8E1F14]">
                            Local Disk (C:)
                          </span>
                          <span className="rounded bg-[#C42B1C] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            99.9% FULL
                          </span>
                        </div>
                        <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-[2px] border border-[#C42B1C]/40 bg-white">
                          <div className="h-full w-[99.4%] bg-gradient-to-r from-[#D13438] to-[#A4262C]" />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#8E1F14]/85 tabular-nums">
                          <span>{cDriveFreeBytes} bytes free of 476 GB</span>
                          <span className="text-[10.5px] text-black/45">(12 tiny files)</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 border-t border-[#C42B1C]/15 pt-2">
                      <button
                        type="button"
                        onClick={() => navigateTo(VIRTUAL_LOCATIONS.DRIVE_C)}
                        className="rounded-[4px] border border-black/15 bg-white px-2.5 py-1 text-[11.5px] hover:bg-black/[0.04]"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiskCleanupOpen(true)}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-[#C42B1C]/35 bg-[#C42B1C] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#A4262C]"
                      >
                        <BroomIcon className="h-3 w-3" />
                        Disk Cleanup
                      </button>
                    </div>
                  </div>

                  {/* Restricted Vault (Z:) */}
                  <button
                    type="button"
                    onDoubleClick={() => navigateTo(VIRTUAL_LOCATIONS.DRIVE_Z)}
                    onClick={() => navigateTo(VIRTUAL_LOCATIONS.DRIVE_Z)}
                    className="flex items-center gap-3 rounded-[6px] border border-black/10 bg-[#FAFAFA] p-3 text-left hover:bg-black/[0.03]"
                  >
                    <div className="relative shrink-0">
                      <DriveIcon className="h-11 w-11" />
                      <UacShieldIcon className="absolute -bottom-0.5 -right-0.5 h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium">Restricted Vault (Z:)</div>
                      <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-[2px] border border-black/15 bg-white">
                        <div className="h-full w-[42%] bg-[#005FB8]" />
                      </div>
                      <div className="mt-1 text-[11px] text-black/55">Admin required · 4 UAC prompts</div>
                    </div>
                  </button>

                  {/* OneDrive parody */}
                  <button
                    type="button"
                    onClick={() => onToast("OneDrive is syncing 1 file (0%). Estimated completion: 2031.")}
                    className="flex items-center gap-3 rounded-[6px] border border-black/10 bg-[#FAFAFA] p-3 text-left hover:bg-black/[0.03]"
                  >
                    <CloudIcon className="h-10 w-10 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium">OneDrive - Personal</div>
                      <div className="mt-1 text-[11px] text-black/55">Syncing 1 file since 2019 (0%)</div>
                    </div>
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* ── HOME VIEW ── */}
          {inHome && !isSearching && (
            <div className="space-y-5 p-4">
              <section>
                <h3 className="mb-2 text-[12.5px] font-semibold text-black/75">Quick access</h3>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  {QUICK_ACCESS_IDS.map((fid) => {
                    const f = nodes.find((n) => n.id === fid);
                    if (!f) return null;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onDoubleClick={() => navigateTo(f.id)}
                        onClick={() => navigateTo(f.id)}
                        className="flex items-center gap-2.5 rounded-[6px] border border-black/[0.06] bg-[#FAFAFA] px-3 py-2 text-left hover:bg-[#F0F6FC]"
                      >
                        <FolderIcon className="h-7 w-7 shrink-0" />
                        <span className="truncate text-[12.5px]">{f.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-[12.5px] font-semibold text-black/75">
                  Recent (double-click .txt / .log to open in InkPad)
                </h3>
                <div className="divide-y divide-black/[0.05] rounded-[6px] border border-black/[0.08]">
                  {nodes
                    .filter((n) => isEditableTextFile(n) && n.parentId !== VIRTUAL_LOCATIONS.RECYCLE_BIN)
                    .slice(0, 6)
                    .map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(f.id);
                        }}
                        onDoubleClick={() => openNode(f)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-black/[0.03]",
                          selectedId === f.id && "bg-[#005FB8]/[0.09]",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {renderFsNodeIcon(f, "h-4 w-4 shrink-0")}
                          <span className="truncate text-[12.5px]">{f.name}</span>
                        </span>
                        <span className="shrink-0 text-[11px] text-black/45">{f.modifiedLabel}</span>
                      </button>
                    ))}
                </div>
              </section>
            </div>
          )}

          {/* ── FOLDER / SEARCH / RECYCLE BIN VIEW ── */}
          {(!inThisPc && !inHome) || isSearching ? (
            <div className="flex min-h-full flex-col">
              {inRecycleBin && !isSearching && (
                <div className="flex items-center justify-between gap-3 border-b border-black/[0.08] bg-[#FFF8E6] px-4 py-2.5 text-[12px] text-[#7A4F01]">
                  <span>
                    {recycledItems.length === 0
                      ? "The Recycle Bin is empty. It waits patiently for your next betrayal."
                      : `Recycle Bin is disappointed in you. ${recycledItems.length} file${recycledItems.length === 1 ? " is" : "s are"} silently judging you.`}
                  </span>
                </div>
              )}

              {isSearching && (
                <div className="border-b border-black/[0.06] bg-[#F0FDF4] px-3 py-1.5 text-[11.5px] text-[#166534]">
                  Showing 14 completely unrelated <strong>.dll</strong> files first, as is tradition.{" "}
                  {showRealMatches ? "Scroll down for your actual matches." : "Still thinking about your query…"}
                </div>
              )}

              {locationId === VIRTUAL_LOCATIONS.SYSTEM32 && !isSearching && (
                <div className="border-b border-black/[0.06] bg-[#FFF4CE]/60 px-3 py-1.5 text-[11.5px] text-[#7A5200]">
                  Warning: System32 is packed with DLLs — notice how much heavier this window feels to drag now!
                </div>
              )}

              {visibleNodes.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center p-10 text-center text-black/45">
                  <FolderIcon className="h-12 w-12 opacity-40" />
                  <p className="mt-2 text-[13px] font-medium text-black/60">This folder is empty.</p>
                  {locationId === VIRTUAL_LOCATIONS.EMPTY && (
                    <p className="mt-1 max-w-xs text-[11.5px]">
                      So light! Grab the title bar and enjoy how long your cursor can hold this window up compared
                      to System32.
                    </p>
                  )}
                </div>
              ) : viewMode === "details" ? (
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <thead className="sticky top-0 z-[5] border-b border-black/[0.08] bg-white text-[11.5px] text-black/60">
                    <tr>
                      <th className="w-[42%] font-normal">
                        <button
                          type="button"
                          onClick={() => handleSortClick("name")}
                          title="Actually sorts by last letter"
                          className="flex h-7 w-full items-center gap-1 px-3 hover:bg-black/[0.04]"
                        >
                          Name {sortCol === "name" && <span>{sortAsc ? "↑" : "↓"}</span>}
                        </button>
                      </th>
                      <th className="font-normal">
                        <button
                          type="button"
                          onClick={() => handleSortClick("date")}
                          title="Actually sorts by emotional attachment"
                          className="flex h-7 w-full items-center gap-1 px-2 hover:bg-black/[0.04]"
                        >
                          {inRecycleBin ? "Current judgment" : "Date modified"}{" "}
                          {sortCol === "date" && <span>{sortAsc ? "↑" : "↓"}</span>}
                        </button>
                      </th>
                      <th className="hidden font-normal md:table-cell">
                        <button
                          type="button"
                          onClick={() => handleSortClick("type")}
                          title="Actually sorts by suspiciousness"
                          className="flex h-7 w-full items-center gap-1 px-2 hover:bg-black/[0.04]"
                        >
                          {inRecycleBin ? "Original location" : "Type"}{" "}
                          {sortCol === "type" && <span>{sortAsc ? "↑" : "↓"}</span>}
                        </button>
                      </th>
                      <th className="w-[92px] text-right font-normal">
                        <button
                          type="button"
                          onClick={() => handleSortClick("size")}
                          title="Actually sorts alphabetically by size text"
                          className="flex h-7 w-full items-center justify-end gap-1 px-3 hover:bg-black/[0.04]"
                        >
                          Size {sortCol === "size" && <span>{sortAsc ? "↑" : "↓"}</span>}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleNodes.map((node, idx) => {
                      const isSel = selectedId === node.id;
                      const isCut = clipboard?.mode === "move" && clipboard.nodeId === node.id;
                      const isRenaming = renamingId === node.id;
                      return (
                        <tr
                          key={node.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(node.id);
                          }}
                          onDoubleClick={() => !isRenaming && openNode(node)}
                          onContextMenu={(e) => openContextMenu(e, node)}
                          className={cn(
                            "h-8 border-b border-transparent transition-colors",
                            isSel ? "bg-[#005FB8]/[0.12]" : "hover:bg-black/[0.035]",
                            isCut && "opacity-50",
                          )}
                        >
                          <td className="max-w-0 px-3 py-1">
                            <div className="flex items-center gap-2">
                              {renderFsNodeIcon(node, "h-4 w-4 shrink-0")}
                              {isRenaming ? (
                                <div className="relative min-w-0 flex-1" onClick={(e) => e.stopPropagation()}>
                                  <input
                                    autoFocus
                                    value={renameDraft}
                                    onChange={(e) => {
                                      setRenameDraft(e.target.value);
                                      setRenameError(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") commitRename();
                                      if (e.key === "Escape") {
                                        setRenamingId(null);
                                        setRenameError(null);
                                      }
                                    }}
                                    onBlur={() => {
                                      if (renameError) {
                                        setRenamingId(null);
                                        setRenameError(null);
                                        setRenameFails(0);
                                      } else {
                                        commitRename();
                                      }
                                    }}
                                    className="h-6 w-full rounded-[3px] border border-[#005FB8] bg-white px-1.5 text-[12px] outline-none"
                                  />
                                  {renameError && (
                                    <div className="absolute left-0 top-7 z-20 w-72 rounded-[4px] border border-[#C42B1C]/40 bg-[#FDE7E9] px-2.5 py-1.5 text-[11px] leading-4 text-[#8E1F14] shadow-md">
                                      <div>{renameError}</div>
                                      <div className="mt-1 text-[10px] text-[#8E1F14]/70">
                                        Press Enter to retry · Esc to cancel
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="truncate">
                                  {node.name}
                                  {node.protected && (
                                    <UacShieldIcon className="ml-1 inline h-3 w-3 align-text-bottom" />
                                  )}
                                </span>
                              )}
                            </div>
                          </td>
                          <td
                            className={cn(
                              "max-w-0 truncate px-2 py-1 text-[11.5px]",
                              inRecycleBin ? "italic text-[#7A4F01]" : "text-black/60",
                            )}
                          >
                            {inRecycleBin ? `"${getBinJudgment(node, idx)}"` : node.modifiedLabel}
                          </td>
                          <td className="hidden truncate px-2 py-1 text-[11.5px] text-black/60 md:table-cell">
                            {inRecycleBin ? node.deletedFromLabel ?? "Unknown" : node.typeLabel}
                          </td>
                          <td className="px-3 py-1 text-right text-[11.5px] tabular-nums text-black/60">
                            {node.sizeLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="grid grid-cols-3 gap-2 p-3 sm:grid-cols-4 md:grid-cols-5">
                  {visibleNodes.map((node) => {
                    const isSel = selectedId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(node.id);
                        }}
                        onDoubleClick={() => openNode(node)}
                        onContextMenu={(e) => openContextMenu(e, node)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 rounded-[6px] border border-transparent p-2.5 text-center hover:bg-black/[0.04]",
                          isSel && "border-[#005FB8]/30 bg-[#005FB8]/[0.1]",
                        )}
                      >
                        {renderFsNodeIcon(node, "h-10 w-10")}
                        <span className="line-clamp-2 w-full break-words text-[11.5px] leading-4">
                          {node.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}
        </main>
      </div>

      {/* ── Status Bar ── */}
      <div className="flex h-6 shrink-0 items-center justify-between border-t border-black/[0.07] bg-[#F3F3F3] px-3 text-[11px] text-black/60">
        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            {inThisPc && !isSearching ? "9 items" : `${visibleNodes.length} item${visibleNodes.length === 1 ? "" : "s"}`}
          </span>
          {selectedNode && (
            <>
              <span className="h-3 w-px bg-black/15" />
              <span className="truncate">
                1 item selected {selectedNode.sizeLabel && `· ${selectedNode.sizeLabel}`}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Details"
            onClick={() => setViewMode("details")}
            className={cn("rounded p-0.5", viewMode === "details" && "bg-black/10 text-black")}
          >
            <ListIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Large icons"
            onClick={() => setViewMode("grid")}
            className={cn("rounded p-0.5", viewMode === "grid" && "bg-black/10 text-black")}
          >
            <GridIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* ── Right-click Context Menu ── */}
      {ctxMenu && (
        <div
          className="absolute z-30 w-48 animate-fade-in rounded-lg border border-black/12 bg-white/98 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.22)]"
          style={{
            left: Math.min(ctxMenu.x, (rootRef.current?.clientWidth ?? 500) - 200),
            top: Math.min(ctxMenu.y, (rootRef.current?.clientHeight ?? 400) - 220),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {ctxMenu.node ? (
            ctxMenu.node.parentId === VIRTUAL_LOCATIONS.RECYCLE_BIN ? (
              <>
                <MenuRow
                  onClick={() => {
                    restoreNode(ctxMenu.node!);
                    setCtxMenu(null);
                  }}
                >
                  Restore (forgive)
                </MenuRow>
                <MenuRow
                  onClick={() => {
                    setPropertiesTarget(ctxMenu.node!);
                    setCtxMenu(null);
                  }}
                >
                  Properties
                </MenuRow>
              </>
            ) : (
              <>
                <MenuRow
                  onClick={() => {
                    openNode(ctxMenu.node!);
                    setCtxMenu(null);
                  }}
                >
                  Open
                </MenuRow>
                <div className="my-1 h-px bg-black/10" />
                <MenuRow
                  onClick={() => {
                    handleCopy(ctxMenu.node!, "move");
                    setCtxMenu(null);
                  }}
                >
                  Cut
                </MenuRow>
                <MenuRow
                  onClick={() => {
                    handleCopy(ctxMenu.node!, "copy");
                    setCtxMenu(null);
                  }}
                >
                  Copy
                </MenuRow>
                <MenuRow
                  onClick={() => {
                    beginRename(ctxMenu.node!);
                    setCtxMenu(null);
                  }}
                >
                  Rename
                </MenuRow>
                <MenuRow
                  onClick={() => {
                    handleDeleteRequest(ctxMenu.node!);
                    setCtxMenu(null);
                  }}
                >
                  Delete
                </MenuRow>
                <div className="my-1 h-px bg-black/10" />
                <MenuRow
                  onClick={() => {
                    setPropertiesTarget(ctxMenu.node!);
                    setCtxMenu(null);
                  }}
                >
                  Properties
                </MenuRow>
              </>
            )
          ) : (
            <>
              <MenuRow
                disabled={!canPaste}
                onClick={() => {
                  handlePaste();
                  setCtxMenu(null);
                }}
              >
                Paste
              </MenuRow>
              <MenuRow
                onClick={() => {
                  createNewItem("folder");
                  setCtxMenu(null);
                }}
              >
                New folder
              </MenuRow>
              <MenuRow
                onClick={() => {
                  createNewItem("text");
                  setCtxMenu(null);
                }}
              >
                New Text Document
              </MenuRow>
              <div className="my-1 h-px bg-black/10" />
              <MenuRow
                onClick={() => {
                  onToast("Refreshed. Still 99.9% full.");
                  setCtxMenu(null);
                }}
              >
                Refresh
              </MenuRow>
            </>
          )}
        </div>
      )}

      {/* ── Modals ── */}
      {uacRequest && <StackedUacModal request={uacRequest} onClose={() => setUacRequest(null)} />}

      {diskCleanupOpen && (
        <DiskCleanupModal
          onClose={() => setDiskCleanupOpen(false)}
          onTriggerSystem32Uac={triggerSystem32CleanupUac}
          onMinorClean={() => {
            setCDriveFreeBytes((b) => b + 16);
            onToast("Cleaned 16 bytes! Local Disk (C:) is now 99.99999% full.");
          }}
        />
      )}

      {deleteTarget && (
        <GuiltDeleteModal
          node={deleteTarget}
          onConfirm={confirmDeleteToBin}
          onCancel={() => {
            onToast(`"${deleteTarget.name}" breathes a tiny digital sigh of relief.`);
            setDeleteTarget(null);
          }}
        />
      )}

      {emptyBinOpen && (
        <EmptyBinModal
          items={recycledItems}
          onConfirm={confirmEmptyBin}
          onCancel={() => {
            setEmptyBinOpen(false);
            onToast("The files in the Recycle Bin are cautiously hopeful.");
          }}
        />
      )}

      {transfer && (
        <FileTransferModal
          mode={transfer.mode}
          fileName={transfer.node.name}
          sizeLabel={transfer.node.sizeLabel || "2 KB"}
          fromLabel={getLocationLabel(transfer.node.parentId ?? VIRTUAL_LOCATIONS.DRIVE_C, nodes)}
          toLabel={getLocationLabel(transfer.destId, nodes)}
          onComplete={finishTransfer}
          onCancelled={() => {
            setTransfer(null);
            onToast("Transfer finally cancelled. Letting it finish would've been faster.");
          }}
        />
      )}

      {fileInUse && (
        <FileInUseModal
          node={fileInUse.node}
          actionWord={fileInUse.actionWord}
          onSuccess={fileInUse.onSuccess}
          onCancel={() => setFileInUse(null)}
        />
      )}

      {propertiesTarget && (
        <PropertiesModal node={propertiesTarget} onClose={() => setPropertiesTarget(null)} />
      )}
    </div>
  );
}
