import { useEffect, useState, type FormEvent } from "react";
import { cn } from "../../../utils/cn";
import {
  CloseIcon,
  EdgeIcon,
  ExternalLinkIcon,
  SearchIcon,
  ShieldAlertIcon,
  SparkleIcon,
  TagIcon,
} from "../../icons";
import { Win11Button } from "../../win11/Button";
import {
  BUILTIN_URLS,
  ENGINE_LABELS,
  makeBingSearchUrl,
  MSN_NEWS_CARDS,
  type SearchEngine,
} from "./edgeData";

/* ── 1. Bing Homepage / New Tab ────────────────────────────────────── */

export function BingHomePage({
  onNavigate,
  onSearch,
  rewards,
}: {
  onNavigate: (url: string) => void;
  onSearch: (query: string) => void;
  rewards: number;
}) {
  const [q, setQ] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) onSearch(q.trim());
  };

  return (
    <div className="min-h-full bg-[#F5F7FA] text-black/90">
      {/* Scenic Bing daily wallpaper hero */}
      <div
        className="relative overflow-hidden px-6 pb-10 pt-5 text-white"
        style={{
          background:
            "radial-gradient(120% 90% at 80% 10%, #38BDF8 0%, rgba(14,116,144,0.4) 40%, transparent 70%), linear-gradient(135deg, #0B2545 0%, #134E7A 48%, #1D7874 100%)",
        }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between text-[12px] text-white/85">
          <div className="flex items-center gap-4">
            <span className="font-display text-[17px] font-semibold tracking-tight text-white">
              Microsoft Bing
            </span>
            <button type="button" onClick={() => onNavigate(BUILTIN_URLS.WIKI)} className="hover:underline">
              Copilot
            </button>
            <button type="button" onClick={() => onNavigate(BUILTIN_URLS.PIZZA)} className="hover:underline">
              Shopping
            </button>
            <button type="button" onClick={() => onNavigate(BUILTIN_URLS.SETTINGS_SEARCH)} className="hover:underline">
              Settings
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-black/25 px-3 py-1 backdrop-blur-sm">
            <SparkleIcon className="h-3.5 w-3.5 text-[#FDE047]" />
            <span className="tabular-nums">{rewards} Rewards pts</span>
          </div>
        </div>

        <form onSubmit={submit} className="mx-auto mt-10 max-w-xl">
          <div className="flex h-11 items-center gap-2 rounded-full bg-white pl-4 pr-2 text-black/90 shadow-[0_10px_30px_rgba(0,0,0,0.28)]">
            <SearchIcon className="h-4 w-4 shrink-0 text-[#005FB8]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search the web with Bing (you have no choice)"
              className="w-full min-w-0 bg-transparent text-[13.5px] outline-none placeholder:text-black/45"
            />
            <button
              type="submit"
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#005FB8] px-3 text-[12px] font-medium text-white hover:bg-[#1A6DBE]"
            >
              <SparkleIcon className="h-3 w-3" />
              Ask Bing
            </button>
          </div>
        </form>

        {/* Quick links */}
        <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2.5">
          {[
            { label: "Pizza Palace", url: BUILTIN_URLS.PIZZA, badge: "🍕" },
            { label: "HostilePedia", url: BUILTIN_URLS.WIKI, badge: "📖" },
            { label: "Example.com", url: "https://example.com", badge: "🌐" },
            { label: "Wikipedia", url: "https://en.wikipedia.org/wiki/Windows_11", badge: "W" },
            { label: "Google", url: "https://www.google.com", badge: "🚫" },
            { label: "Change Engine", url: BUILTIN_URLS.SETTINGS_SEARCH, badge: "⚙" },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.url)}
              className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/15 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-white/20 text-[11px]">
                {item.badge}
              </span>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cluttered MSN-style feed (adds rich DOM nodes so Edge feels realistically heavy!) */}
      <div className="mx-auto max-w-4xl px-5 py-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-black/75">
            Discover · MSN Feed (Mandatory Engagement)
          </h2>
          <span className="text-[11px] text-black/45">21°C · Mildly untrustworthy</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {MSN_NEWS_CARDS.map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={() => onNavigate(card.url)}
              className="group overflow-hidden rounded-lg border border-black/[0.08] bg-white text-left shadow-xs transition-shadow hover:shadow-md"
            >
              <div className={cn("h-20 bg-gradient-to-br p-3", card.accent)}>
                <span className="rounded bg-black/35 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider text-white">
                  {card.tag}
                </span>
              </div>
              <div className="p-3">
                <div className="line-clamp-2 text-[12.5px] font-semibold leading-4.5 text-black/85 group-hover:text-[#005FB8]">
                  {card.title}
                </div>
                <div className="mt-2 text-[11px] text-black/45">{card.source}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 2. Bing Search Results ────────────────────────────────────────── */

export function BingSearchPage({
  query,
  originalQuery,
  hijacked,
  onNavigate,
  onSearch,
}: {
  query: string;
  originalQuery?: string;
  hijacked?: boolean;
  onNavigate: (url: string) => void;
  onSearch: (q: string) => void;
}) {
  const [draft, setDraft] = useState(query);
  useEffect(() => setDraft(query), [query]);

  const wikiSlug = encodeURIComponent(query.trim().replace(/\s+/g, "_") || "Microsoft_Bing");
  const isPizza = /pizza|food|cheese|order/i.test(query);

  const results = [
    {
      ad: true,
      title: "Microsoft Edge — The Browser You Are Literally Already Using",
      url: BUILTIN_URLS.BING,
      display: "https://www.microsoft.com/edge",
      snippet:
        "Don't switch! Edge runs on the same engine as Chrome, except with 400% more popups asking if you'd like to keep using Edge.",
    },
    {
      ad: true,
      title: `Buy "${query}" Today — Save $0.01 with Edge Shopping!`,
      url: BUILTIN_URLS.COUPONS,
      display: "edge://shopping/47-coupons",
      snippet: "We automatically applied 47 expired promo codes and added a $9.99 convenience fee.",
    },
    ...(isPizza
      ? [
          {
            ad: false,
            title: "Pizza Palace — Hot Delivery (Before Your Cart Resets!)",
            url: BUILTIN_URLS.PIZZA,
            display: "https://pizzapalace.hostile",
            snippet: "Order Pepperoni, Margherita, Pineapple Penalty, or our signature 404 Cheese Pizza.",
          },
        ]
      : []),
    {
      ad: false,
      title: `${query} — Wikipedia (Live)`,
      url: `https://en.wikipedia.org/wiki/${wikiSlug}`,
      display: `https://en.wikipedia.org/wiki/${wikiSlug}`,
      snippet: `Read the live Wikipedia article for "${query}" directly inside Edge (no guarantee it won't shift downward).`,
    },
    {
      ad: false,
      title: "HostilePedia — The Free-ish Encyclopedia of HostileOS",
      url: BUILTIN_URLS.WIKI,
      display: "https://hostilepedia.org",
      snippet: "Comprehensive documentation on Window Weight Physics, the Green Indexing Bar, and UAC loops.",
    },
    {
      ad: false,
      title: "Pizza Palace — Official Online Ordering",
      url: BUILTIN_URLS.PIZZA,
      display: "https://pizzapalace.hostile",
      snippet: "Hungry after fighting your browser? Try to click our Place Order button.",
    },
    {
      ad: false,
      title: "Example Domain (Live Iframe)",
      url: "https://example.com",
      display: "https://example.com",
      snippet: "A serene, minimalist webpage that actually permits iframe embedding.",
    },
  ];

  return (
    <div className="min-h-full bg-white text-black/90">
      <div className="border-b border-black/[0.08] bg-[#FAFAFA] px-5 py-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) onSearch(draft.trim());
          }}
          className="flex max-w-2xl items-center gap-3"
        >
          <button
            type="button"
            onClick={() => onNavigate(BUILTIN_URLS.BING)}
            className="font-display text-[17px] font-bold text-[#005FB8]"
          >
            Bing
          </button>
          <div className="flex h-9 flex-1 items-center rounded-full border border-black/20 bg-white px-3.5 shadow-2xs">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full bg-transparent text-[13px] outline-none"
            />
            <button type="submit" className="ml-2 text-[#005FB8]">
              <SearchIcon className="h-4 w-4" />
            </button>
          </div>
        </form>
        <div className="mt-2 flex gap-4 pl-12 text-[11.5px] text-black/55">
          <span className="border-b-2 border-[#005FB8] pb-1 font-semibold text-black/85">All</span>
          <span>Copilot</span>
          <span>Images</span>
          <span>Shopping (Ads)</span>
          <span>More Ads</span>
        </div>
      </div>

      <div className="max-w-3xl space-y-4 px-6 py-4">
        {(hijacked || originalQuery) && (
          <div className="rounded-[6px] border border-[#005FB8]/20 bg-[#EBF3FC] px-3.5 py-2 text-[12px] text-[#004A8F]">
            {hijacked ? (
              <>
                Showing results for <strong>&ldquo;{query}&rdquo;</strong> (we politely improved your query).{" "}
              </>
            ) : (
              <>
                Including results for <strong>&ldquo;{query}&rdquo;</strong>.{" "}
              </>
            )}
            {originalQuery && (
              <button
                type="button"
                onClick={() => onNavigate(makeBingSearchUrl(originalQuery))}
                className="font-semibold underline"
              >
                Search instead for &ldquo;{originalQuery}&rdquo;
              </button>
            )}
          </div>
        )}

        {/* Fake Copilot answer box */}
        <div className="rounded-lg border border-[#005FB8]/20 bg-gradient-to-br from-[#F0F7FF] to-white p-4">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#005FB8]">
            <SparkleIcon className="h-4 w-4" />
            Copilot Answer (Generated confidently)
          </div>
          <p className="mt-1.5 text-[13px] leading-5 text-black/80">
            Great question about <strong>{query}</strong>! According to 3 completely unbiased sources, the best
            solution is to keep using <strong>Microsoft Edge</strong> with <strong>Bing</strong> set as your
            default search engine. Also, consider ordering a pizza or restarting your PC for 45 minutes.
          </p>
        </div>

        <div className="text-[11px] text-black/45">About 4,290,000,000 results (0.04 seconds + 1.2s artificial drama)</div>

        <div className="space-y-4">
          {results.map((r, i) => (
            <div key={`${r.url}-${i}`} className="group">
              <div className="flex items-center gap-1.5 text-[11px] text-black/55">
                {r.ad && (
                  <span className="rounded border border-black/25 px-1 text-[9.5px] font-semibold text-black/70">
                    Ad
                  </span>
                )}
                <span className="truncate">{r.display}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(r.url)}
                className="mt-0.5 block text-left text-[15px] font-medium text-[#1A0DAB] group-hover:underline"
              >
                {r.title}
              </button>
              <p className="mt-0.5 text-[12.5px] leading-4.5 text-black/70">{r.snippet}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 3. Pizza Palace (Interactive Hostile Ordering Site) ───────────── */

const PIZZAS = [
  { id: "pep", name: "Pepperoni Panic", price: 14.99, desc: "Classic pepperoni, extra mozzarella, zero refunds.", emoji: "🍕" },
  { id: "marg", name: "Margherita (404 Basil)", price: 12.49, desc: "Tomato, cheese, basil not found.", emoji: "🍅" },
  { id: "pine", name: "Pineapple Penalty", price: 16.99, desc: "We charge $4 extra to judge you.", emoji: "🍍" },
  { id: "cheese", name: "404 Cheese Overload", price: 15.49, desc: "Four cheeses, none of which are responding.", emoji: "🧀" },
];

export function PizzaPalacePage({
  onSpawnShopping,
  onToast,
}: {
  onSpawnShopping: () => void;
  onToast: (msg: string) => void;
}) {
  const [cart, setCart] = useState<Record<string, number>>({ pep: 1 });
  const [timer, setTimer] = useState(90);
  const [adOpen, setAdOpen] = useState(true);
  const [dodgeCount, setDodgeCount] = useState(0);
  const [dodgePos, setDodgePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordered, setOrdered] = useState(false);

  useEffect(() => {
    if (ordered) return;
    const id = window.setInterval(() => {
      setTimer((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [ordered]);

  useEffect(() => {
    if (ordered || timer > 0) return;
    setCart({});
    setTimer(90);
    onToast("Pizza Palace: Cart expired! We ate your order.");
  }, [onToast, ordered, timer]);

  const totalItems = Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = PIZZAS.reduce((sum, p) => sum + (cart[p.id] ?? 0) * p.price, 0);
  const fee = totalItems > 0 ? 9.99 : 0;

  const add = (id: string) => setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  const sub = (id: string) =>
    setCart((c) => {
      const next = (c[id] ?? 0) - 1;
      const copy = { ...c };
      if (next <= 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });

  const handleOrderHover = () => {
    if (totalItems === 0 || dodgeCount >= 3) return;
    const spots = [
      { x: -110, y: -6 },
      { x: 95, y: 8 },
      { x: -70, y: 12 },
    ];
    setDodgePos(spots[dodgeCount % spots.length]);
    setDodgeCount((d) => d + 1);
  };

  if (ordered) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center bg-[#FFF8F0] p-8 text-center text-black/90">
        <div className="text-[48px]">🎉🍕</div>
        <h1 className="mt-2 font-display text-[24px] font-bold text-[#991B1B]">Order Placed!</h1>
        <p className="mt-2 max-w-md text-[13.5px] text-black/70">
          Congratulations on defeating the dodging button, the decoy ad, and the dual-negative checkout.
        </p>
        <div className="mt-4 rounded-lg border border-[#991B1B]/20 bg-white px-5 py-3 text-[12.5px]">
          Estimated delivery: <strong>4–6 business weeks</strong> · Total paid:{" "}
          <strong>${(subtotal + fee).toFixed(2)}</strong>
        </div>
        <button
          type="button"
          onClick={() => {
            setOrdered(false);
            setCart({ pep: 1 });
            setDodgeCount(0);
            setDodgePos({ x: 0, y: 0 });
            setTimer(90);
          }}
          className="mt-5 rounded-full bg-[#B91C1C] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#991B1B]"
        >
          Order Another (Why?)
        </button>
      </div>
    );
  }

  return (
    <div className="relative min-h-full bg-[#FFF8F0] text-black/90">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 bg-[#991B1B] px-5 py-3 text-white">
        <div className="flex items-center gap-2">
          <span className="text-[22px]">🍕</span>
          <div>
            <div className="font-display text-[17px] font-bold leading-5">Pizza Palace</div>
            <div className="text-[10.5px] text-white/75">Hot, fresh, and mildly adversarial since 1998</div>
          </div>
        </div>
        <div
          className={cn(
            "rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums",
            timer <= 20 ? "bg-[#FDE047] text-[#7F1D1D]" : "bg-black/25 text-white",
          )}
        >
          ⏱ Cart resets in {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}
        </div>
      </header>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 p-5 md:grid-cols-[1fr_260px]">
        {/* Menu */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PIZZAS.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-xl border border-[#991B1B]/12 bg-white p-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[28px]">{p.emoji}</span>
                  <span className="font-semibold tabular-nums text-[#991B1B]">${p.price.toFixed(2)}</span>
                </div>
                <h3 className="mt-2 text-[14px] font-bold">{p.name}</h3>
                <p className="mt-1 text-[12px] text-black/60">{p.desc}</p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                {cart[p.id] ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => sub(p.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-black/15 hover:bg-black/5"
                    >
                      −
                    </button>
                    <span className="w-4 text-center text-[13px] font-semibold tabular-nums">{cart[p.id]}</span>
                    <button
                      type="button"
                      onClick={() => add(p.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#B91C1C] text-white hover:bg-[#991B1B]"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => add(p.id)}
                    className="rounded-full bg-[#B91C1C] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#991B1B]"
                  >
                    Add to cart
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Cart */}
        <div className="flex flex-col justify-between rounded-xl border border-[#991B1B]/15 bg-white p-4 shadow-xs">
          <div>
            <h3 className="text-[14px] font-bold">Your Cart ({totalItems})</h3>
            {totalItems === 0 ? (
              <p className="mt-3 text-[12px] text-black/50">Empty. Add a pizza before the timer mocks you.</p>
            ) : (
              <div className="mt-3 space-y-1.5 text-[12px]">
                {PIZZAS.filter((p) => cart[p.id]).map((p) => (
                  <div key={p.id} className="flex justify-between">
                    <span className="truncate">
                      {cart[p.id]}× {p.name}
                    </span>
                    <span className="tabular-nums">${(cart[p.id] * p.price).toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-black/10 pt-1.5 text-black/55">
                  <span>Edge Convenience Fee</span>
                  <span className="tabular-nums">${fee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[13.5px] font-bold">
                  <span>Total</span>
                  <span className="tabular-nums">${(subtotal + fee).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="relative mt-6 flex flex-col items-center">
            <button
              type="button"
              disabled={totalItems === 0}
              onMouseEnter={handleOrderHover}
              onClick={() => setCheckoutOpen(true)}
              style={{ transform: `translate(${dodgePos.x}px, ${dodgePos.y}px)` }}
              className="w-full rounded-full bg-[#B91C1C] px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition-transform duration-150 hover:bg-[#991B1B] disabled:opacity-40"
            >
              {dodgeCount >= 3 ? "Place Order (fine, click me)" : "Place Order"}
            </button>
            {dodgeCount > 0 && dodgeCount < 3 && (
              <span className="mt-2 text-[10.5px] text-black/50">
                Too slow! ({3 - dodgeCount} dodge{3 - dodgeCount === 1 ? "" : "s"} left)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Decoy-X Ad Overlay */}
      {adOpen && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
          <div className="relative w-full max-w-[360px] animate-dialog-in rounded-xl border-2 border-[#F59E0B] bg-white p-5 text-center shadow-2xl">
            {/* Decoy giant X */}
            <button
              type="button"
              title="Close (probably)"
              onClick={() => {
                onSpawnShopping();
                onToast("Decoy ×! That opened Edge Shopping Assistant. Look at the top-left corner.");
              }}
              className="absolute -right-2.5 -top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#C42B1C] text-white shadow-md hover:scale-105"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
            {/* True subtle close button */}
            <button
              type="button"
              aria-label="Real close ad"
              title="Real close"
              onClick={() => setAdOpen(false)}
              className="absolute left-2 top-2 rounded px-1.5 py-0.5 text-[10px] text-black/40 hover:bg-black/5 hover:text-black/80"
            >
              × close
            </button>
            <div className="mt-2 text-[11px] font-bold tracking-wider text-[#B45309]">LIMITED OFFER</div>
            <h3 className="mt-1 font-display text-[19px] font-bold text-[#991B1B]">
              Spin for 0.5% OFF Garlic Knots!
            </h3>
            <p className="mt-1.5 text-[12px] text-black/65">
              Subscribe to 14 daily emails, SMS alerts, and carrier pigeons to claim your microscopic discount.
            </p>
            <button
              type="button"
              onClick={() => {
                onSpawnShopping();
                setAdOpen(false);
              }}
              className="mt-4 w-full rounded-full bg-[#F59E0B] py-2 text-[13px] font-bold text-black hover:bg-[#D97706]"
            >
              YES, SPAM ME!
            </button>
          </div>
        </div>
      )}

      {/* Dual-negative checkout confirmation */}
      {checkoutOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-[390px] animate-dialog-in rounded-lg border border-black/15 bg-white p-5 shadow-2xl">
            <h3 className="font-display text-[17px] font-semibold">Confirm non-cancellation</h3>
            <p className="mt-2 text-[13px] text-black/75">
              Are you sure you do not wish to refrain from not cancelling your ${(subtotal + fee).toFixed(2)}{" "}
              pizza order?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Win11Button
                onClick={() => {
                  setCheckoutOpen(false);
                  setOrdered(true);
                }}
                className="text-[12px]"
              >
                No, place my order
              </Win11Button>
              <Win11Button variant="accent" onClick={() => setCheckoutOpen(false)} className="text-[12px]">
                Yes, don&apos;t not cancel
              </Win11Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── 4. HostilePedia ───────────────────────────────────────────────── */

export function HostilePediaPage({ onNavigate }: { onNavigate: (url: string) => void }) {
  const [donateOpen, setDonateOpen] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setDonateOpen(true), 900);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="min-h-full bg-white font-serif text-black/90">
      {donateOpen && (
        <div className="animate-cls-drop overflow-hidden border-b border-[#005FB8]/25 bg-[#FFF8DC] px-5 py-3 font-sans text-[12px]">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <p>
              <strong>Please don&apos;t scroll past this.</strong> If everyone reading HostilePedia donated{" "}
              <strong>$3 (or $300)</strong>, we could afford to stop shifting this article downward while you read.
            </p>
            <button
              type="button"
              onClick={() => setDonateOpen(false)}
              className="shrink-0 rounded border border-black/20 bg-white px-2.5 py-1 text-[11px] hover:bg-black/5"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-3xl px-6 py-6">
        <div className="border-b border-black/15 pb-2 font-sans text-[11px] text-black/50">
          HostilePedia · The Free-ish Encyclopedia
        </div>
        <h1 className="mt-3 text-[28px] font-normal leading-tight">HostileOS 11</h1>
        <p className="mt-1 font-sans text-[11.5px] italic text-black/55">
          Not to be confused with a pleasant computing experience.
        </p>
        <p className="mt-4 text-[14px] leading-6">
          <strong>HostileOS</strong> is a Windows 11–styled operating system engineered to preserve the calm,
          rounded beauty of Fluent UI while weaponizing every classic desktop annoyance known to humanity.
        </p>
        <h2 className="mt-5 border-b border-black/12 pb-1 text-[19px] font-normal">Window Weight Physics</h2>
        <p className="mt-2 text-[14px] leading-6">
          Every window possesses physical mass derived from both its pixel area (<code>width × height</code>) and
          the number of DOM elements rendered inside it. Holding a heavy window exhausts cursor grip stamina,
          causing it to sink slowly toward the taskbar. Resizing a window smaller restores carryability.
        </p>
        <h2 className="mt-5 border-b border-black/12 pb-1 text-[19px] font-normal">See also</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 font-sans text-[13px] text-[#005FB8]">
          <li>
            <button type="button" onClick={() => onNavigate(BUILTIN_URLS.PIZZA)} className="hover:underline">
              Pizza Palace (interactive ordering challenge)
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => onNavigate(BUILTIN_URLS.SETTINGS_SEARCH)}
              className="hover:underline"
            >
              Microsoft Edge Search Engine Settings (futile)
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => onNavigate("https://en.wikipedia.org/wiki/Windows_11")}
              className="hover:underline"
            >
              Windows 11 on real Wikipedia (live iframe)
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
}

/* ── 5. Fake Opt-Out Bing Hijack Settings Flow ─────────────────────── */

export function SearchSettingsPage({
  currentEngine,
  onCommitEngine,
  onNavigate,
}: {
  currentEngine: SearchEngine;
  onCommitEngine: (engine: SearchEngine) => void;
  onNavigate: (url: string) => void;
}) {
  const [picked, setPicked] = useState<SearchEngine>(currentEngine);
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [checks, setChecks] = useState([false, false, false]);
  const [reason, setReason] = useState("");

  const startChange = (next: SearchEngine) => {
    setPicked(next);
    if (next === "bing") {
      onCommitEngine("bing");
      setStep(0);
      return;
    }
    setChecks([false, false, false]);
    setReason("");
    setStep(1);
  };

  return (
    <div className="min-h-full bg-[#F3F3F3] p-6 text-black/90">
      <div className="mx-auto max-w-xl">
        <h1 className="font-display text-[22px] font-semibold">Privacy, search, and services</h1>
        <p className="mt-1 text-[12.5px] text-black/55">Address bar and search · Default search engine</p>

        <div className="mt-4 rounded-lg border border-black/[0.08] bg-white p-5 shadow-2xs">
          {step === 0 && (
            <>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-[14px] font-semibold">Search engine used in the address bar</div>
                  <div className="mt-0.5 text-[12px] text-black/55">
                    Currently: <strong>{ENGINE_LABELS[currentEngine]}</strong>
                  </div>
                </div>
                <select
                  value={currentEngine}
                  onChange={(e) => startChange(e.target.value as SearchEngine)}
                  className="h-8 rounded-[4px] border border-black/25 bg-white px-2.5 text-[12.5px] outline-none focus:border-[#005FB8]"
                >
                  <option value="bing">Bing (Recommended)</option>
                  <option value="google">Google</option>
                  <option value="duckduckgo">DuckDuckGo</option>
                  <option value="yahoo">Yahoo!</option>
                </select>
              </div>
              <p className="mt-3 rounded-[4px] bg-[#EBF3FC] px-3 py-2 text-[11.5px] text-[#004A8F]">
                Tip: Try switching away from Bing. We totally respect your decision! (We do not.)
              </p>
            </>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#005FB8]">
                Step 1 of 3 · Emotional Check
              </div>
              <h2 className="text-[16px] font-semibold">
                Are you sure you want to abandon Bing for {ENGINE_LABELS[picked]}?
              </h2>
              <p className="text-[13px] leading-5 text-black/70">
                Bing worked really hard on today&apos;s scenic gradient wallpaper. Switching away may cause
                Copilot to stare sadly out a rainy window.
              </p>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-[11.5px] text-black/45 underline hover:text-black/75"
                >
                  Continue to inferior search
                </button>
                <Win11Button variant="accent" onClick={() => setStep(0)}>
                  Keep Bing (Recommended)
                </Win11Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#005FB8]">
                Step 2 of 3 · Mandatory Waiver
              </div>
              <h2 className="text-[16px] font-semibold">Please acknowledge what you&apos;re giving up</h2>
              <div className="space-y-2 text-[12.5px]">
                {[
                  "I acknowledge that I hate earning 0.001¢ in Microsoft Rewards.",
                  "I accept that my searches will feel slightly lonelier without Bing.",
                  "I take full responsibility for breaking Copilot's fragile heart.",
                ].map((label, idx) => (
                  <label key={label} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={checks[idx]}
                      onChange={(e) =>
                        setChecks((prev) => prev.map((v, i) => (i === idx ? e.target.checked : v)))
                      }
                      className="mt-0.5 accent-[#005FB8]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-8 w-full rounded-[4px] border border-black/20 bg-white px-2 text-[12px]"
              >
                <option value="">Select a reason for leaving Bing…</option>
                <option value="accident">I clicked this by accident</option>
                <option value="rebel">I enjoy pointless rebellion</option>
                <option value="curious">I want to see what happens next</option>
              </select>
              <div className="flex justify-end gap-2 pt-1">
                <Win11Button
                  disabled={!checks.every(Boolean) || !reason}
                  onClick={() => setStep(3)}
                  className="text-[12px]"
                >
                  Next
                </Win11Button>
                <Win11Button variant="accent" onClick={() => setStep(0)} className="text-[12px]">
                  Cancel &amp; Keep Bing
                </Win11Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#005FB8]">
                Step 3 of 3 · Final Non-Decline
              </div>
              <h2 className="text-[16px] font-semibold">Confirm you decline to not switch away from Bing</h2>
              <p className="text-[12.5px] text-black/65">
                Selecting the non-accented button below will finalize changing your default search engine to{" "}
                <strong>{ENGINE_LABELS[picked]}</strong>.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Win11Button
                  onClick={() => {
                    onCommitEngine(picked);
                    setStep(4);
                  }}
                  className="text-[12px]"
                >
                  Switch to {ENGINE_LABELS[picked]}
                </Win11Button>
                <Win11Button variant="accent" onClick={() => setStep(0)} className="text-[12px]">
                  Never mind, keep Bing
                </Win11Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#DCFCE7] text-[18px] text-[#166534]">
                ✓
              </div>
              <h2 className="text-[16px] font-semibold">
                Default search engine changed to {ENGINE_LABELS[currentEngine]}!
              </h2>
              <p className="text-[12.5px] text-black/65">
                We promise to honor this setting forever and definitely won&apos;t override it the very next time
                you search something in the address bar.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <Win11Button variant="accent" onClick={() => onNavigate(BUILTIN_URLS.BING)}>
                  Go test a search!
                </Win11Button>
                <Win11Button onClick={() => setStep(0)}>Back to Settings</Win11Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── 6. Decoy Coupons Tab Page ─────────────────────────────────────── */

export function CouponsDecoyPage({ onNavigate }: { onNavigate: (url: string) => void }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-gradient-to-br from-[#ECFDF5] to-[#EFF6FF] p-6 text-center text-black/90">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#005FB8]/10 text-[#005FB8]">
        <TagIcon className="h-6 w-6" />
      </div>
      <h1 className="mt-3 font-display text-[22px] font-bold">WAIT! Edge Found 47 Coupons!</h1>
      <p className="mt-1 max-w-md text-[13px] text-black/65">
        46 of them expired in 2019, and the 47th gives you <strong>$0.01 off</strong> orders over $500 at Pizza
        Palace.
      </p>
      <div className="mt-4 rounded-lg border border-dashed border-[#005FB8]/40 bg-white px-6 py-3 font-mono text-[14px] font-bold tracking-widest text-[#005FB8]">
        SAVE001PLEASE
      </div>
      <button
        type="button"
        onClick={() => onNavigate(BUILTIN_URLS.PIZZA)}
        className="mt-4 rounded-full bg-[#005FB8] px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#1A6DBE]"
      >
        Spend $500 at Pizza Palace
      </button>
    </div>
  );
}

/* ── 7. SmartScreen / Iframe-Blocked Page ──────────────────────────── */

export function SmartScreenBlockedPage({
  url,
  host,
  reason,
  joke,
  onGoBing,
  onTryIframe,
}: {
  url: string;
  host: string;
  reason: string;
  joke: string;
  onGoBing: () => void;
  onTryIframe: () => void;
}) {
  const [details, setDetails] = useState(false);

  return (
    <div className="flex min-h-full flex-col justify-center bg-[#B91C1C] px-8 py-10 text-white">
      <div className="mx-auto w-full max-w-xl">
        <div className="flex items-center gap-3">
          <ShieldAlertIcon className="h-10 w-10 shrink-0 text-white" />
          <span className="text-[12px] font-semibold uppercase tracking-wider text-white/80">
            Microsoft Defender SmartScreen (Hostile Edition)
          </span>
        </div>
        <h1 className="mt-3 font-display text-[26px] font-semibold leading-tight">
          {host} refused to connect inside Edge
        </h1>
        <p className="mt-3 text-[14px] leading-6 text-white/90">{joke}</p>
        <p className="mt-2 font-mono text-[11.5px] text-white/75">
          ERR_BLOCKED_BY_RESPONSE · {reason}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoBing}
            className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-white px-4 text-[13px] font-semibold text-[#991B1B] hover:bg-white/90"
          >
            <EdgeIcon className="h-4 w-4" />
            Go back to Bing (Recommended)
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-white/40 bg-white/10 px-3.5 text-[13px] font-medium text-white hover:bg-white/20"
          >
            Open in real browser tab
            <ExternalLinkIcon className="h-3.5 w-3.5" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setDetails((v) => !v)}
          className="mt-5 text-[12.5px] text-white/85 underline hover:text-white"
        >
          {details ? "Hide details" : "More information"}
        </button>

        {details && (
          <div className="mt-3 space-y-2 rounded-[6px] bg-black/20 p-3.5 text-[12px] text-white/85">
            <p>
              Many major websites send <code>X-Frame-Options: DENY</code> or{" "}
              <code>Content-Security-Policy: frame-ancestors</code> headers to prevent being embedded in an{" "}
              <code>&lt;iframe&gt;</code>. Try iframe-friendly live sites like <strong>example.com</strong>,{" "}
              <strong>en.wikipedia.org</strong>, or <strong>info.cern.ch</strong>.
            </p>
            <button type="button" onClick={onTryIframe} className="underline hover:text-white">
              Ignore SmartScreen and attempt raw iframe anyway (unsafe, probably blank)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
