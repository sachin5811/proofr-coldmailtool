# ReachOut — Codebase Study & Interview Guide

This guide explains **every file and component** in ReachOut: what it is, why it exists, which library or concept it uses, how data flows through it, and a small example. At the end are **15 likely interview questions and concise answers**.

---

## Part 1: Backend (`reachout/server`)

### 1. `server/index.js`
- **What it is:** The Express application entry point.
- **Why it exists:** Wires middleware (`cors`, `express.json`), mounts all 5 API route groups, defines a central error handler, connects to MongoDB, and starts the HTTP server.
- **Library / Concept:** Express app lifecycle, CORS, middleware pipeline, Mongoose connection before `app.listen()`.
- **Data flow:** Incoming HTTP request → `cors()` → `express.json()` → `/api/*` router → response JSON (or `next(err)` → central error handler).
- **Example:**
  ```js
  app.use('/api/matches', matchesRoutes);
  ```

### 2. `server/.env.example`
- **What it is:** A template listing required environment variables without real secrets.
- **Why it exists:** Lets other developers configure `MONGODB_URI`, `MY_TEST_EMAIL`, or Gmail credentials locally in `.env` while `.gitignore` keeps `.env` out of Git.
- **Library / Concept:** `dotenv` configuration and secret hygiene.
- **Data flow:** `dotenv.config()` reads `.env` at startup and populates `process.env`.
- **Example:** `SMTP_MODE=ethereal` tells `routes/emails.js` to use a free Ethereal test inbox.

### 3. `server/models/User.js`
- **What it is:** Mongoose schema and model for a student user.
- **Why it exists:** Persists the student's background (`name`, `email`, `college`, `city`, `skills`, `interests`, `pastExperience`, `targetRole`, `cvTextPreview`) so Steps 2–5 can look them up by `userId`.
- **Library / Concept:** Mongoose `Schema` with array fields (`[String]`) and `{ timestamps: true }`.
- **Data flow:** `POST /api/profile` validates request body → saves/updates a `User` document in MongoDB's `users` collection.
- **Example:** `{ name: "Sachin", college: "IIT Delhi", skills: ["React", "Node.js"] }`.

### 4. `server/models/Founder.js`
- **What it is:** Mongoose schema and model for a startup founder record.
- **Why it exists:** Gives structured typing and querying for the 40 seeded Indian startups.
- **Library / Concept:** Mongoose `Schema`.
- **Data flow:** `seed/seed.js` inserts `startups.json` entries into the `founders` collection; `routes/matches.js` and `routes/founders.js` query them with `.lean()`.
- **Example:** `{ name: "Harshil Mathur", company: "Razorpay", sector: "fintech", tags: ["Node.js", "Python"] }`.

### 5. `server/models/Outreach.js`
- **What it is:** Mongoose schema and model tracking each drafted or sent email.
- **Why it exists:** Connects a `User` (`userId`) and a `Founder` (`founderId`) via `ObjectId` references and enforces the 5 allowed tracker statuses via an `enum`.
- **Library / Concept:** Mongoose references (`ref: 'Founder'`), `.populate()`, and schema `enum` validation.
- **Data flow:** Created as `'Drafted'` on `/api/emails/draft`, updated to `'Sent'` (with `sentAt` and `previewUrl`) on `/api/emails/send`, and updated via `PATCH /api/outreach/:id`.
- **Example:** `enum: ['Drafted', 'Sent', 'Replied', 'Follow-up', 'No response']`.

### 6. `server/utils/parseCv.js`
- **What it is:** Utility wrapping `pdf-parse`.
- **Why it exists:** Isolates PDF binary parsing so routes stay thin and testable.
- **Library / Concept:** `pdf-parse` reading an in-memory `Buffer` from Multer (`req.file.buffer`).
- **Data flow:** PDF `Buffer` → `pdfParse(buffer)` → collapsed whitespace plain text string.
- **Example:** `const text = await parseCvBuffer(req.file.buffer);`

### 7. `server/utils/extractSkills.js`
- **What it is:** Deterministic keyword matcher for technical skills and startup sectors.
- **Why it exists:** Extracts skills/interests from CV text locally without calling any paid AI/LLM API.
- **Library / Concept:** JavaScript RegExp with boundary checks and `escapeRegex()` so special characters like `C++` and `Node.js` match safely.
- **Data flow:** Raw CV text → `extractSkillsAndInterests(rawText)` → `{ skills: [...], interests: [...] }`.
- **Example:** Text `"Built APIs in Node.js for fintech"` → `{ skills: ["Node.js"], interests: ["fintech"] }`.

### 8. `server/utils/matcher.js`
- **What it is:** Weighted 0–100 scoring and explanation engine.
- **Why it exists:** Ranks founders transparently using four sub-scores: skills (40), interests (25), role fit (20), and college/city (15).
- **Library / Concept:** Pure JS array filtering, normalization, weighted scoring, sorting, and returning structured `overlaps` + `reasons`.
- **Data flow:** `(user, founders[])` → `scoreFounderForUser` for each → sorted descending → top 20 returned.
- **Example:** 2 shared skills + matching sector + tech role fit → `score: 76`, `reasons: ["Both work with React, Node.js", ...]`.

### 9. `server/utils/emailTemplates.js`
- **What it is:** Rule-based personalized cold-email generator.
- **Why it exists:** Selects the strongest overlap template (`shared_college`, `shared_skill`, `shared_interest`, or `generic`), fills only verified facts, and enforces a short `< 120` word structure with one ask.
- **Library / Concept:** Template selection priority (`if/else if` on verified `overlaps`), string composition, word counting.
- **Data flow:** `(user, founder)` → calls `scoreFounderForUser` → picks template → returns `{ subject, body, templateUsed, wordCount, reasons }`.
- **Example:** If `overlaps.sharedCollege` is `"IIT Delhi"`, uses the `shared_college` template.

### 10. `server/utils/emailFinder.js`
- **What it is:** Email pattern generator and domain MX verifier.
- **Why it exists:** Generates plausible corporate patterns (`first@`, `first.last@`, `f.last@`) and checks domain mail-server readiness using Node's built-in DNS module, always marking results `"unverified pattern guess"`.
- **Library / Concept:** Node `dns.promises.resolveMx()` + `Promise.race()` timeout guard.
- **Data flow:** `(founder.name, founder.domain)` → pattern array + MX DNS lookup → `{ domain, hasMx, mxRecords, mxStatusNote, candidates }`.
- **Example:** `("Harshil Mathur", "razorpay.com")` → `harshil@razorpay.com (unverified pattern guess)` + `MX found: aspmx.l.google.com`.

### 11. `server/seed/startups.json` & `server/seed/seed.js`
- **What they are:** Hand-curated dataset of 40 Indian startups and an idempotent MongoDB loader script.
- **Why they exist:** Replaces scraping with clean, inspectable JSON data and lets anyone reset/seed MongoDB with `npm run seed`.
- **Library / Concept:** Node `fs.readFileSync`, `JSON.parse`, Mongoose `deleteMany` + `insertMany`.
- **Data flow:** `startups.json` → parsed array → `Founder.deleteMany({})` → `Founder.insertMany(startups)`.
- **Example:** Top-level `_note` reminds the author to verify entries before submission.

### 12. `server/routes/profile.js`
- **What it is:** Express router mounted at `/api/profile`.
- **Why it exists:** Handles PDF CV uploads (`POST /upload-cv`), profile creation/updates (`POST /`), and profile retrieval (`GET /:userId`).
- **Library / Concept:** `express.Router()`, `multer({ storage: multer.memoryStorage() })` with file-type & 5 MB limits.
- **Data flow:** Multipart form PDF → Multer buffer → `parseCvBuffer` → `extractSkillsAndInterests` → JSON chips.
- **Example:** `POST /api/profile` returns `{ user }` with its generated MongoDB `_id`.

### 13. `server/routes/matches.js`
- **What it is:** Express router mounted at `/api/matches`.
- **Why it exists:** Computes and returns the top 20 ranked founders for `:userId`.
- **Library / Concept:** Express route params (`req.params.userId`), Mongoose `.lean()` for fast plain JS objects.
- **Data flow:** `userId` → load `User` & all `Founder`s → `rankFoundersForUser` → `{ user, matches }`.
- **Example:** `GET /api/matches/6b14...` returns 20 sorted match objects.

### 14. `server/routes/founders.js`
- **What it is:** Express router mounted at `/api/founders`.
- **Why it exists:** Powers Step 3's single-founder view with match reasons and email guesses.
- **Library / Concept:** Express path param (`:id`) + optional query param (`?userId=...`) + `findFounderEmails`.
- **Data flow:** `founderId` (+ optional `userId`) → loads founder, computes score if `userId` present, runs MX check → `{ founder, match, emailFinder }`.
- **Example:** `GET /api/founders/6b14...?userId=...`.

### 15. `server/routes/emails.js`
- **What it is:** Express router mounted at `/api/emails`.
- **Why it exists:** Generates drafts (`POST /draft`) and safely sends test emails (`POST /send`) using Nodemailer.
- **Library / Concept:** Nodemailer (`createTestAccount` for Ethereal or Gmail SMTP), safety guard `resolveSafeRecipient()` blocking founder domains.
- **Data flow:** Draft creates/updates a `'Drafted'` `Outreach` doc; Send sends mail to `user.email` / Ethereal, then updates status to `'Sent'` with `previewUrl`.
- **Example:** `nodemailer.getTestMessageUrl(info)` returns a clickable Ethereal inbox URL.

### 16. `server/routes/outreach.js`
- **What it is:** Express router mounted at `/api/outreach`.
- **Why it exists:** Lists tracked outreach rows (`GET /`) and updates status from Step 5 (`PATCH /:id`).
- **Library / Concept:** Mongoose `.populate('founderId', ...)` and `findByIdAndUpdate` with `runValidators: true`.
- **Data flow:** `PATCH /api/outreach/:id` with `{ status: "Replied" }` → validates against `OUTREACH_STATUSES` → returns updated populated row.
- **Example:** `GET /api/outreach?userId=...` sorts by `updatedAt: -1`.

---

## Part 2: Frontend (`reachout/client`)

### 17. `client/vite.config.js` & `client/index.html`
- **What they are:** Vite bundler config and single HTML shell.
- **Why they exist:** Vite compiles React JSX quickly and proxies `/api/*` requests to `http://localhost:5000` so dev requests avoid CORS issues.
- **Library / Concept:** Vite dev server proxy (`server.proxy['/api']`).
- **Data flow:** Browser requests `/api/matches/...` on port 5173 → Vite forwards to `http://localhost:5000/api/matches/...`.
- **Example:** `target: 'http://localhost:5000'`.

### 18. `client/src/main.jsx` & `client/src/App.jsx`
- **What they are:** React DOM mount point and root router shell.
- **Why they exist:** Wraps the app in `UserProvider` and `BrowserRouter`, provides a skip link, header, footer, and maps the 5 stepper URLs to the 5 page components.
- **Library / Concept:** React 18 `createRoot`, `react-router-dom` `Routes` / `Route` / `Navigate`.
- **Data flow:** URL path (`/`, `/matches`, `/founder/:id`, `/email/:id`, `/tracker`) → renders matching Page inside `<main>`.
- **Example:** `<Route path="/founder/:id" element={<FounderPage />} />`.

### 19. `client/src/api.js`
- **What it is:** Centralized Axios client and named API helper functions.
- **Why it exists:** Keeps HTTP details (`baseURL`, headers, response unwrapping) out of UI components.
- **Library / Concept:** Axios instance (`axios.create`), `FormData` for PDF uploads.
- **Data flow:** Page calls `await fetchMatches(userId)` → Axios `GET /api/matches/:userId` → returns `data`.
- **Example:** `export async function updateOutreachStatus(outreachId, status) { ... }`.

### 20. `client/src/context/UserContext.jsx`
- **What it is:** React Context holding `userId`, `user`, `selectedFounderId`, and session helpers.
- **Why it exists:** Shares the active student profile across all 5 steps without Redux and restores `userId` from `localStorage` on page refresh.
- **Library / Concept:** `createContext`, `useContext`, `useState`, `useEffect`, `localStorage`.
- **Data flow:** On mount, reads `reachout_user_id` from `localStorage` → calls `fetchProfile(userId)` → provides `user` to any component calling `useUser()`.
- **Example:** `const { userId, user, saveSessionUser } = useUser();`.

### 21. `client/src/components/Stepper.jsx`
- **What it is:** 5-step horizontal progress navigation bar.
- **Why it exists:** Shows which step the user is on (`aria-current="step"`) and lets them jump between unlocked steps.
- **Library / Concept:** React Router `NavLink`, derived state from `useUser()`.
- **Data flow:** Reads `currentStep` prop + `userId` / `selectedFounderId` from `UserContext` to enable/disable links.
- **Example:** Step 2 is disabled until `userId` exists.

### 22. `client/src/components/SkillChips.jsx`
- **What it is:** Reusable editable tag-chip editor.
- **Why it exists:** Lets the student review, add, or remove CV-extracted skills and interests before saving.
- **Library / Concept:** Controlled React input (`useState`), `onKeyDown` handling with `isComposing` guard, array immutability.
- **Data flow:** Receives `items` and `onChange` from `ProfilePage` → calls `onChange([...items, newChip])` or `onChange(items.filter(...))`.
- **Example:** Pressing Enter adds `"FastAPI"` without submitting the outer profile form (`e.preventDefault()`).

### 23. `client/src/components/FounderCard.jsx`
- **What it is:** Summary card for one ranked founder match.
- **Why it exists:** Displays name, role, company, score badge, sector, city, and one-line match summary with a link to Step 3.
- **Library / Concept:** Presentational React component + CSS Grid alignment.
- **Data flow:** Receives `match` and `onSelect` props from `MatchesPage`.
- **Example:** `<FounderCard match={m} onSelect={(id) => selectFounder(id)} />`.

### 24. `client/src/components/EmailEditor.jsx`
- **What it is:** Controlled form for editing the email subject and body with a live word counter.
- **Why it exists:** Gives the student full control over the generated draft and warns visually if the body crosses 120 words.
- **Library / Concept:** Controlled `<input>` and `<textarea>`, derived word count, form `onSubmit`.
- **Data flow:** Receives `subject`, `body`, change handlers, and `onSend` from `EmailPage`.
- **Example:** Displays `68 / 120 words` live as the user edits.

### 25. `client/src/components/StatusBadge.jsx`
- **What it is:** Visual pill showing outreach status with both color and a text symbol.
- **Why it exists:** Makes table scanning quick while remaining accessible without relying on color alone.
- **Library / Concept:** Lookup map (`STATUS_STYLES`) for uniform variant styling.
- **Data flow:** Receives `status` string → renders icon + label with matching CSS class.
- **Example:** `"Replied"` renders `✓ Replied` in green.

### 26. `client/src/pages/ProfilePage.jsx` (Step 1)
- **What it is:** Student background & CV upload screen (`/`).
- **Why it exists:** Collects profile details, uploads PDFs to `/api/profile/upload-cv`, lets the user refine chips, saves to MongoDB, and redirects to `/matches`.
- **Library / Concept:** React `useState`, `useEffect`, `useNavigate`, multipart file input.
- **Data flow:** PDF upload → merges extracted chips into state → Submit → `saveProfile()` → `saveSessionUser()` → `navigate('/matches')`.
- **Example:** Clicking "Start Fresh" clears `localStorage` and resets all inputs.

### 27. `client/src/pages/MatchesPage.jsx` (Step 2)
- **What it is:** Ranked founder discovery screen (`/matches`).
- **Why it exists:** Fetches top 20 matches from `/api/matches/:userId` and supports client-side sector filtering.
- **Library / Concept:** `useEffect` fetch with cleanup flag (`active`), loading/empty states, responsive CSS grid.
- **Data flow:** `userId` → `fetchMatches(userId)` → `matches` state → filtered by `sectorFilter` → rendered as `FounderCard`s.
- **Example:** Clicking `"fintech"` pill sets `aria-pressed="true"` and filters cards instantly.

### 28. `client/src/pages/FounderPage.jsx` (Step 3)
- **What it is:** Single founder deep-dive screen (`/founder/:id`).
- **Why it exists:** Shows full startup context, match reasoning, and MX-checked email pattern guesses before drafting.
- **Library / Concept:** React Router `useParams()` + parallel API payload rendering.
- **Data flow:** URL `:id` + `userId` → `fetchFounder(id, userId)` → renders profile, reasons, and `"unverified pattern guess"` list.
- **Example:** Displays `"Domain accepts mail (MX found: aspmx.l.google.com)"`.

### 29. `client/src/pages/EmailPage.jsx` (Step 4)
- **What it is:** Draft generation, editing, and safe test-sending screen (`/email/:id`).
- **Why it exists:** Calls `/api/emails/draft` on load, lets the user pick a pattern guess for logging, edit the copy in `EmailEditor`, and send strictly to themselves via `/api/emails/send`.
- **Library / Concept:** `Promise.all` for loading founder + draft together, conditional success alert with Ethereal preview URL.
- **Data flow:** `:id` + `userId` → `generateEmailDraft` → user edits → `sendTestEmail` → displays Ethereal preview link + link to `/tracker`.
- **Example:** Shows `Template picked: shared_skill`.

### 30. `client/src/pages/TrackerPage.jsx` (Step 5)
- **What it is:** Responsive outreach tracking table (`/tracker`).
- **Why it exists:** Shows every drafted/sent email with date, guessed target email, `StatusBadge`, and a dropdown to update status in MongoDB.
- **Library / Concept:** Accessible semantic `<table>` (`<caption>`, `<th scope="col">`, `<th scope="row">`) + CSS `@container` stacked mobile cards.
- **Data flow:** `fetchOutreach(userId)` → renders rows → `<select>` `onChange` → `updateOutreachStatus(id, nextStatus)` → updates row in state.
- **Example:** Changing dropdown from `Sent` to `Replied` persists to MongoDB via `PATCH /api/outreach/:id`.

### 31. `client/src/index.css`
- **What it is:** Plain CSS design system and responsive layout rules.
- **Why it exists:** Styles the 5-step UI with soft colors, `:focus-visible` accessibility outlines, `:user-invalid` post-interaction form feedback, CSS Grid cards, and `@container` responsive table stacking.
- **Library / Concept:** CSS custom properties, `@container` queries, `:user-invalid` / `:user-valid`, logical properties.
- **Data flow:** Imported once in `main.jsx` and applied globally via semantic class names.
- **Example:** `@container (width < 680px)` turns table rows into mobile cards.

---

## Part 3: 15 Likely Interview Questions & Short Answers

1. **Why did you use a plain MERN stack without Redux or TypeScript?**
   ReachOut has one shared piece of global state (`userId` + `user` in `UserContext`) and five focused pages. `useState` + React Context keeps the bundle small, avoids boilerplate, and makes every data flow easy to trace.

2. **How does CV parsing work without calling a paid AI API?**
   Multer holds the uploaded PDF in memory (`memoryStorage`), `pdf-parse` extracts the raw text, and `extractSkills.js` runs case-insensitive boundary-checked regex matching against curated `SKILL_KEYWORDS` and `INTEREST_KEYWORDS` arrays.

3. **Why did you use `multer.memoryStorage()` instead of saving uploaded PDFs to disk?**
   We only need the text inside the PDF once to extract chips—storing files on disk would add cleanup logic, disk bloat, and privacy risk for zero benefit.

4. **Explain your founder matching algorithm and how you prevented biased or random scores.**
   `matcher.js` computes a deterministic 0–100 score across four weighted buckets: skills/tech tags (40), interests/sector (25), target role fit (20), and college/city (15). Every point is backed by a concrete overlap string returned in `reasons`, sorted descending, and sliced to the top 20.

5. **How do you ensure the generated cold email never hallucinates or invents facts?**
   `emailTemplates.js` uses 4 deterministic templates (`shared_college`, `shared_skill`, `shared_interest`, `generic`) and pulls values strictly from verified `overlaps` and non-empty `User` / `Founder` fields—omitting optional clauses like `pastExperience` if empty.

6. **How does `emailFinder.js` work, and why do you label results "unverified pattern guess"?**
   It generates `first@domain`, `first.last@domain`, and `f.last@domain` from the founder's name and domain, then checks `dns.promises.resolveMx(domain)` to confirm the domain accepts mail. MX records only validate the *domain*, not individual mailboxes, so labeling them "unverified pattern guess" keeps the UI honest.

7. **Why didn't you probe SMTP (`RCPT TO`) to verify exact founder mailboxes?**
   Most modern mail servers (like Google Workspace) either block `RCPT TO` probing or accept all addresses (catch-all) to prevent directory harvesting, making it unreliable and spam-adjacent.

8. **How do you guarantee ReachOut never emails a real founder?**
   Both the UI and backend enforce it: the seed JSON has no emails, and `resolveSafeRecipient()` in `routes/emails.js` routes `transporter.sendMail({ to })` strictly to the student's own `user.email` / `MY_TEST_EMAIL` / Ethereal test account, explicitly throwing an error if the destination ends with the founder's domain.

9. **What is Ethereal Email and why use it as the default SMTP mode?**
   Ethereal is a free fake SMTP service built into Nodemailer (`nodemailer.createTestAccount()`). It captures outgoing emails and returns a web preview URL without needing Gmail credentials or sending real mail.

10. **Why is `Outreach` a separate Mongoose model instead of embedding an array inside `User`?**
    A separate `Outreach` collection referencing `userId` and `founderId` scales cleanly, allows direct status updates via `PATCH /api/outreach/:id`, supports `.populate('founderId')`, and avoids growing a single `User` document unboundedly.

11. **How does the frontend stay logged in across page refreshes without JWT auth?**
    When `POST /api/profile` creates or updates a `User`, `UserContext` stores the returned MongoDB `_id` in `localStorage` (`reachout_user_id`) and re-fetches `/api/profile/:userId` on mount.

12. **How did you make the Vite React app talk to Express without CORS headaches?**
    `client/vite.config.js` proxies `/api` to `http://localhost:5000` during development, and `server/index.js` also enables `cors({ origin: CLIENT_ORIGIN })` for production or direct requests.

13. **Why did you use `.lean()` on Mongoose queries in `matches.js` and `founders.js`?**
    `.lean()` returns plain JavaScript objects instead of full Mongoose Document instances with getters/methods, reducing memory overhead and making read-only scoring faster.

14. **How did you make Step 5's outreach table mobile-friendly without losing accessibility?**
    The table uses semantic `<caption>`, `<th scope="col">`, and `<th scope="row">` inside a focusable `container-type: inline-size` wrapper. Below `680px`, a `@container` query transforms rows into stacked cards while injecting column names via `::before` and CSS variables.

15. **What would you improve next if taking ReachOut beyond an MVP?**
    Add user authentication (bcrypt/JWT or OAuth), allow users to import their own verified CSV of startups, add unit tests for `matcher.js` and `emailTemplates.js`, and add a follow-up reminder date field to `Outreach`.
