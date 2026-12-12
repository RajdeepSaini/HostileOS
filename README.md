# HostileOS: The Worst Operating System on Earth

> A full-fledged Windows 11 parody OS deliberately engineered to be the most infuriating, counter-intuitive, and psychologically hostile user experience ever created.

---

## 1. Visual Aesthetic ("Windows 11")
* **OS Vibe:** Clean, deceptive **Windows 11** look and feel (centered taskbar, rounded Fluent UI windows, Segoe UI typography) that looks completely normal and trustworthy—until you try to use it.

---

## 2. The Boot Sequence (Locked In)
1. **The Classic Windows Dots → Random Drop:**
   * 5 plain solid white dots (`#FFFFFF`, no glow, no visible circle track) on pure black (`#000000`), using real Windows easing (slow across the top arc, fast dropping down through the bottom, slow climbing back up).
   * The spinner ramps up faster and faster until **the dots randomly detach one by one and drop straight down** under gravity, settling at the bottom of the black screen for ~2 seconds.
2. **The Lone Survivor Dot + Synced Progress Bar:**
   * **One lone white dot floats smoothly back up** into the empty invisible circle and spins solo, trying with all its might to load the OS.
   * A **Windows 11 progress bar** appears directly below the circle, with its loading speed **coupled to the dot's position** (slow while the dot struggles across the top, fast while it whips through the bottom).
   * At **`99%`**, it freezes, creeps forward a few pixels and snaps back twice, holds, **drops back to `98%`**, and finally hits `100%`.
3. **100% → Instant BSOD + Rickroll QR Trap:**
   * The exact millisecond it reaches `100%`, it crashes into a **Windows 11 BSOD** (`ERR_SUCCESS_FAILED_SUCCESSFULLY`).
   * Displays a real, scannable QR code pointing to *Never Gonna Give You Up* (*"Scan this QR code to fix the issue and restart"*).
   * Clicking `[I Scanned the QR Code]` triggers **2 confirmation prompts** verifying the user actually scanned it, before transitioning to the Login Screen.

---

## 3. The Login Sequence (Locked In)
1. **Impossible Login:** Clean Windows 11 login screen. Every password fails (`"Incorrect password"`), revealing `"Forgot Password?"` after the first failed attempt.
2. **Math Security Questions:**
   * **Q1–Q4:** Easy arithmetic and basic algebra (`12 × 4`, `2x + 6 = 14`, etc.).
   * **Q5:** An impossible wall of integrals, summations, Greek symbols, and matrices. Failing Q5 reveals `"Try another way"`.
3. **The Blind Reset Gauntlet:**
   * Enter New Password + Confirm Password (fully masked, **no reveal/eye toggle**).
   * On submit, re-enter the password **3 times in a row** for 3 absurd reasons (*"Verify you still remember it"*, *"Verify your keyboard didn't disconnect"*, *"Final check — the server wasn't looking"*). One typo wipes all fields.
4. **The "Got'em" Payoff:**
   * Displays **"Your privacy is our priority."** and returns to Login.
   * Typing your new password flashes **"Wrong password, try again."** for a second, then flips to **"Just kidding. Got'em."** and enters the OS.

---

## 4. Desktop & Window Manager (Locked In)
* **Shuffled / Misleading Window Controls:** Close/Minimize/Maximize buttons are swapped or deceptive, with dual-negative close confirmations (*"Are you sure you do not want to refrain from closing?"*) and fake `×` buttons.
* **Window Weight & Inertia:** Bigger windows have more physical mass—they **weigh down and lag behind your cursor** when dragged, and slide with momentum when released.

---

## 5. Built-in Apps

### Locked In
* **Phone App ("MathDial"):** No `0–9` keypad—only math operation buttons (`+7`, `×2`, `-3`, `÷2`, etc.) to mathematically build each digit/number before placing a call.
* **Calculator App ("Countulator"):** No `0–9` keypad—just **one giant `[+1]` click button** plus `[+]`, `[-]`, `[=]` (e.g., click 15 times for `15`).
* **Notepad ("InkPad"):** No physical keyboard—type using an on-screen keyboard whose **keys gently drift/swap places** after each click. Every character drains ink and fades lighter until invisible; to refill ink, **grab and shake the heavy Notepad window** left-and-right.

### Planned / To Finalize
* **File Explorer & Recycle Bin:** *(In progress)*
* **Browser ("Edge" / Pizza Challenge):** Ticking cart-reset timer, fake `×` ad popups, cursor-repelling `[Place Order]` button, hitbox drift, and dual-negative checkout modals.
* **Settings ("Control Panel"):** Big Bang Date of Birth Picker (13.8B-year 1px timeline), 800-checkbox GDPR consent, 10B alphabetical dropdown.

---

## 6. Action Center & Always-On Torment (Next After Apps)
* **Volume Control:** Slingshot projectile (miss = 100%), Frictionless Pinball Slider, and/or Scream-to-Adjust.
* **Sensory & Psychological Torment:** Phantom Discord/Slack/iPhone notifications, periodic 4-second **Inverted Mouse Trap** (X/Y axes flip), and a live **Rage-Quit Detector** (`Rage Index %`).

---

## 7. Tech Stack Ideas
* **Frontend:** React + Vite + Tailwind CSS + Framer Motion
* **Physics Engine:** Matter.js (window weight/inertia, falling boot dots, pinball sliders, evasive buttons)
* **Audio:** Web Audio API (procedural chimes, phantom notifications, off-key system sounds)
