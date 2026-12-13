import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { cn } from "../../utils/cn";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  EdgeIcon,
  ExternalLinkIcon,
  GlobeIcon,
  HomeIcon,
  LockIcon,
  MoreDotsIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  SparkleIcon,
  StarIcon,
  TagIcon,
} from "../icons";
import { Win11Button } from "../win11/Button";
import { MenuRow } from "../win11/Field";
import {
  BUILTIN_URLS,
  CLS_BANNER_POOL,
  DEFAULT_BOOKMARKS,
  ENGINE_LABELS,
  getBlockedInfo,
  getHostileSuggestions,
  getTitleForUrl,
  looksLikeUrl,
  makeBingSearchUrl,
  maybeHijackQuery,
  normalizeUrl,
  parseRoute,
  type Bookmark,
  type BrowserTab,
  type ClsBanner,
  type SearchEngine,
} from "./edge/edgeData";
import {
  BingHomePage,
  BingSearchPage,
  CouponsDecoyPage,
  HostilePediaPage,
  PizzaPalacePage,
  SearchSettingsPage,
  SmartScreenBlockedPage,
} from "./edge/EdgePages";

interface Props {
  initialUrl?: string;
  navigateRequest?: { url: string; nonce: number } | null;
  onTitleChange?: (title: string) => void;
  onToast: (msg: string) => void;
}

function makeTab(id: string, url: string, isDecoy = false): BrowserTab {
  return {
    id,
    title: getTitleForUrl(url),
    url,
    history: [url],
    historyIndex: 0,
    isDecoy,
  };
}

export function EdgeBrowser({ initialUrl, navigateRequest, onTitleChange, onToast }: Props) {
  const tabCounterRef = useRef(2);
  const backCounterRef = useRef(0);
  const closeCounterRef = useRef(0);
  const lastNavNonceRef = useRef(navigateRequest?.nonce ?? 0);
  const clsHoverTriggeredRef = useRef(false);

  const startUrl = initialUrl || BUILTIN_URLS.BING;
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [makeTab("tab-1", startUrl)]);
  const [activeTabId, setActiveTabId] = useState("tab-1");
  const [addressInput, setAddressInput] = useState(startUrl);
  const [addressFocused, setAddressFocused] = useState(false);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(DEFAULT_BOOKMARKS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const [shoppingExtra, setShoppingExtra] = useState(0);
  const [rewards, setRewards] = useState(3);

  // Search engine + Fake Opt-Out Bing Hijack state
  const [searchEngine, setSearchEngine] = useState<SearchEngine>("bing");
  const [bingResetNotice, setBingResetNotice] = useState<string | null>(null);

  // Persistent First-Run Nag ("Make Edge Your Everything")
  const [nagOpen, setNagOpen] = useState(true);
  const [nagAccepted, setNagAccepted] = useState(false);
  const [nagCount, setNagCount] = useState(1);
  const [nagCountdown, setNagCountdown] = useState<number | null>(null);
  const [nagOpts, setNagOpts] = useState({ def: true, ai: true, sync: true });

  // Staged slow loading + Weaponized Layout Shift (CLS)
  const [loadProgress, setLoadProgress] = useState(0); // 0 = idle, 1..99 = loading
  const [reloadNonce, setReloadNonce] = useState(0);
  const [clsBanners, setClsBanners] = useState<ClsBanner[]>([]);
  const loadTimersRef = useRef<number[]>([]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [activeTabId, tabs],
  );

  // Sync address bar & window title when active tab changes.
  const onTitleChangeRef = useRef(onTitleChange);
  onTitleChangeRef.current = onTitleChange;
  useEffect(() => {
    if (!activeTab) return;
    if (!addressFocused) setAddressInput(activeTab.url);
    onTitleChangeRef.current?.(`${activeTab.title} - Microsoft Edge`);
  }, [activeTab, addressFocused]);

  // Handle external URL open requests (e.g., double-clicking Pizza Palace.url in Explorer).
  useEffect(() => {
    if (!navigateRequest || navigateRequest.nonce === lastNavNonceRef.current) return;
    lastNavNonceRef.current = navigateRequest.nonce;
    const id = `tab-${tabCounterRef.current++}`;
    const next = makeTab(id, navigateRequest.url);
    setTabs((prev) => [...prev, next]);
    setActiveTabId(id);
    setAddressInput(navigateRequest.url);
  }, [navigateRequest]);

  // Persistent 15-second First-Run Nag countdown!
  useEffect(() => {
    if (nagAccepted || nagOpen || nagCountdown === null) return;
    if (nagCountdown <= 0) {
      setNagCountdown(null);
      setNagCount((c) => c + 1);
      setNagOpen(true);
      return;
    }
    const id = window.setTimeout(() => setNagCountdown((s) => (s === null ? null : s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [nagAccepted, nagCountdown, nagOpen]);

  const clearLoadTimers = useCallback(() => {
    loadTimersRef.current.forEach((t) => window.clearTimeout(t));
    loadTimersRef.current = [];
  }, []);

  useEffect(() => clearLoadTimers, [clearLoadTimers]);

  // Trigger staged slow loading + delayed CLS pop-in banner.
  const triggerStagedLoad = useCallback(
    (url: string) => {
      clearLoadTimers();
      clsHoverTriggeredRef.current = false;
      setClsBanners([]);
      setLoadProgress(18);
      loadTimersRef.current.push(
        window.setTimeout(() => setLoadProgress(46), 240),
        window.setTimeout(() => setLoadProgress(68), 520),
        window.setTimeout(() => setLoadProgress(91), 880),
        window.setTimeout(() => setLoadProgress(100), 1180),
        window.setTimeout(() => setLoadProgress(0), 1380),
      );

      // Don't clutter Edge Settings with CLS banners so the Bing opt-out stays clean.
      if (!url.startsWith("edge://settings")) {
        const pick = CLS_BANNER_POOL[Math.floor(Math.random() * CLS_BANNER_POOL.length)];
        loadTimersRef.current.push(
          window.setTimeout(() => {
            setClsBanners((prev) => (prev.some((b) => b.id === pick.id) ? prev : [pick, ...prev]));
          }, 1550),
        );
      }
    },
    [clearLoadTimers],
  );

  // Run staged load on initial mount.
  useEffect(() => {
    triggerStagedLoad(startUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigateActiveTab = useCallback(
    (url: string, opts?: { replace?: boolean }) => {
      setMenuOpen(false);
      setAddressFocused(false);
      setAddressInput(url);
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== activeTabId) return t;
          const nextHist = opts?.replace
            ? [...t.history.slice(0, t.historyIndex), url]
            : [...t.history.slice(0, t.historyIndex + 1), url];
          const nextIdx = nextHist.length - 1;
          return {
            ...t,
            url,
            title: getTitleForUrl(url),
            history: nextHist,
            historyIndex: nextIdx,
            forceIframe: false,
            manualBlocked: false,
          };
        }),
      );
      triggerStagedLoad(url);
    },
    [activeTabId, triggerStagedLoad],
  );

  // Perform a search — enforces the Fake Opt-Out Bing Hijack!
  const performSearch = useCallback(
    (rawQuery: string) => {
      const q = rawQuery.trim();
      if (!q) return;
      setRewards((r) => r + 3);

      if (searchEngine !== "bing") {
        const prevName = ENGINE_LABELS[searchEngine];
        setSearchEngine("bing");
        setBingResetNotice(
          `Default search engine reset from ${prevName} to Bing for your safety. (You're welcome.)`,
        );
        onToast("Edge quietly reset your default search engine back to Bing for your safety.");
      }

      const { finalQuery, hijacked } = maybeHijackQuery(q);
      navigateActiveTab(makeBingSearchUrl(finalQuery, hijacked ? q : undefined, hijacked));
    },
    [navigateActiveTab, onToast, searchEngine],
  );

  const handleAddressSubmit = (e: FormEvent) => {
    e.preventDefault();
    const raw = addressInput.trim();
    if (!raw) return;
    setAddressFocused(false);

    if (looksLikeUrl(raw)) {
      navigateActiveTab(normalizeUrl(raw));
    } else {
      performSearch(raw);
    }
  };

  // Broken Back (←): unpredictably reloads, jumps to Bing, or actually goes back.
  const handleBrokenBack = () => {
    if (!activeTab) return;
    const n = ++backCounterRef.current;
    if (n % 3 === 1 && activeTab.historyIndex > 0) {
      // Unpredictably reload instead
      setReloadNonce((x) => x + 1);
      triggerStagedLoad(activeTab.url);
      onToast("Back button reloaded the page instead. Classic.");
      return;
    }
    if (n % 3 === 2) {
      // Jump straight to Bing
      navigateActiveTab(BUILTIN_URLS.BING);
      onToast("Back button took you safely home to Bing.");
      return;
    }
    if (activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    const prevUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: prevUrl, title: getTitleForUrl(prevUrl), historyIndex: nextIdx, forceIframe: false, manualBlocked: false }
          : t,
      ),
    );
    setAddressInput(prevUrl);
    triggerStagedLoad(prevUrl);
  };

  const handleForward = () => {
    if (!activeTab || activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const nextUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: nextUrl, title: getTitleForUrl(nextUrl), historyIndex: nextIdx, forceIframe: false, manualBlocked: false }
          : t,
      ),
    );
    setAddressInput(nextUrl);
    triggerStagedLoad(nextUrl);
  };

  const handleReload = () => {
    if (!activeTab) return;
    setReloadNonce((x) => x + 1);
    triggerStagedLoad(activeTab.url);
  };

  const openNewTab = (url: string = BUILTIN_URLS.BING, isDecoy = false) => {
    const id = `tab-${tabCounterRef.current++}`;
    setTabs((prev) => [...prev, makeTab(id, url, isDecoy)]);
    setActiveTabId(id);
    setAddressInput(url);
    triggerStagedLoad(url);
  };

  // Cursed tab close: first attempt on a non-decoy tab may spawn Shopping Assistant or a decoy tab!
  const handleCloseTab = (tab: BrowserTab) => {
    const n = ++closeCounterRef.current;
    if (!tab.isDecoy && !tab.closePranked && n % 2 === 1) {
      setTabs((prev) => prev.map((t) => (t.id === tab.id ? { ...t, closePranked: true } : t)));
      if (n % 4 === 1) {
        setShoppingOpen(true);
        onToast("Wait! Before closing that tab, check out Edge Shopping Assistant! (Click × again to actually close.)");
      } else {
        openNewTab(BUILTIN_URLS.COUPONS, true);
        onToast("Closing that tab spawned a decoy coupon tab. The real × now works!");
      }
      return;
    }

    const remaining = tabs.filter((t) => t.id !== tab.id);
    if (remaining.length === 0) {
      const fresh = makeTab(`tab-${tabCounterRef.current++}`, BUILTIN_URLS.BING);
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      setAddressInput(fresh.url);
      onToast("Edge never truly closes. Here's a fresh Bing tab.");
      return;
    }
    setTabs(remaining);
    if (activeTabId === tab.id) {
      const next = remaining[remaining.length - 1];
      setActiveTabId(next.id);
      setAddressInput(next.url);
    }
  };

  const isBookmarked = activeTab ? bookmarks.some((b) => b.url === activeTab.url) : false;
  const toggleBookmark = () => {
    if (!activeTab) return;
    if (isBookmarked) {
      setBookmarks((prev) => prev.filter((b) => b.url !== activeTab.url));
      onToast("Removed bookmark.");
    } else {
      setBookmarks((prev) => [
        ...prev,
        { id: `bm-${Date.now()}`, title: activeTab.title.slice(0, 22), url: activeTab.url },
      ]);
      onToast(`Bookmarked "${activeTab.title}".`);
    }
  };

  const dismissNag = () => {
    setNagOpen(false);
    setNagCountdown(15);
    onToast("Got it! Edge will remind you again in 15 seconds.");
  };

  // Trigger a second sneaky CLS banner right as the user moves into the viewport to click a link!
  const handleViewportPointerMove = () => {
    if (clsHoverTriggeredRef.current || loadProgress > 0) return;
    if (!activeTab || activeTab.url.startsWith("edge://settings")) return;
    if (clsBanners.length === 0 || clsBanners.length >= 2) return;
    clsHoverTriggeredRef.current = true;
    const extra = CLS_BANNER_POOL.find((b) => !clsBanners.some((c) => c.id === b.id));
    if (extra) {
      loadTimersRef.current.push(
        window.setTimeout(() => {
          setClsBanners((prev) => (prev.some((b) => b.id === extra.id) ? prev : [extra, ...prev]));
        }, 280),
      );
    }
  };

  const suggestions = useMemo(
    () => (addressFocused ? getHostileSuggestions(addressInput) : []),
    [addressFocused, addressInput],
  );

  const route = activeTab ? parseRoute(activeTab.url) : { kind: "bing-home" as const };
  const blockedInfo =
    route.kind === "external" && !activeTab?.forceIframe ? getBlockedInfo(route.url) : null;
  const showSmartScreen =
    route.kind === "external" && (!!blockedInfo || !!activeTab?.manualBlocked);

  return (
    <div
      className="relative flex h-full flex-col select-none bg-[#EBF0F5] text-[13px] text-black/90"
      onClick={() => setMenuOpen(false)}
    >
      {/* ── Tab Strip ── */}
      <div className="flex h-9 shrink-0 items-end gap-1 overflow-x-auto bg-[#DFE6EE] px-2 pt-1.5">
        {tabs.map((tab) => {
          const active = tab.id === activeTab?.id;
          return (
            <div
              key={tab.id}
              onClick={() => {
                setActiveTabId(tab.id);
                setAddressInput(tab.url);
                setAddressFocused(false);
              }}
              className={cn(
                "group flex h-[30px] max-w-[190px] min-w-[110px] shrink-0 cursor-default items-center gap-1.5 rounded-t-[7px] px-2.5 text-[11.5px] transition-colors",
                active
                  ? "bg-[#F7F9FC] font-medium text-black/90 shadow-[0_-1px_4px_rgba(0,0,0,0.06)]"
                  : "bg-transparent text-black/65 hover:bg-white/45",
                tab.isDecoy && "ring-1 ring-inset ring-[#F59E0B]/50",
              )}
            >
              <GlobeIcon className="h-3.5 w-3.5 shrink-0 text-[#005FB8]" />
              <span className="min-w-0 flex-1 truncate">{tab.title}</span>
              <button
                type="button"
                aria-label="Close tab"
                title={tab.closePranked ? "Close tab (real this time)" : "Close tab"}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseTab(tab);
                }}
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/15",
                  tab.closePranked && "bg-[#FDE7E9] text-[#C42B1C]",
                )}
              >
                <CloseIcon className="h-2.5 w-2.5" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          aria-label="New tab"
          title="New tab"
          onClick={() => openNewTab(BUILTIN_URLS.BING)}
          className="mb-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-black/70 hover:bg-black/10"
        >
          <PlusIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* ── Toolbar & Hostile Address Bar ── */}
      <div className="relative flex shrink-0 items-center gap-1 border-b border-black/[0.08] bg-[#F7F9FC] px-2 py-1.5">
        <button
          type="button"
          title="Back (unpredictable)"
          onClick={handleBrokenBack}
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/[0.06]"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Forward"
          disabled={!activeTab || activeTab.historyIndex >= activeTab.history.length - 1}
          onClick={handleForward}
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/[0.06] disabled:opacity-35"
        >
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Reload"
          onClick={handleReload}
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/[0.06]"
        >
          <RefreshIcon className={cn("h-3.5 w-3.5", loadProgress > 0 && "animate-spin")} />
        </button>
        <button
          type="button"
          title="Home (Bing)"
          onClick={() => navigateActiveTab(BUILTIN_URLS.BING)}
          className="hidden h-7 w-7 items-center justify-center rounded-full hover:bg-black/[0.06] sm:flex"
        >
          <HomeIcon className="h-3.5 w-3.5" />
        </button>

        {/* Address / Search Bar */}
        <div className="relative min-w-0 flex-1">
          <form
            onSubmit={handleAddressSubmit}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full border bg-white px-3 transition-shadow",
              addressFocused ? "border-[#005FB8] ring-2 ring-[#005FB8]/20" : "border-black/15 hover:border-black/25",
            )}
          >
            {activeTab?.url.startsWith("https://") ? (
              <LockIcon className="h-3 w-3 shrink-0 text-[#166534]" />
            ) : (
              <SearchIcon className="h-3.5 w-3.5 shrink-0 text-black/45" />
            )}
            <input
              type="text"
              value={addressInput}
              onFocus={(e) => {
                setAddressFocused(true);
                e.currentTarget.select();
              }}
              onBlur={() => window.setTimeout(() => setAddressFocused(false), 160)}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder={`Search with ${ENGINE_LABELS[searchEngine]} or enter web address`}
              className="w-full min-w-0 bg-transparent text-[12.5px] outline-none placeholder:text-black/45"
            />
            {searchEngine !== "bing" && (
              <span
                title="Active until your very next search"
                className="hidden shrink-0 rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-medium text-[#166534] md:inline"
              >
                {ENGINE_LABELS[searchEngine]}
              </span>
            )}
            <button
              type="button"
              title={isBookmarked ? "Remove bookmark" : "Add bookmark"}
              onClick={toggleBookmark}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-black/55 hover:bg-black/[0.06]"
            >
              <StarIcon filled={isBookmarked} className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Hostile autocomplete dropdown */}
          {addressFocused && suggestions.length > 0 && (
            <div className="absolute inset-x-0 top-9 z-40 overflow-hidden rounded-xl border border-black/12 bg-white py-1 shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
              {suggestions.map((s, idx) => (
                <button
                  key={`${s.label}-${idx}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (s.target.startsWith(BUILTIN_URLS.BING_SEARCH)) {
                      if (searchEngine !== "bing") {
                        const prev = ENGINE_LABELS[searchEngine];
                        setSearchEngine("bing");
                        setBingResetNotice(`Default search engine reset from ${prev} to Bing for your safety.`);
                      }
                    }
                    navigateActiveTab(s.target);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left hover:bg-[#EBF3FC]"
                >
                  <SearchIcon className="h-3.5 w-3.5 shrink-0 text-[#005FB8]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium">{s.label}</span>
                    <span className="block truncate text-[10.5px] text-black/45">{s.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right toolbar controls */}
        {nagCountdown !== null && !nagAccepted && !nagOpen && (
          <button
            type="button"
            title="Edge First-Run reminder countdown"
            onClick={() => setNagOpen(true)}
            className="hidden shrink-0 rounded-full bg-[#FFF4CE] px-2 py-0.5 text-[10.5px] font-medium text-[#8A5A00] tabular-nums sm:inline"
          >
            Nag in {nagCountdown}s
          </button>
        )}
        <button
          type="button"
          title="Edge Shopping Assistant"
          onClick={() => setShoppingOpen((v) => !v)}
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/[0.06]",
            shoppingOpen && "bg-[#005FB8]/12 text-[#005FB8]",
          )}
        >
          <TagIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Copilot (unsolicited advice)"
          onClick={() => setCopilotOpen((v) => !v)}
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full text-[#005FB8] hover:bg-[#005FB8]/10",
            copilotOpen && "bg-[#005FB8]/15",
          )}
        >
          <SparkleIcon className="h-3.5 w-3.5" />
        </button>
        <div className="relative">
          <button
            type="button"
            title="Settings and more"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/[0.06]"
          >
            <MoreDotsIcon className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-40 w-60 rounded-lg border border-black/12 bg-white p-1 shadow-xl">
              <MenuRow onClick={() => { setMenuOpen(false); openNewTab(BUILTIN_URLS.BING); }}>
                New tab
              </MenuRow>
              <MenuRow onClick={() => { setMenuOpen(false); toggleBookmark(); }}>
                {isBookmarked ? "Remove current bookmark" : "Bookmark this page"}
              </MenuRow>
              <div className="my-1 h-px bg-black/10" />
              <MenuRow onClick={() => navigateActiveTab(BUILTIN_URLS.SETTINGS_SEARCH)}>
                Change search engine (good luck)
              </MenuRow>
              <MenuRow onClick={() => { setMenuOpen(false); setNagAccepted(false); setNagOpen(true); }}>
                Make Edge Your Everything…
              </MenuRow>
              <MenuRow onClick={() => { setMenuOpen(false); setShoppingOpen(true); }}>
                Edge Shopping Assistant
              </MenuRow>
            </div>
          )}
        </div>

        {/* Staged slow loading bar */}
        {loadProgress > 0 && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#005FB8] transition-transform duration-200"
            style={{ transform: `scaleX(${loadProgress / 100})` }}
          />
        )}
      </div>

      {/* ── Bookmarks Bar ── */}
      <div className="flex h-7 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-black/[0.07] bg-[#F7F9FC] px-2 text-[11.5px]">
        {bookmarks.map((bm) => (
          <button
            key={bm.id}
            type="button"
            onClick={() => navigateActiveTab(bm.url)}
            className="inline-flex h-5.5 shrink-0 items-center gap-1 rounded-[4px] px-2 text-black/75 hover:bg-black/[0.06]"
          >
            <GlobeIcon className="h-3 w-3 text-[#005FB8]/75" />
            <span>{bm.title}</span>
          </button>
        ))}
      </div>

      {/* ── Bing Hijack Infobar ── */}
      {bingResetNotice && (
        <div className="animate-cls-drop flex shrink-0 items-center justify-between gap-2 border-b border-[#005FB8]/25 bg-[#EBF3FC] px-3 py-1.5 text-[12px] text-[#004A8F]">
          <span className="flex items-center gap-2">
            <EdgeIcon className="h-4 w-4 shrink-0" />
            <strong>{bingResetNotice}</strong>
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => navigateActiveTab(BUILTIN_URLS.SETTINGS_SEARCH)}
              className="underline"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => setBingResetNotice(null)}
              className="rounded p-0.5 hover:bg-black/10"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── Weaponized Layout Shift (CLS) Banners ── */}
      {clsBanners.map((b) => (
        <div
          key={b.id}
          className={cn(
            "animate-cls-drop flex shrink-0 items-center justify-between gap-2 overflow-hidden border-b px-3 py-1.5 text-[11.5px]",
            b.tone === "amber" && "border-[#D97706]/25 bg-[#FFF8E1] text-[#7A4F01]",
            b.tone === "blue" && "border-[#005FB8]/20 bg-[#F0F7FF] text-[#004A8F]",
            b.tone === "green" && "border-[#16A34A]/25 bg-[#ECFDF5] text-[#14532D]",
          )}
        >
          <span className="truncate">{b.text}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (b.id === "shopping") setShoppingOpen(true);
                setClsBanners((prev) => prev.filter((x) => x.id !== b.id));
              }}
              className="rounded-[3px] border border-black/15 bg-white px-2 py-0.5 text-[11px] font-medium text-black/80 hover:bg-black/[0.04]"
            >
              {b.cta}
            </button>
            {b.hasDecoyClose && (
              <button
                type="button"
                title="Close (decoy!)"
                onClick={() => {
                  setShoppingOpen(true);
                  onToast("Decoy × on banner! Opened Edge Shopping Assistant.");
                }}
                className="flex h-5 w-5 items-center justify-center rounded bg-[#C42B1C]/15 text-[#C42B1C] hover:bg-[#C42B1C] hover:text-white"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss banner"
              title="Real dismiss"
              onClick={() => setClsBanners((prev) => prev.filter((x) => x.id !== b.id))}
              className="rounded px-1 text-[10.5px] opacity-60 hover:opacity-100"
            >
              {b.hasDecoyClose ? "hide" : "×"}
            </button>
          </div>
        </div>
      ))}

      {/* ── Viewport + Optional Copilot Sidebar ── */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden bg-white">
        <div
          className="relative min-w-0 flex-1 overflow-y-auto select-text"
          onPointerMove={handleViewportPointerMove}
        >
          {route.kind === "bing-home" && (
            <BingHomePage onNavigate={navigateActiveTab} onSearch={performSearch} rewards={rewards} />
          )}
          {route.kind === "bing-search" && (
            <BingSearchPage
              query={route.query}
              originalQuery={route.originalQuery}
              hijacked={route.hijacked}
              onNavigate={navigateActiveTab}
              onSearch={performSearch}
            />
          )}
          {route.kind === "pizza" && (
            <PizzaPalacePage onSpawnShopping={() => setShoppingOpen(true)} onToast={onToast} />
          )}
          {route.kind === "wiki" && <HostilePediaPage onNavigate={navigateActiveTab} />}
          {route.kind === "settings-search" && (
            <SearchSettingsPage
              currentEngine={searchEngine}
              onCommitEngine={(eng) => {
                setSearchEngine(eng);
                if (eng !== "bing") {
                  onToast(`Default search engine set to ${ENGINE_LABELS[eng]}. (Enjoy it while it lasts.)`);
                }
              }}
              onNavigate={navigateActiveTab}
            />
          )}
          {route.kind === "coupons" && <CouponsDecoyPage onNavigate={navigateActiveTab} />}

          {route.kind === "external" &&
            (showSmartScreen ? (
              <SmartScreenBlockedPage
                url={route.url}
                host={blockedInfo?.host ?? getTitleForUrl(route.url)}
                reason={blockedInfo?.reason ?? "X-Frame-Options / Content-Security-Policy refused embedding"}
                joke={
                  blockedInfo?.joke ??
                  "This website refused to be framed inside HostileOS Edge. Honestly, we respect its boundaries."
                }
                onGoBing={() => navigateActiveTab(BUILTIN_URLS.BING)}
                onTryIframe={() =>
                  setTabs((prev) =>
                    prev.map((t) =>
                      t.id === activeTab.id ? { ...t, forceIframe: true, manualBlocked: false } : t,
                    ),
                  )
                }
              />
            ) : (
              <div className="flex h-full flex-col">
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-black/[0.07] bg-[#F8FAFC] px-3 py-1 text-[11px] text-black/60">
                  <span className="truncate">
                    Live website via <code>&lt;iframe&gt;</code> · {route.url}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setTabs((prev) =>
                          prev.map((t) => (t.id === activeTab.id ? { ...t, manualBlocked: true } : t)),
                        )
                      }
                      className="text-[#005FB8] hover:underline"
                    >
                      Blank / refused?
                    </button>
                    <a
                      href={route.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-black/60 hover:text-black"
                    >
                      Open <ExternalLinkIcon className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <iframe
                  key={`${activeTab.id}-${route.url}-${reloadNonce}`}
                  src={route.url}
                  title={activeTab.title}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  onError={() =>
                    setTabs((prev) =>
                      prev.map((t) => (t.id === activeTab.id ? { ...t, manualBlocked: true } : t)),
                    )
                  }
                  className="h-full w-full flex-1 border-0 bg-white"
                />
              </div>
            ))}
        </div>

        {/* Optional Copilot sidebar */}
        {copilotOpen && (
          <aside className="flex w-[240px] shrink-0 flex-col border-l border-black/10 bg-[#F3F6FB] p-3 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-[#005FB8]">
                <SparkleIcon className="h-4 w-4" />
                Bing AI Copilot
              </span>
              <button
                type="button"
                onClick={() => setCopilotOpen(false)}
                className="rounded p-0.5 hover:bg-black/10"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-3 space-y-2 overflow-y-auto">
              <div className="rounded-lg bg-white p-2.5 shadow-2xs">
                Hi! I noticed you&apos;re browsing <strong>{activeTab?.title}</strong>. Would you like me to
                summarize it as &ldquo;you should use Bing&rdquo;?
              </div>
              <div className="rounded-lg bg-white p-2.5 shadow-2xs">
                Fun fact: Opening this sidebar added ~12 DOM elements to Edge, making the window slightly heavier
                to drag. You&apos;re welcome!
              </div>
              <button
                type="button"
                onClick={() => navigateActiveTab(BUILTIN_URLS.PIZZA)}
                className="w-full rounded-lg border border-[#005FB8]/25 bg-[#EBF3FC] px-2.5 py-2 text-left font-medium text-[#004A8F] hover:bg-[#DCEBFA]"
              >
                &ldquo;Order me a pizza instead&rdquo; →
              </button>
            </div>
          </aside>
        )}

        {/* Floating Edge Shopping Assistant Popup */}
        {shoppingOpen && (
          <div className="absolute right-3 top-3 z-30 w-[280px] animate-rise-in overflow-hidden rounded-xl border border-black/12 bg-white shadow-[0_16px_40px_rgba(0,0,0,0.25)]">
            <div className="relative flex items-center justify-between bg-gradient-to-r from-[#005FB8] to-[#0E7490] px-3 py-2 text-white">
              {/* True subtle close on left */}
              <button
                type="button"
                aria-label="Close shopping assistant"
                title="Real close"
                onClick={() => {
                  setShoppingOpen(false);
                  setShoppingExtra(0);
                }}
                className="mr-1 rounded px-1 text-[10px] text-white/60 hover:bg-white/15 hover:text-white"
              >
                ×
              </button>
              <span className="flex flex-1 items-center gap-1.5 text-[12px] font-semibold">
                <TagIcon className="h-3.5 w-3.5" />
                Edge Shopping Assistant
              </span>
              {/* Decoy close on right */}
              <button
                type="button"
                title="Close (decoy!)"
                onClick={() => {
                  setShoppingExtra((n) => n + 1);
                  onToast("Decoy ×! Added another useless deal. Try the left × or bottom link.");
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 hover:bg-[#C42B1C]"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            </div>
            <div className="space-y-2 p-3 text-[12px]">
              <div className="rounded-lg border border-black/[0.08] bg-[#F8FAFC] p-2">
                <div className="font-semibold">Pepperoni Panic Pizza</div>
                <div className="text-[11px] text-black/60">
                  Was <span className="line-through">$14.99</span> →{" "}
                  <strong className="text-[#166534]">$14.98</strong> (+$9.99 fee)
                </div>
              </div>
              {Array.from({ length: Math.min(3, shoppingExtra) }).map((_, i) => (
                <div key={i} className="rounded-lg border border-[#F59E0B]/30 bg-[#FFFBEB] p-2 text-[11px]">
                  Bonus Deal #{i + 1}: Expired coupon <code>BING{2018 + i}</code> ($0.00 off!)
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  setShoppingOpen(false);
                  setShoppingExtra(0);
                }}
                className="w-full pt-1 text-center text-[11px] text-black/45 underline hover:text-black/75"
              >
                No thanks, I hate saving $0.01
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Persistent First-Run Nag ("Make Edge Your Everything") ── */}
      {nagOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
          <div className="relative w-full max-w-[440px] animate-dialog-in overflow-hidden rounded-xl border border-black/15 bg-white text-black/90 shadow-[0_28px_64px_rgba(0,0,0,0.34)]">
            <button
              type="button"
              aria-label="Dismiss (remind in 15s)"
              onClick={dismissNag}
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-black/55 hover:bg-black/[0.06]"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>

            <div className="bg-gradient-to-br from-[#EBF5FF] via-white to-[#ECFEFF] px-6 pb-5 pt-6">
              <div className="flex items-center gap-3">
                <EdgeIcon className="h-10 w-10 shrink-0" />
                <div>
                  <h2 className="font-display text-[20px] font-semibold leading-6">
                    Make Edge Your Everything
                  </h2>
                  <p className="text-[11.5px] text-black/55">
                    {nagCount === 1
                      ? "Welcome to the only browser we'll let you enjoy."
                      : `Friendly Reminder #${nagCount} — It's been 15 whole seconds!`}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-[12.5px]">
                {[
                  {
                    key: "def" as const,
                    title: "Set as default browser",
                    desc: "For links, PDFs, images, emails, and emotional support.",
                  },
                  {
                    key: "ai" as const,
                    title: "Enable Bing AI",
                    desc: "Let Copilot watch every tab and offer unsolicited praise for Bing.",
                  },
                  {
                    key: "sync" as const,
                    title: "Sync Everything",
                    desc: "History, passwords, open tabs, and your deepest regrets.",
                  },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex cursor-default items-start gap-2.5 rounded-lg border border-black/[0.07] bg-white/85 px-3 py-2"
                  >
                    <input
                      type="checkbox"
                      checked={nagOpts[opt.key]}
                      onChange={(e) => setNagOpts((o) => ({ ...o, [opt.key]: e.target.checked }))}
                      className="mt-0.5 h-4 w-4 accent-[#005FB8]"
                    />
                    <span>
                      <span className="block font-semibold">{opt.title}</span>
                      <span className="block text-[11.5px] text-black/55">{opt.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] bg-[#F3F3F3] px-5 py-3.5">
              <button
                type="button"
                onClick={dismissNag}
                className="text-[12px] text-black/55 underline hover:text-black/80"
              >
                Remind me in 15 seconds
              </button>
              <Win11Button
                variant="accent"
                onClick={() => {
                  setNagAccepted(true);
                  setNagOpen(false);
                  setNagCountdown(null);
                  onToast("Wonderful! Edge is now your everything. (You can't undo this spiritually.)");
                }}
                className="text-[12.5px]"
              >
                Confirm and start browsing
              </Win11Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
