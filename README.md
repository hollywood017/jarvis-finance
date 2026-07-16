# J.A.R.V.I.S Finance

A personal financial co-pilot built with Next.js, SQLite, Plaid, and Claude AI. Connect your real bank accounts and credit cards, then let Jarvis analyze your spending, surface subscriptions you've forgotten about, build a budget from your actual history, and track your savings goals — all inside a dark HUD-style interface.


![J.A.R.V.I.S Finance — HUD interface](assets/hero.png)

> **Runs locally.** J.A.R.V.I.S links real bank accounts through Plaid and works with live financial data, so it isn't publicly deployed — the screenshot above is the running app. Built with Next.js, Plaid, and the Claude API (`claude-sonnet-4-6`).

---

## What It Does

### Real Account Linking (Plaid)
Connect your checking, savings, credit cards, and auto loans through Plaid. Jarvis syncs up to 90 days of transaction history and keeps balances current. Multiple institutions supported — including Capital One, Chase, and more.

### Correct Net Worth
Assets (checking, savings, investments) minus liabilities (credit card debt, auto loans) = your real net worth. Credit card balances are counted as debt, not assets.

### Subscription Detection
After every sync, Jarvis scans your full transaction history for recurring charges — weekly, monthly, bi-monthly, quarterly, and annual. It surfaces them sorted by cost, shows how long since each was last charged, and auto-flags dormant ones costing more than $200/year.

- **SCAN CAPITAL ONE** — targets only your Capital One credit card transactions
- **DEEP SCAN ALL** — rescans your entire transaction history across all linked accounts

### 50/30/20 Budget Rule
The budget page shows your income split into the 50/30/20 framework:

| Category | Target | What Goes Here |
|---|---|---|
| **Needs** | 50% | Rent, utilities, groceries, insurance, transportation |
| **Wants** | 30% | Dining, entertainment, shopping, subscriptions |
| **Savings** | 20% | Emergency fund, goals, debt payoff |

Every budget line is auto-classified into Needs / Wants / Savings based on its category name. You can see at a glance whether you're over or under each target.

### Housing & Rent Input
Dedicated housing quick-add on the budget page. Pick from Rent, Mortgage, HOA, Renters Insurance, Home Insurance, or Property Tax — each is automatically classified as a Need and counted toward your 50% target.

### Auto-Generated Budget
Hit "Generate from Spending" and Jarvis builds a category-by-category budget from your last 6 months of real transactions, using the median monthly amount per category. It caps the total at 80% of your income so 20% always goes to savings. One click to commit.

### Savings Goals
Short and long-term goals with progress bars and time-to-reach estimates. After your first budget is committed, Jarvis automatically creates a 3-Month Safety Buffer goal based on your monthly surplus.

### Jarvis Chat (Claude AI)
Ask Jarvis anything about your finances — "where am I overspending?", "which subscriptions should I cancel?", "am I on track this month?" The AI has full context: your net worth, account breakdown, 50/30/20 status, goals, recent transactions, and month-over-month history.

### Weekly Auto-Sync
A scheduled task runs every Friday at 9am to pull fresh balances, sync new transactions, detect new subscriptions, and flag dormant ones automatically.

---

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** SQLite via `better-sqlite3` — no cloud database needed
- **Bank data:** Plaid API (transactions, balances, account types)
- **AI:** Anthropic Claude (`claude-sonnet-4-6`) for the chat co-pilot
- **Styling:** Tailwind CSS with a custom dark HUD design system

---

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/hollywood017/jarvis-finance.git
cd jarvis-finance
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the project root:

```env
# Plaid — get these from https://dashboard.plaid.com
PLAID_ENV=sandbox
PLAID_CLIENT_ID=your_client_id
PLAID_SECRET=your_sandbox_secret

# Anthropic — get this from https://console.anthropic.com
ANTHROPIC_API_KEY=your_api_key
```

**Plaid sandbox** lets you test with fake bank credentials (`user_good` / `pass_good`) without connecting a real account. Switch `PLAID_ENV=production` when ready for real data.

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

On first launch you'll go through onboarding — connect a bank account via Plaid, enter your monthly income, and you're in.

### 4. Sync your data

After linking accounts, hit the **SYNC** button in the nav to pull transactions and update balances. Subscription detection runs automatically after every sync.

---

## Project Structure

```
app/                        # Next.js pages and API routes
  api/
    plaid/                  # link, exchange token, sync
    budgets/
      propose/              # auto-budget generation from spending history
      breakdown/            # 50/30/20 split data
    subscriptions/
      scan/                 # deep scan with optional institution filter
    jarvis/                 # AI chat + morning briefing
components/
  budget/                   # BudgetList with 50/30/20 panel + housing form
  subscriptions/            # SubscriptionList with Capital One scan button
  jarvis/                   # Chat interface + morning briefing
lib/
  plaid.ts                  # Plaid API client
  db.ts                     # SQLite schema + connection + migrations
  budget.ts                 # Budget logic, NWS classification, 50/30/20 breakdown
  budget-proposal.ts        # 6-month median budget generator
  subscriptions.ts          # Recurring charge detection (all intervals)
  jarvis.ts                 # AI context builder
scripts/
  weekly-sync.ts            # Standalone weekly maintenance script
tests/                      # Vitest unit tests
```

---

## Running Tests

```bash
npm run test
```

---

## Notes

- The SQLite database (`jarvis.db`) is local to your machine and never committed to git. Your financial data never leaves your computer.
- Plaid `sandbox` mode uses fake data — no real bank credentials required to explore the app.
- The weekly sync script can also be run manually anytime: `npx tsx scripts/weekly-sync.ts`
- Capital One and other institutions are supported as long as they are linked through Plaid.
