export type SearchEngine = "bing" | "google" | "duckduckgo" | "yahoo";

export interface Bookmark {
  id: string;
  title: string;
  url: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  /** Tracks whether this tab already played its decoy-close prank once (so users are never stuck). */
  closePranked?: boolean;
  isDecoy?: boolean;
  /** User opted to force-try loading a known iframe-blocked site. */
  forceIframe?: boolean;
  /** User manually flagged a blank iframe as blocked (shows SmartScreen). */
  manualBlocked?: boolean;
}

export const BUILTIN_URLS = {
  NEWTAB: "edge://newtab",
  BING: "https://www.bing.com",
  BING_SEARCH: "https://www.bing.com/search",
  PIZZA: "https://pizzapalace.hostile",
  WIKI: "https://hostilepedia.org",
  SETTINGS_SEARCH: "edge://settings/search",
  COUPONS: "edge://shopping/47-coupons",
} as const;

export const DEFAULT_BOOKMARKS: Bookmark[] = [
  { id: "bm-bing", title: "Bing", url: BUILTIN_URLS.BING },
  { id: "bm-pizza", title: "Pizza Palace", url: BUILTIN_URLS.PIZZA },
  { id: "bm-wiki", title: "HostilePedia", url: BUILTIN_URLS.WIKI },
  { id: "bm-example", title: "Example.com (Live)", url: "https://example.com" },
  { id: "bm-wikipedia", title: "Wikipedia (Live)", url: "https://en.wikipedia.org/wiki/Windows_11" },
  { id: "bm-google", title: "Google", url: "https://www.google.com" },
  { id: "bm-settings", title: "Search Engine", url: BUILTIN_URLS.SETTINGS_SEARCH },
];

export const ENGINE_LABELS: Record<SearchEngine, string> = {
  bing: "Microsoft Bing (Recommended)",
  google: "Google",
  duckduckgo: "DuckDuckGo",
  yahoo: "Yahoo!",
};

/** Domains that notoriously send X-Frame-Options: DENY/SAMEORIGIN or strict CSP frame-ancestors. */
const BLOCKED_DOMAINS: { match: string; reason: string; joke: string }[] = [
  {
    match: "google.com",
    reason: "X-Frame-Options: SAMEORIGIN (also: competing search engine detected)",
    joke: "Microsoft Edge blocked google.com because Bing has the exact same letters as 'Being Awesome' (almost).",
  },
  {
    match: "youtube.com",
    reason: "X-Frame-Options: SAMEORIGIN",
    joke: "YouTube refused to load inside a frame. Have you considered reading MSN clickbait instead?",
  },
  {
    match: "github.com",
    reason: "Content-Security-Policy: frame-ancestors 'none'",
    joke: "GitHub declined to be framed. Even though Microsoft literally owns it. Awkward.",
  },
  {
    match: "twitter.com",
    reason: "X-Frame-Options: DENY",
    joke: "This site refused embedding. SmartScreen also flagged it for excessive arguing.",
  },
  {
    match: "x.com",
    reason: "X-Frame-Options: DENY",
    joke: "Blocked for your serenity. (And also because X-Frame-Options said no.)",
  },
  {
    match: "reddit.com",
    reason: "X-Frame-Options: SAMEORIGIN",
    joke: "Reddit blocked iframe embedding. Please imagine 400 strangers saying 'this'.",
  },
  {
    match: "facebook.com",
    reason: "X-Frame-Options: DENY",
    joke: "Facebook refused to load inside Edge. Nobody is sure who won this interaction.",
  },
  {
    match: "instagram.com",
    reason: "X-Frame-Options: SAMEORIGIN",
    joke: "Instagram blocked embedding. Your lunch still looks great, probably.",
  },
  {
    match: "amazon.com",
    reason: "X-Frame-Options: SAMEORIGIN",
    joke: "Amazon refused embedding — use Edge Shopping Assistant to save $0.01 instead!",
  },
  {
    match: "netflix.com",
    reason: "X-Frame-Options: DENY",
    joke: "Netflix blocked iframe playback. Are you still watching? No.",
  },
  {
    match: "apple.com",
    reason: "X-Frame-Options: SAMEORIGIN",
    joke: "Apple declined to appear inside a Windows 11 window out of sheer principle.",
  },
  {
    match: "microsoft.com",
    reason: "Content-Security-Policy: frame-ancestors 'self'",
    joke: "Even microsoft.com doesn't trust being loaded inside HostileOS Edge.",
  },
  {
    match: "linkedin.com",
    reason: "X-Frame-Options: SAMEORIGIN",
    joke: "LinkedIn blocked this frame. Thrilled to announce: ERR_BLOCKED_BY_RESPONSE.",
  },
  {
    match: "discord.com",
    reason: "X-Frame-Options: DENY",
    joke: "Discord refused to connect. Imagine a phantom ping sound instead.",
  },
  {
    match: "twitch.tv",
    reason: "Content-Security-Policy: frame-ancestors",
    joke: "Twitch blocked embedding without a parent token. Chat is spamming F.",
  },
  {
    match: "mozilla.org",
    reason: "Rival browser propaganda (and X-Frame-Options)",
    joke: "SmartScreen saved you from downloading a fox. You're welcome.",
  },
];

export function getBlockedInfo(url: string): { host: string; reason: string; joke: string } | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const hit = BLOCKED_DOMAINS.find((d) => host === d.match || host.endsWith(`.${d.match}`));
    if (!hit) return null;
    return { host, reason: hit.reason, joke: hit.joke };
  } catch {
    return null;
  }
}

export type BuiltinRoute =
  | { kind: "bing-home" }
  | { kind: "bing-search"; query: string; originalQuery?: string; hijacked?: boolean }
  | { kind: "pizza" }
  | { kind: "wiki" }
  | { kind: "settings-search" }
  | { kind: "coupons" }
  | { kind: "external"; url: string };

export function parseRoute(url: string): BuiltinRoute {
  const lower = url.trim().toLowerCase();
  if (lower === "edge://newtab" || lower === "about:blank" || lower === "") {
    return { kind: "bing-home" };
  }
  if (lower.startsWith("edge://settings")) {
    return { kind: "settings-search" };
  }
  if (lower.startsWith("edge://shopping")) {
    return { kind: "coupons" };
  }
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "bing.com") {
      if (u.pathname.startsWith("/search")) {
        return {
          kind: "bing-search",
          query: u.searchParams.get("q") ?? "",
          originalQuery: u.searchParams.get("orig") ?? undefined,
          hijacked: u.searchParams.get("hijack") === "1",
        };
      }
      return { kind: "bing-home" };
    }
    if (host === "pizzapalace.hostile" || host === "pizzapalace.com") {
      return { kind: "pizza" };
    }
    if (host === "hostilepedia.org") {
      return { kind: "wiki" };
    }
  } catch {
    // fall through
  }
  return { kind: "external", url };
}

export function getTitleForUrl(url: string): string {
  const route = parseRoute(url);
  switch (route.kind) {
    case "bing-home":
      return "New tab — Bing";
    case "bing-search":
      return `${route.query || "Bing"} - Search`;
    case "pizza":
      return "Pizza Palace — Order Hot Now!";
    case "wiki":
      return "HostilePedia, the free-ish encyclopedia";
    case "settings-search":
      return "Settings — Search engine";
    case "coupons":
      return "WAIT! 47 Coupons Found!";
    case "external": {
      try {
        return new URL(route.url).hostname.replace(/^www\./, "");
      } catch {
        return route.url;
      }
    }
  }
}

export function looksLikeUrl(input: string): boolean {
  const t = input.trim();
  if (!t || /\s/.test(t)) return false;
  if (/^(https?:\/\/|edge:\/\/)/i.test(t)) return true;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(t)) return true;
  return false;
}

export function normalizeUrl(input: string): string {
  const t = input.trim();
  if (/^(https?:\/\/|edge:\/\/)/i.test(t)) return t;
  return `https://${t}`;
}

/** Hostile autocomplete hijacks shown in the address bar dropdown. */
export function getHostileSuggestions(input: string): { label: string; sub: string; target: string }[] {
  const q = input.trim().toLowerCase();
  if (!q) return [];

  const list: { label: string; sub: string; target: string }[] = [];

  if (q.includes("chrome") || q.includes("firefox") || q.includes("brave") || q.includes("opera") || q.includes("arc")) {
    list.push(
      {
        label: "why microsoft edge is already perfect (do not download chrome)",
        sub: "Bing Recommended — 100% unbiased",
        target: makeBingSearchUrl("why microsoft edge is already perfect", input),
      },
      {
        label: "microsoft edge rewards free wallpaper",
        sub: "Sponsored by Edge",
        target: makeBingSearchUrl("microsoft edge rewards free wallpaper", input),
      },
    );
  } else if (q.includes("google") || q.includes("duck")) {
    list.push({
      label: "bing.com — the search engine your PC prefers",
      sub: "Auto-corrected for your safety",
      target: BUILTIN_URLS.BING,
    });
  } else if (q.includes("pizza") || q.includes("food") || q.includes("order")) {
    list.push({
      label: "https://pizzapalace.hostile",
      sub: "Built-in site — Hot & mildly hostile",
      target: BUILTIN_URLS.PIZZA,
    });
  }

  list.push(
    {
      label: `${input.trim()} — and why Bing is better`,
      sub: "Search with Bing (Recommended)",
      target: makeBingSearchUrl(`${input.trim()} why Bing is better`, input),
    },
    {
      label: `${input.trim()} buy now with Edge Shopping`,
      sub: "Sponsored autocomplete",
      target: makeBingSearchUrl(`${input.trim()} buy now`, input),
    },
    {
      label: input.trim(),
      sub: looksLikeUrl(input) ? "Navigate directly (at your own risk)" : "Search (via Bing, obviously)",
      target: looksLikeUrl(input) ? normalizeUrl(input) : makeBingSearchUrl(input.trim()),
    },
  );

  return list.slice(0, 4);
}

/** Occasionally hijack rival queries into a funny Bing detour (always includes `orig` so user can click original). */
export function maybeHijackQuery(rawQuery: string): { finalQuery: string; hijacked: boolean } {
  const q = rawQuery.trim();
  const lower = q.toLowerCase();
  if (lower.includes("chrome") || lower.includes("firefox") || lower.includes("safari") || lower.includes("brave")) {
    return { finalQuery: "why is Microsoft Edge the fastest browser on Earth", hijacked: true };
  }
  if (lower === "google" || lower.includes("google search") || lower.includes("duckduckgo")) {
    return { finalQuery: "how to stay loyal to Microsoft Bing", hijacked: true };
  }
  if (lower.includes("uninstall edge") || lower.includes("delete edge") || lower.includes("remove edge")) {
    return { finalQuery: "how to install a SECOND copy of Microsoft Edge", hijacked: true };
  }
  if (lower.includes("linux") || lower.includes("macos") || lower.includes("ubuntu")) {
    return { finalQuery: "Windows 11 appreciation fan club", hijacked: true };
  }
  return { finalQuery: q, hijacked: false };
}

export function makeBingSearchUrl(query: string, originalQuery?: string, hijacked?: boolean): string {
  const params = new URLSearchParams();
  params.set("q", query);
  if (originalQuery && originalQuery.trim() !== query.trim()) {
    params.set("orig", originalQuery.trim());
  }
  if (hijacked) params.set("hijack", "1");
  return `${BUILTIN_URLS.BING_SEARCH}?${params.toString()}`;
}

export interface ClsBanner {
  id: string;
  tone: "blue" | "amber" | "green";
  text: string;
  cta: string;
  hasDecoyClose?: boolean;
}

export const CLS_BANNER_POOL: ClsBanner[] = [
  {
    id: "cookies",
    tone: "amber",
    text: "This page uses 1,842 strictly essential cookies (plus 12 chocolate chip) to shift your layout.",
    cta: "Accept All 1,842",
    hasDecoyClose: true,
  },
  {
    id: "efficiency",
    tone: "blue",
    text: "Edge Efficiency Mode activated! We slowed down your tabs to save 0.002% battery.",
    cta: "Thank You, Edge",
  },
  {
    id: "shopping",
    tone: "green",
    text: "Edge Shopping found 0 coupons on this page, so we dropped a banner right above your cursor!",
    cta: "View 0 Coupons",
    hasDecoyClose: true,
  },
  {
    id: "rewards",
    tone: "blue",
    text: "You earned +1 Microsoft Rewards point! Only 99,999 more for a slightly different blue wallpaper.",
    cta: "Claim +1 pt",
  },
];

export const MSN_NEWS_CARDS = [
  {
    tag: "SPONSORED",
    title: "Local user tries to switch from Bing; you won't believe what happened 1 second later",
    source: "MSN Totally Real News",
    url: BUILTIN_URLS.SETTINGS_SEARCH,
    accent: "from-[#005FB8] to-[#37C1F0]",
  },
  {
    tag: "FOOD",
    title: "Pizza Palace introduces new '404 Cheese' pie — order before your cart resets!",
    source: "Pizza Palace Wire",
    url: BUILTIN_URLS.PIZZA,
    accent: "from-[#C42B1C] to-[#F59E0B]",
  },
  {
    tag: "SCIENCE",
    title: "Physicists confirm: maximizing a Windows 11 window adds up to 4.2 kg of mass",
    source: "HostilePedia",
    url: BUILTIN_URLS.WIKI,
    accent: "from-[#0F766E] to-[#14B8A6]",
  },
  {
    tag: "TECH",
    title: "Why your 2 KB text file is taking 4,382 days to copy (and why that's good for you)",
    source: "Edge Insider",
    url: BUILTIN_URLS.WIKI,
    accent: "from-[#4F46E5] to-[#818CF8]",
  },
  {
    tag: "WEB",
    title: "Visit Example.com live inside Edge — one of the last calm places on the internet",
    source: "Live Iframe",
    url: "https://example.com",
    accent: "from-[#334155] to-[#64748B]",
  },
  {
    tag: "ENCYCLOPEDIA",
    title: "Read about Windows 11 on Wikipedia (actually loads live in an iframe!)",
    source: "Wikipedia",
    url: "https://en.wikipedia.org/wiki/Windows_11",
    accent: "from-[#1D4ED8] to-[#60A5FA]",
  },
];
