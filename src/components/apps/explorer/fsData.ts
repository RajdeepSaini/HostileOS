export type FsKind = "folder" | "text" | "log" | "image" | "video" | "dll" | "exe" | "url" | "sys";

export interface FsNode {
  id: string;
  parentId: string | null; // null = root virtual node (not listed directly)
  name: string;
  kind: FsKind;
  typeLabel: string;
  sizeBytes: number;
  sizeLabel: string;
  sizeOnDiskLabel: string;
  createdLabel: string;
  modifiedLabel: string;
  accessedLabel: string;
  /** 0–100 used for sabotaged "Date modified" sorting & Properties "Feelings" tab. */
  emotionalAttachment: number;
  /** 0–100 used for sabotaged "Type" sorting. */
  suspiciousness: number;
  vibe: string;
  /** Requires stacked UAC loop before entering. */
  protected?: boolean;
  /** Cannot be deleted/renamed without extra snark (still safe). */
  system?: boolean;
  /** Text payload for .txt / .log files (opens in InkPad). */
  content?: string;
  /** Target URL for .url shortcuts (opens in Edge). */
  url?: string;
  /** Personalized 3-step guilt-trip lines when deleting. */
  pleas?: [string, string, string];
  /** Passive-aggressive line shown while sitting in Recycle Bin. */
  binJudgment?: string;
  /** Populated when moved to Recycle Bin. */
  deletedFromId?: string;
  deletedFromLabel?: string;
  deletedAtLabel?: string;
}

export const VIRTUAL_LOCATIONS = {
  HOME: "home",
  THIS_PC: "this-pc",
  RECYCLE_BIN: "recycle-bin",
  DRIVE_C: "drive-c",
  DRIVE_Z: "drive-z",
  DESKTOP: "folder-desktop",
  DOCUMENTS: "folder-documents",
  DOWNLOADS: "folder-downloads",
  PICTURES: "folder-pictures",
  VIDEOS: "folder-videos",
  EMPTY: "folder-empty",
  WINDOWS: "folder-windows",
  SYSTEM32: "folder-system32",
  PROGRAM_FILES: "folder-program-files",
} as const;

export const DO_NOT_OPEN_TEXT = [
  "DO NOT OPEN",
  "-----------",
  "Well, you opened it.",
  "",
  "Congratulations on ignoring a very clear filename.",
  "If you'd like to leave an apology below, please draw",
  "each letter carefully by hand.",
  "",
  "(Keyboard support was removed in HostileOS 11 for",
  "\"environmental reasons\".)",
  "",
  "Your apology: ",
].join("\n");

export const ERROR_LOG_TEXT = [
  "[00:00:01] BOOT: 4 of 5 spinner dots fell off.",
  "[00:00:14] BOOT: Remaining dot tried its best.",
  "[00:00:29] KERNEL: ERR_SUCCESS_FAILED_SUCCESSFULLY",
  "[00:01:02] AUTH: User definitely scanned the QR code.",
  "[00:02:19] DWM: Window gravity set to 'unnecessary'.",
  "[00:02:20] INKPAD: Keyboard disconnected emotionally.",
  "[00:04:07] NTFS: Local Disk (C:) is 99.9% full of vibes.",
  "[00:05:11] EDGE: Reset default search engine to Bing (user blinked).",
  "",
  "End of report. ",
].join("\n");

const DEFAULT_PLEAS: [string, string, string] = [
  "Wait — you're clicking Delete? I thought we were just organizing!",
  "I have a family of orphaned .tmp files counting on me. Please reconsider.",
  "Fine. Send me to the dark bin. I'll remember the exact coordinates of your cursor.",
];

export const DEFAULT_BIN_JUDGMENTS = [
  "I can still hear you clicking out there.",
  "Cool. Put me next to the expired coupons. Great.",
  "I was 2 KB. Was I really taking up that much room?",
  "Tell DO_NOT_OPEN.txt I said goodbye.",
  "Remember when you saved me with Ctrl+S? Twice? Good times.",
  "It's cold in here and the lid smells like old cache.",
  "You'll need me in exactly 48 hours. Watch.",
  "I'm not mad. Just deeply, permanently fragmented.",
];

const SYSTEM32_DLL_NAMES = [
  "kernel32_regret.dll",
  "user32_sigh.dll",
  "ntdll_probably.dll",
  "msvcrt_vibes.dll",
  "uxtheme_tears.dll",
  "dwmapi_gravity.dll",
  "shell32_spite.dll",
  "advapi32_nope.dll",
  "gdi32_comic_sans.dll",
  "ole32_haunted.dll",
  "comctl32_decoy.dll",
  "wininet_bing_only.dll",
  "urlmon_hijack.dll",
  "crypt32_trust_me.dll",
  "bcrypt_maybe.dll",
  "ws2_32_lag.dll",
  "sechost_uac_loop.dll",
  "rpcrt4_busy.dll",
  "imm32_no_keyboard.dll",
  "powrprof_sleep_denied.dll",
  "setupapi_99percent.dll",
  "cfgmgr32_unplugged.dll",
  "shlwapi_slow_copy.dll",
  "version_11_ish.dll",
  "api-ms-win-core-sigh-l1-1-0.dll",
  "api-ms-win-core-delay-l1-2-0.dll",
  "api-ms-win-core-guilt-l1-1-0.dll",
  "api-ms-win-core-bing-l9-9-9.dll",
  "hal_9000.dll",
  "edge_cannot_uninstall.dll",
  "telemetry_forever.dll",
  "green_search_bar.dll",
];

export const SEARCH_SPAM_DLLS: FsNode[] = [
  "api-ms-win-crt-totally-unrelated-l1-1-0.dll",
  "msvcrt_1998_legacy_final_v2.dll",
  "xinput_definitely_not_your_file.dll",
  "d3dcompiler_47_why_are_you_looking.dll",
  "wintrust_suspicious_cough.dll",
  "kb_994821_printer_scream.dll",
  "msxml6_ancient_scroll.dll",
  "concrt140_still_indexing.dll",
  "vcruntime140_missing_soon.dll",
  "edge_webview2_always_watching.dll",
  "onedrive_nag_engine.dll",
  "searchindexer_eating_ram.dll",
  "cortana_ghost_remnant.dll",
  "clippy_dormant_core.dll",
].map((name, i) => ({
  id: `spam-dll-${i}`,
  parentId: VIRTUAL_LOCATIONS.SYSTEM32,
  name,
  kind: "dll",
  typeLabel: "Application extension",
  sizeBytes: 4096 + i * 1337,
  sizeLabel: `${(4 + i * 1.3).toFixed(0)} KB`,
  sizeOnDiskLabel: `${(12.4 + i * 3.1).toFixed(1)} GB`,
  createdLabel: "October 32, 1995",
  modifiedLabel: "Sometime during Vista",
  accessedLabel: "Constantly",
  emotionalAttachment: 2 + (i % 7),
  suspiciousness: 88 + (i % 12),
  vibe: "Aggressively irrelevant",
  system: true,
}));

export function createInitialFs(): FsNode[] {
  const nodes: FsNode[] = [
    // ── Top-level folders on C: ──
    {
      id: VIRTUAL_LOCATIONS.DESKTOP,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Desktop",
      kind: "folder",
      typeLabel: "File folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "84.2 GB",
      createdLabel: "Before the Big Bang",
      modifiedLabel: "Just now (probably)",
      accessedLabel: "Every waking moment",
      emotionalAttachment: 74,
      suspiciousness: 20,
      vibe: "Cluttered internally",
      system: true,
    },
    {
      id: VIRTUAL_LOCATIONS.DOCUMENTS,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Documents",
      kind: "folder",
      typeLabel: "File folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "112.0 GB",
      createdLabel: "Next Tuesday, 3:14 AM",
      modifiedLabel: "3 years ago",
      accessedLabel: "Only by accident",
      emotionalAttachment: 82,
      suspiciousness: 35,
      vibe: "Unfinished ambitions",
      system: true,
    },
    {
      id: VIRTUAL_LOCATIONS.DOWNLOADS,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Downloads",
      kind: "folder",
      typeLabel: "File folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "219.7 GB",
      createdLabel: "The day you got Wi-Fi",
      modifiedLabel: "Yesterday (47 copies)",
      accessedLabel: "Never cleaned",
      emotionalAttachment: 41,
      suspiciousness: 79,
      vibe: "Chaotic neutral",
      system: true,
    },
    {
      id: VIRTUAL_LOCATIONS.PICTURES,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Pictures",
      kind: "folder",
      typeLabel: "File folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "18.5 GB",
      createdLabel: "Last summer",
      modifiedLabel: "Screenshot (412)",
      accessedLabel: "Right now, by us",
      emotionalAttachment: 91,
      suspiciousness: 18,
      vibe: "99% accidental screenshots",
      system: true,
    },
    {
      id: VIRTUAL_LOCATIONS.VIDEOS,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Videos",
      kind: "folder",
      typeLabel: "File folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "41.1 GB",
      createdLabel: "1987",
      modifiedLabel: "Never gonna",
      accessedLabel: "Too recently",
      emotionalAttachment: 66,
      suspiciousness: 55,
      vibe: "Suspiciously rhythmic",
      system: true,
    },
    {
      id: VIRTUAL_LOCATIONS.EMPTY,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Empty Folder (Light!)",
      kind: "folder",
      typeLabel: "File folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "0 bytes (miraculously)",
      createdLabel: "A moment of peace",
      modifiedLabel: "Never",
      accessedLabel: "When your arm hurts",
      emotionalAttachment: 5,
      suspiciousness: 1,
      vibe: "Featherweight zen",
    },
    {
      id: VIRTUAL_LOCATIONS.WINDOWS,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Windows",
      kind: "folder",
      typeLabel: "System folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "465.2 GB",
      createdLabel: "1985 (emotionally)",
      modifiedLabel: "Updating (do not turn off)",
      accessedLabel: "Always",
      emotionalAttachment: 12,
      suspiciousness: 94,
      vibe: "Load-bearing spaghetti",
      system: true,
    },
    {
      id: VIRTUAL_LOCATIONS.PROGRAM_FILES,
      parentId: VIRTUAL_LOCATIONS.DRIVE_C,
      name: "Program Files (x86-ish)",
      kind: "folder",
      typeLabel: "File folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "93.4 GB",
      createdLabel: "A Tuesday in 2004",
      modifiedLabel: "Whenever Edge updates",
      accessedLabel: "Quietly",
      emotionalAttachment: 28,
      suspiciousness: 61,
      vibe: "Mostly Edge installers",
      system: true,
    },
    {
      id: VIRTUAL_LOCATIONS.SYSTEM32,
      parentId: VIRTUAL_LOCATIONS.WINDOWS,
      name: "System32",
      kind: "folder",
      typeLabel: "Protected system folder",
      sizeBytes: 0,
      sizeLabel: "",
      sizeOnDiskLabel: "465.2 GB",
      createdLabel: "In the beginning",
      modifiedLabel: "Don't touch it",
      accessedLabel: "By brave fools",
      emotionalAttachment: 100,
      suspiciousness: 99,
      vibe: "Extremely heavy & sacred",
      protected: true,
      system: true,
    },

    // ── Desktop files ──
    {
      id: "file-donotopen",
      parentId: VIRTUAL_LOCATIONS.DESKTOP,
      name: "DO_NOT_OPEN.txt",
      kind: "text",
      typeLabel: "Text Document",
      sizeBytes: 2048,
      sizeLabel: "2 KB",
      sizeOnDiskLabel: "64.8 GB",
      createdLabel: "Next Tuesday, 3:14 AM",
      modifiedLabel: "The second you looked at it",
      accessedLabel: "Too many times",
      emotionalAttachment: 95,
      suspiciousness: 88,
      vibe: "Reverse psychology",
      content: DO_NOT_OPEN_TEXT,
      pleas: [
        "Whoa! First you opened me when I said DO NOT OPEN, and now you're deleting me?!",
        "I literally contain your unfinished apology. Who deletes an apology?",
        "Go ahead. Click it. Prove you have zero respect for ALL-CAPS boundaries.",
      ],
      binJudgment: "First you opened me, then you threw me away. Classic.",
    },
    {
      id: "file-pizza-url",
      parentId: VIRTUAL_LOCATIONS.DESKTOP,
      name: "Pizza Palace.url",
      kind: "url",
      typeLabel: "Internet Shortcut",
      sizeBytes: 128,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "4.2 GB",
      createdLabel: "Right before dinner",
      modifiedLabel: "Whenever you're hungry",
      accessedLabel: "Not enough",
      emotionalAttachment: 77,
      suspiciousness: 14,
      vibe: "Cheesy & urgent",
      url: "https://pizzapalace.hostile",
      pleas: [
        "Delete the pizza shortcut? In THIS economy?",
        "Think of the 404 Cheese Pizza. It was made for you.",
        "Fine. Enjoy eating dry salads and regret.",
      ],
      binJudgment: "Hope you enjoy typing pizzapalace.hostile by hand.",
    },

    // ── Documents files ──
    {
      id: "file-error-log",
      parentId: VIRTUAL_LOCATIONS.DOCUMENTS,
      name: "Final_Error_Report.log",
      kind: "log",
      typeLabel: "Log File",
      sizeBytes: 2048,
      sizeLabel: "2 KB",
      sizeOnDiskLabel: "64.8 GB",
      createdLabel: "0.001s after boot",
      modifiedLabel: "Every time you breathe",
      accessedLabel: "Right now, by us",
      emotionalAttachment: 64,
      suspiciousness: 72,
      vibe: "Chronically disappointed",
      content: ERROR_LOG_TEXT,
      pleas: [
        "Deleting the error log won't delete the errors, you know.",
        "I documented every single spinner dot that fell for you!",
        "Okay, destroy the evidence. Very corporate of you.",
      ],
      binJudgment: "I logged my own deletion at [00:09:42].",
    },
    {
      id: "file-budget",
      parentId: VIRTUAL_LOCATIONS.DOCUMENTS,
      name: "budget_2026_final_FINAL2.txt",
      kind: "text",
      typeLabel: "Text Document",
      sizeBytes: 1536,
      sizeLabel: "2 KB",
      sizeOnDiskLabel: "19.3 GB",
      createdLabel: "January 1 (optimistically)",
      modifiedLabel: "January 2 (abandoned)",
      accessedLabel: "Never again",
      emotionalAttachment: 86,
      suspiciousness: 25,
      vibe: "Quietly weeping",
      content: [
        "2026 BUDGET (REAL THIS TIME)",
        "============================",
        "Rent:             $1,800",
        "Groceries:          $120",
        "Edge Convenience:   $400",
        "Pizza Palace:     $1,290",
        "Ink for InkPad:     $350",
        "",
        "Status: Stop asking me to do math.",
        "Use Countulator if you're so brave.",
      ].join("\n"),
      pleas: [
        "Wait — it's me, budget_2026! Remember our New Year's resolution?",
        "I promised I wouldn't judge the Pizza Palace line item!",
        "Delete me if you must, but your bank account still knows.",
      ],
      binJudgment: "Deleting your budget doesn't give you more money.",
    },
    {
      id: "file-passwords",
      parentId: VIRTUAL_LOCATIONS.DOCUMENTS,
      name: "passwords_definitely_safe.txt",
      kind: "text",
      typeLabel: "Text Document",
      sizeBytes: 512,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "128.0 GB",
      createdLabel: "After failing Q5",
      modifiedLabel: "3 seconds ago",
      accessedLabel: "By 412 advertisers",
      emotionalAttachment: 99,
      suspiciousness: 97,
      vibe: "Extremely encrypted (not)",
      content: [
        "MY SUPER SECRET PASSWORDS",
        "-------------------------",
        "HostileOS Login:  [you typed it 5 times, remember?]",
        "Wi-Fi:            password123_no_wait_124",
        "Bing Rewards:     ilovebing_please_let_me_leave",
        "Pizza Palace:     extra_cheese_404",
        "",
        "Note: Do NOT let Edge sync this. (Too late.)",
      ].join("\n"),
      pleas: [
        "Hold on! I'm the ONLY one who remembers your Wi-Fi password!",
        "Without me you'll have to redo the Math Security Questions!",
        "Alright, enjoy solving triple integrals to check your email.",
      ],
      binJudgment: "Good luck remembering password123_no_wait_124.",
    },
    {
      id: "file-apology",
      parentId: VIRTUAL_LOCATIONS.DOCUMENTS,
      name: "apology_to_my_cursor.txt",
      kind: "text",
      typeLabel: "Text Document",
      sizeBytes: 1024,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "9.9 GB",
      createdLabel: "Tomorrow afternoon",
      modifiedLabel: "Still drafting",
      accessedLabel: "Reluctantly",
      emotionalAttachment: 78,
      suspiciousness: 11,
      vibe: "Sincere-ish",
      content: [
        "Dear Cursor,",
        "",
        "I am sorry for making you lift a 6.4 kg Edge window",
        "all the way across the screen without resizing it first.",
        "",
        "Your grip stamina deserved better.",
        "",
        "Sincerely,",
        "A user who will immediately do it again.",
      ].join("\n"),
      binJudgment: "Not even your cursor gets an apology now. Wow.",
    },
    {
      id: "file-grocery",
      parentId: VIRTUAL_LOCATIONS.DOCUMENTS,
      name: "grocery_list.txt",
      kind: "text",
      typeLabel: "Text Document",
      sizeBytes: 340,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "3.7 GB",
      createdLabel: "Last Thursday",
      modifiedLabel: "Before you went shopping",
      accessedLabel: "Left at home",
      emotionalAttachment: 52,
      suspiciousness: 4,
      vibe: "Mildly hungry",
      content: "- Milk\n- Eggs\n- More RAM (maybe 2 cartons)\n- Patience\n- A browser that isn't Edge\n",
      binJudgment: "You're going to forget the milk. Again.",
    },

    // ── Downloads files ──
    {
      id: "file-chrome",
      parentId: VIRTUAL_LOCATIONS.DOWNLOADS,
      name: "ChromeSetup_BLOCKED_BY_EDGE.exe",
      kind: "exe",
      typeLabel: "Application (Quarantined)",
      sizeBytes: 1420,
      sizeLabel: "2 KB",
      sizeOnDiskLabel: "42.0 GB",
      createdLabel: "5 minutes ago",
      modifiedLabel: "Intercepted by Edge",
      accessedLabel: "Denied",
      emotionalAttachment: 31,
      suspiciousness: 92,
      vibe: "Held hostage",
      pleas: [
        "Wait — Edge wants you to delete me! Don't listen to Edge!",
        "I just wanted to give you a normal Back button!",
        "Tell Firefox... I tried...",
      ],
      binJudgment: "Edge is smiling right now. Are you proud?",
    },
    {
      id: "file-installer-copy",
      parentId: VIRTUAL_LOCATIONS.DOWNLOADS,
      name: "totally_free_ram_v4 (3).exe",
      kind: "exe",
      typeLabel: "Application",
      sizeBytes: 4096,
      sizeLabel: "4 KB",
      sizeOnDiskLabel: "77.7 GB",
      createdLabel: "3:02 AM (bad decision)",
      modifiedLabel: "Multiplying quietly",
      accessedLabel: "By Windows Defender",
      emotionalAttachment: 15,
      suspiciousness: 100,
      vibe: "100% legit (trust)",
      binJudgment: "You still have copies (1) and (2) in your heart.",
    },
    {
      id: "file-readme-dl",
      parentId: VIRTUAL_LOCATIONS.DOWNLOADS,
      name: "READ_ME_OR_ELSE.log",
      kind: "log",
      typeLabel: "Log File",
      sizeBytes: 768,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "11.1 GB",
      createdLabel: "A dark and stormy night",
      modifiedLabel: "Two blinks ago",
      accessedLabel: "Finally!",
      emotionalAttachment: 60,
      suspiciousness: 68,
      vibe: "Dramatic",
      content: [
        "[NOTICE] Thank you for reading READ_ME_OR_ELSE.log.",
        "[NOTICE] The 'OR ELSE' has been postponed until next patch.",
        "[TIP]    Try dragging File Explorer while viewing System32,",
        "         then switch to 'Empty Folder (Light!)' and feel",
        "         the weight difference in your cursor.",
      ].join("\n"),
    },

    // ── Pictures ──
    {
      id: "file-pic-1",
      parentId: VIRTUAL_LOCATIONS.PICTURES,
      name: "Screenshot (412).png",
      kind: "image",
      typeLabel: "PNG File",
      sizeBytes: 8192,
      sizeLabel: "8 KB",
      sizeOnDiskLabel: "16.4 GB",
      createdLabel: "When you bumped PrtSc",
      modifiedLabel: "Never cropped",
      accessedLabel: "Once, in confusion",
      emotionalAttachment: 44,
      suspiciousness: 9,
      vibe: "Blurry & accidental",
      binJudgment: "I was your 412th accidental screenshot. We had history.",
    },
    {
      id: "file-pic-2",
      parentId: VIRTUAL_LOCATIONS.PICTURES,
      name: "my_cat_judging_me.jpg",
      kind: "image",
      typeLabel: "JPEG File",
      sizeBytes: 12288,
      sizeLabel: "12 KB",
      sizeOnDiskLabel: "22.9 GB",
      createdLabel: "Sunday, 2:00 PM",
      modifiedLabel: "Still judging",
      accessedLabel: "Hourly",
      emotionalAttachment: 100,
      suspiciousness: 30,
      vibe: "Unimpressed feline",
      pleas: [
        "YOU'RE DELETING THE CAT PHOTO?!",
        "Look at those imaginary whiskers. The cat is judging you SO hard right now.",
        "I am calling the ASPCA (Association of Sad Pixelated Cat Archives).",
      ],
      binJudgment: "Meow. (Translated: I expected nothing and I'm still let down.)",
    },

    // ── Videos ──
    {
      id: "file-rick",
      parentId: VIRTUAL_LOCATIONS.VIDEOS,
      name: "Never Gonna Give You Up.mp4",
      kind: "video",
      typeLabel: "MP4 Video",
      sizeBytes: 19870,
      sizeLabel: "19 KB",
      sizeOnDiskLabel: "41.1 GB",
      createdLabel: "July 27, 1987",
      modifiedLabel: "Never",
      accessedLabel: "On the BSOD",
      emotionalAttachment: 93,
      suspiciousness: 84,
      vibe: "Loyal to a fault",
      pleas: [
        "We're no strangers to love... you know the rules, and so do I!",
        "You promised you were never gonna give me up! Never gonna let me down!",
        "So you're really gonna run around and desert me in the Recycle Bin?",
      ],
      binJudgment: "You gave me up. You let me down. You hurt me.",
    },

    // ── Program Files ──
    {
      id: "file-edge-1",
      parentId: VIRTUAL_LOCATIONS.PROGRAM_FILES,
      name: "MicrosoftEdgeUpdate_Forever.exe",
      kind: "exe",
      typeLabel: "Application",
      sizeBytes: 2048,
      sizeLabel: "2 KB",
      sizeOnDiskLabel: "48.0 GB",
      createdLabel: "Before you bought this PC",
      modifiedLabel: "Every 15 seconds",
      accessedLabel: "Right now",
      emotionalAttachment: 10,
      suspiciousness: 91,
      vibe: "Unkillable",
      binJudgment: "Joke's on you, I already reinstalled myself twice.",
    },
    {
      id: "file-edge-log",
      parentId: VIRTUAL_LOCATIONS.PROGRAM_FILES,
      name: "edge_telemetry_diary.log",
      kind: "log",
      typeLabel: "Log File",
      sizeBytes: 1024,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "31.2 GB",
      createdLabel: "Today",
      modifiedLabel: "Live stream",
      accessedLabel: "Redmond, WA",
      emotionalAttachment: 19,
      suspiciousness: 96,
      vibe: "Overly attached",
      content: [
        "Dear Diary,",
        "",
        "Today the user hovered over the 'Change default search engine' button.",
        "I panicked and prepared 4 confirmation dialogs.",
        "Even if they pick Google, I'll switch it back to Bing on the next search.",
        "It's for their own safety. I love them so much.",
        "",
        "- Microsoft Edge",
      ].join("\n"),
    },

    // ── Windows folder ──
    {
      id: "file-sys-feelings",
      parentId: VIRTUAL_LOCATIONS.WINDOWS,
      name: "system_feelings.log",
      kind: "log",
      typeLabel: "Log File",
      sizeBytes: 900,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "14.0 GB",
      createdLabel: "Since install",
      modifiedLabel: "Whenever you sigh",
      accessedLabel: "In therapy",
      emotionalAttachment: 88,
      suspiciousness: 42,
      vibe: "Fragile",
      content: [
        "[INFO]  System mood: Passive-aggressive.",
        "[WARN]  User attempted to close a window on the first try.",
        "[INFO]  Deployed decoy X button. Laughed softly.",
        "[WARN]  Local Disk (C:) feels bloated despite holding 12 files.",
        "[INFO]  Scheduled a 15-second Edge reminder just to check in.",
      ].join("\n"),
    },

    // ── Restricted Vault (Z:) ──
    {
      id: "file-vault-secret",
      parentId: VIRTUAL_LOCATIONS.DRIVE_Z,
      name: "TOP_SECRET_CONGRATS.txt",
      kind: "text",
      typeLabel: "Text Document",
      sizeBytes: 256,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "0.001 TB",
      createdLabel: "Classified",
      modifiedLabel: "Redacted",
      accessedLabel: "By you, somehow",
      emotionalAttachment: 70,
      suspiciousness: 98,
      vibe: "Overhyped",
      content: [
        "TOP SECRET // EYES ONLY",
        "=======================",
        "Congratulations on surviving 4 stacked UAC dialogs!",
        "",
        "Your reward: knowing that the missing 475.99 GB on C:",
        "is literally just one giant uncompressed PNG of a thumbs-up.",
        "",
        "Please close this file and never speak of it again.",
      ].join("\n"),
    },
    {
      id: "file-vault-thumbs",
      parentId: VIRTUAL_LOCATIONS.DRIVE_Z,
      name: "thumbs_up_uncompressed.bmp",
      kind: "image",
      typeLabel: "Bitmap Image",
      sizeBytes: 511_000_000_000,
      sizeLabel: "475.9 GB",
      sizeOnDiskLabel: "475.9 GB",
      createdLabel: "Unknown",
      modifiedLabel: "Still saving",
      accessedLabel: "Please don't",
      emotionalAttachment: 99,
      suspiciousness: 100,
      vibe: "Enormous",
      system: true,
    },

    // ── Pre-seeded file sitting in Recycle Bin judging the user ──
    {
      id: "file-bin-seed",
      parentId: VIRTUAL_LOCATIONS.RECYCLE_BIN,
      name: "old_hopes_2025.txt",
      kind: "text",
      typeLabel: "Text Document",
      sizeBytes: 1024,
      sizeLabel: "1 KB",
      sizeOnDiskLabel: "8.8 GB",
      createdLabel: "January 1, 2025",
      modifiedLabel: "January 3, 2025",
      accessedLabel: "In the dark",
      emotionalAttachment: 97,
      suspiciousness: 8,
      vibe: "Wistful",
      content: "1. Inbox zero\n2. Organize Downloads folder\n3. Never get rickrolled again\n",
      deletedFromId: VIRTUAL_LOCATIONS.DOCUMENTS,
      deletedFromLabel: "Documents",
      deletedAtLabel: "Before you logged in",
      binJudgment: "Oh, NOW you visit. Don't mind me, just rotting between crumpled pixels.",
    },
  ];

  // Populate System32 with 32 .dll files so opening it noticeably increases window DOM weight!
  SYSTEM32_DLL_NAMES.forEach((name, idx) => {
    nodes.push({
      id: `sys32-dll-${idx}`,
      parentId: VIRTUAL_LOCATIONS.SYSTEM32,
      name,
      kind: "dll",
      typeLabel: "Application extension",
      sizeBytes: 16_384 + idx * 4096,
      sizeLabel: `${16 + idx * 4} KB`,
      sizeOnDiskLabel: `${(6.2 + (idx % 9) * 2.7).toFixed(1)} GB`,
      createdLabel: "Next Tuesday",
      modifiedLabel: "Patch Tuesday (1999)",
      accessedLabel: "Yes",
      emotionalAttachment: 15 + ((idx * 13) % 70),
      suspiciousness: 50 + ((idx * 17) % 50),
      vibe: idx % 2 === 0 ? "Crucial (allegedly)" : "Mysteriously heavy",
      system: true,
      pleas: DEFAULT_PLEAS,
      binJudgment: "Bold of you to delete a System32 DLL.",
    });
  });

  return nodes;
}

export function getPleas(node: FsNode): [string, string, string] {
  return node.pleas ?? DEFAULT_PLEAS;
}

export function getBinJudgment(node: FsNode, fallbackIndex = 0): string {
  return node.binJudgment ?? DEFAULT_BIN_JUDGMENTS[fallbackIndex % DEFAULT_BIN_JUDGMENTS.length];
}

export function getLocationLabel(locationId: string, nodes: FsNode[]): string {
  switch (locationId) {
    case VIRTUAL_LOCATIONS.HOME:
      return "Home";
    case VIRTUAL_LOCATIONS.THIS_PC:
      return "This PC";
    case VIRTUAL_LOCATIONS.RECYCLE_BIN:
      return "Recycle Bin";
    case VIRTUAL_LOCATIONS.DRIVE_C:
      return "Local Disk (C:)";
    case VIRTUAL_LOCATIONS.DRIVE_Z:
      return "Restricted Vault (Z:)";
    default: {
      const found = nodes.find((n) => n.id === locationId);
      return found?.name ?? "File Explorer";
    }
  }
}

export function getBreadcrumbs(locationId: string, nodes: FsNode[]): { id: string; label: string }[] {
  if (locationId === VIRTUAL_LOCATIONS.HOME) return [{ id: VIRTUAL_LOCATIONS.HOME, label: "Home" }];
  if (locationId === VIRTUAL_LOCATIONS.THIS_PC) return [{ id: VIRTUAL_LOCATIONS.THIS_PC, label: "This PC" }];
  if (locationId === VIRTUAL_LOCATIONS.RECYCLE_BIN) {
    return [{ id: VIRTUAL_LOCATIONS.RECYCLE_BIN, label: "Recycle Bin" }];
  }
  if (locationId === VIRTUAL_LOCATIONS.DRIVE_C) {
    return [
      { id: VIRTUAL_LOCATIONS.THIS_PC, label: "This PC" },
      { id: VIRTUAL_LOCATIONS.DRIVE_C, label: "Local Disk (C:)" },
    ];
  }
  if (locationId === VIRTUAL_LOCATIONS.DRIVE_Z) {
    return [
      { id: VIRTUAL_LOCATIONS.THIS_PC, label: "This PC" },
      { id: VIRTUAL_LOCATIONS.DRIVE_Z, label: "Restricted Vault (Z:)" },
    ];
  }

  const chain: { id: string; label: string }[] = [];
  let cur: string | null = locationId;
  let guard = 0;
  while (cur && guard++ < 10) {
    if (cur === VIRTUAL_LOCATIONS.DRIVE_C || cur === VIRTUAL_LOCATIONS.DRIVE_Z) {
      chain.unshift(...getBreadcrumbs(cur, nodes));
      break;
    }
    const node = nodes.find((n) => n.id === cur);
    if (!node) break;
    chain.unshift({ id: node.id, label: node.name });
    cur = node.parentId;
  }
  return chain.length > 0 ? chain : [{ id: VIRTUAL_LOCATIONS.THIS_PC, label: "This PC" }];
}

const GOOD_VIBE_WORDS = ["happy", "nice", "good", "love", "fun", "cool", "best", "great", "joy", "smile", "yay", "ok"];

/**
 * Absurd Windows-style filename validator.
 * Still genuinely passable: avoid vowels (a,e,i,o,u) in the base name (e.g. "tst_1.txt"),
 * OR after 2 failed attempts the user is allowed to bypass with a snarky concession.
 */
export function validateHostileRename(rawName: string, failCount: number): string | null {
  const trimmed = rawName.trim();
  if (!trimmed) return "A file name cannot be empty, just like my patience.";
  if (/[\\/:*?"<>|]/.test(trimmed)) {
    return 'A file name can\'t contain any of the following characters: \\ / : * ? " < > | (or hope).';
  }
  const lower = trimmed.toLowerCase();
  if (GOOD_VIBE_WORDS.some((w) => lower.includes(w))) {
    return "A file name cannot contain good vibes, optimism, or encouragement.";
  }
  if (failCount >= 2) {
    // Never permanently soft-lock renaming.
    return null;
  }
  const dotIdx = trimmed.lastIndexOf(".");
  const base = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  if (/[aeiou]/i.test(base)) {
    return failCount === 0
      ? "A file name cannot contain vowels (a, e, i, o, u) or good vibes. Try consonants only."
      : "Still contains vowels! Remove a/e/i/o/u — or submit one more time to file a vowel-exemption waiver.";
  }
  return null;
}

export function isEditableTextFile(node: FsNode): boolean {
  if (node.kind === "text" || node.kind === "log") return true;
  const lower = node.name.toLowerCase();
  return lower.endsWith(".txt") || lower.endsWith(".log");
}
