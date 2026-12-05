# ReachOut

ReachOut is a lightweight, plain-MERN web app built to help a student practice cold-emailing Indian startup founders—without paid APIs, web scraping, or accidentally emailing real people.

> **Safety Notice:** **No real emails are ever sent to founders.** All emails sent from Step 4 go strictly to your own email address (via Ethereal test SMTP by default, or your own Gmail via `.env`).

---

## Tech Stack

- **Database:** MongoDB + Mongoose
- **Backend:** Node.js, Express, Multer, `pdf-parse`, Nodemailer, built-in `dns.promises`
- **Frontend:** React 18 (Vite), React Router, Axios, plain CSS
- **Language:** Plain JavaScript only (no TypeScript, no Redux, no paid LLM APIs)

---

## Folder Structure

```text
reachout/
├── .gitignore
├── README.md
├── LEARNING.md
├── server/
│   ├── .env.example
│   ├── index.js
│   ├── package.json
│   ├── models/
│   │   ├── User.js
│   │   ├── Founder.js
│   │   └── Outreach.js
│   ├── routes/
│   │   ├── profile.js
│   │   ├── matches.js
│   │   ├── founders.js
│   │   ├── emails.js
│   │   └── outreach.js
│   ├── utils/
│   │   ├── parseCv.js
│   │   ├── extractSkills.js
│   │   ├── matcher.js
│   │   ├── emailTemplates.js
│   │   └── emailFinder.js
│   └── seed/
│       ├── startups.json
│       └── seed.js
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api.js
        ├── context/
        │   └── UserContext.jsx
        ├── components/
        │   ├── Stepper.jsx
        │   ├── SkillChips.jsx
        │   ├── FounderCard.jsx
        │   ├── EmailEditor.jsx
        │   └── StatusBadge.jsx
        └── pages/
            ├── ProfilePage.jsx
            ├── MatchesPage.jsx
            ├── FounderPage.jsx
            ├── EmailPage.jsx
            └── TrackerPage.jsx
```

---

## Prerequisites

- **Node.js** v18+ (tested on v22.18.0) and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a free MongoDB Atlas connection string

---

## Step-by-Step Setup

### 1. Install dependencies

Open two terminals (or run sequentially):

```bash
cd reachout/server
npm install

cd ../client
npm install
```

### 2. Configure environment variables

Copy `server/.env.example` to `server/.env` and edit if needed:

```bash
cd reachout/server
cp .env.example .env
```

Default `.env` values work out of the box with local MongoDB and Ethereal test email:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/reachout
MY_TEST_EMAIL=your_own_email@example.com
SMTP_MODE=ethereal
GMAIL_USER=
GMAIL_APP_PASSWORD=
```

> **Never commit `.env`.** Only `.env.example` should be committed to Git.

### 3. Seed the startup database

Loads 40 Indian startup entries from `server/seed/startups.json` into MongoDB:

```bash
cd reachout/server
npm run seed
```

### 4. Run the server and client

Terminal 1 (Express API on port 5000):

```bash
cd reachout/server
npm run dev
```

Terminal 2 (Vite React app on port 5173):

```bash
cd reachout/client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## How to Use the 5-Step Flow

1. **Step 1 — Add Background (`/`)**: Upload a PDF CV (parsed locally with `pdf-parse` + keyword matching) or fill in your name, email, college, city, target role, past experience, skills, and interests. Edit the extracted chips and click **Save & Find Matching Founders**.
2. **Step 2 — Find Founders (`/matches`)**: Browse the top 20 ranked founders with a 0–100 match score and a plain-English reason for the match. Filter by sector if desired.
3. **Step 3 — Profile View (`/founder/:id`)**: Inspect the founder's role, company description, sector, city, tech tags, background note, detailed match reasons, and domain-verified email pattern guesses.
4. **Step 4 — Review & Send (`/email/:id`)**: Edit the generated cold email (<120 words) and click **Send Test Email to Myself**. ReachOut delivers the message strictly to your own inbox (or Ethereal preview URL) and saves the `Outreach` record.
5. **Step 5 — Track Outreach (`/tracker`)**: View all drafted and sent outreach attempts with dates, status badges, Ethereal preview links, and a dropdown to update status (`Drafted`, `Sent`, `Replied`, `Follow-up`, `No response`).

---

## How Matching & Email Finding Work

### Matching (`server/utils/matcher.js`)

No LLM is used. Each founder is scored from **0 to 100** using transparent weighted overlap:

| Signal | Weight | How it is calculated |
| --- | --- | --- |
| Skills & tech tags | 40 | Overlap between student skills and founder `tags` / `description` |
| Interests & sector | 25 | Overlap between student interests and founder `sector` / `tags` |
| Role fit | 20 | Alignment between student `targetRole` and founder role / startup focus |
| College or city | 15 | Student `college` found in `backgroundNote` (15) or matching `city` (12) |

Results are sorted descending and the top 20 are returned alongside human-readable `reasons` built only from actual overlaps.

### Email Finding (`server/utils/emailFinder.js`)

The seed JSON intentionally contains **zero email addresses**. Instead, `emailFinder.js`:

1. Generates 3 common corporate email patterns from the founder's name and company domain:
   - `first@domain`
   - `first.last@domain`
   - `f.last@domain`
2. Runs Node's built-in `dns.promises.resolveMx(domain)` to check whether the company domain has active mail servers (MX records).
3. Labels every generated address **"unverified pattern guess"** in the API and UI.

> **Important honesty note:** Checking MX records only proves the *domain* can receive email—it does **not** verify whether a specific person's mailbox exists (for example, `harshil@razorpay.com` could bounce or belong to someone else). SMTP mailbox probing (`RCPT TO`) is intentionally avoided because modern mail servers block or falsify it.

---

## Limitations

- **Curated seed data:** The 40 Indian startups in `seed/startups.json` are hand-compiled from public knowledge (flagged with `_note` in the JSON) and must be verified manually before any real-world use.
- **Keyword-based CV extraction:** `extractSkills.js` uses a fixed keyword list rather than an NLP/LLM parser, so uncommon tools not in the list must be added manually via the editable chips.
- **Unverified email guesses:** Generated addresses are pattern guesses only and are never emailed by ReachOut.
- **No authentication:** Uses a single student `userId` persisted in `localStorage` for quick local/interview demos.
