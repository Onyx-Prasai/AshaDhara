# AashaDhara

> **One lesson. Every child. Their own way to understand.**

AashaDhara is an AI-powered inclusive learning companion for classrooms. A teacher uploads a textbook photo, PDF, or pasted text. A local AI model creates accessible versions of the same lesson — **Read** (Easy Read), **Listen** (spoken audio), **See** (visual steps), **Practice** (quiz with hints), a **Teacher Plan**, and an editable **IEP draft** — so every student can learn in the way that works best for them.

---

## Tech Stack

- **Frontend & Backend:** Next.js (App Router), TypeScript, Tailwind CSS
- **Database:** MySQL (XAMPP) via `mysql2`
- **Local AI:** Ollama (`gemma4:e4b`) called server-side only (`format: "json"`, `think: false`, `temperature: 0.3`, `num_ctx: 4096`)
- **Client-side Input & Audio:** `pdfjs-dist` (PDF text), `tesseract.js` (`eng+nep` OCR), browser `SpeechSynthesis`

---

## Setup Steps

### 1. Start MySQL (XAMPP)
1. Open **XAMPP Control Panel** and start **MySQL**.
2. Create the `aashadhara` database:
   ```powershell
   "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS aashadhara CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```

### 2. Pull and Start Ollama
```powershell
ollama pull gemma4:e4b
ollama serve
```

### 3. Configure Environment Variables
Ensure `.env.local` exists in the project root:
```env
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=gemma4:e4b
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=
DB_NAME=aashadhara
```

### 4. Install Dependencies & Run
```powershell
pnpm install
pnpm dev
```

### 5. Seed the Demo Database
Visit `http://localhost:3000/api/setup` once (or click **Verify / seed demo database** in **Settings**). This creates all tables and seeds:
- **Demo Teacher** (`demo@aashadhara.local`)
- **Grade 5 Science** class
- **3 demo students** using pseudonyms only: **Aarav**, **Sita**, and **Ramesh**

To seed 5 days of demo progress for presentations, open `/progress` and click **Load 5-day demo progress**.

---

## AI Safety & Privacy

- **AI supports teachers, does not diagnose, and teachers review all output.**
- Generated materials are cached in MySQL (`materials` table) so reopening a lesson does not call the model again.
- Student profiles use pseudonyms only and never store diagnoses or personal details.

---

## Accessibility Statement

**Target:** WCAG 2.2 Level AA

### What Was Built & Tested
- **Keyboard-only navigation:** Full keyboard operation (`Tab`, `Shift+Tab`, `Arrow` keys, `Enter`, `Space`, `Home`, `End`, `Esc`), skip-to-content link, roving `tabIndex` mode picker, native `<dialog>` modals, and zero single-character shortcuts.
- **Screen reader support (NVDA):** Semantic landmarks (`header`, `nav`, `main`, `footer`), one `<h1>` per page, logical heading order, `aria-live` announcements, and programmatic focus movement after major actions.
- **Visual & cognitive comfort:** Light, Dark, and High-contrast themes (verified ≥ 4.5:1 text contrast), 4 text size levels, Atkinson Hyperlegible dyslexia-friendly font, adjustable line spacing, Focus mode (calm screen), `prefers-reduced-motion` support, and no timers or auto-playing audio.
- **Charts & print:** Data table alternatives (`<details>`), text summaries, pattern/label indicators (never color alone), and a clean print stylesheet.

### Known Limits
- **Browser SpeechSynthesis voices:** Audio playback in **Listen** mode depends on voices installed in the user's OS/browser. If a Nepali (`ne`) voice is not installed on the device, AashaDhara displays a plain-language notice and provides the full transcript.
- **First-time Nepali OCR:** Using **Upload photo** with Nepali text downloads ~15 MB of `tesseract.js` language data the first time; an internet connection is required on first use.
