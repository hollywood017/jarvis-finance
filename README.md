# J.A.R.V.I.S Finance

A personal financial co-pilot built with Next.js, SQLite, Plaid, and Claude AI. Connect your real bank accounts and credit cards, then let Jarvis analyze your spending, surface subscriptions you've forgotten about, build a budget from your actual history, and track your savings goals — all inside a dark HUD-style interface.

---

## What It Does

### Real Account Linking (Plaid)
Connect your checking, savings, credit cards, and auto loans through Plaid. Jarvis syncs up to 90 days of transaction history and keeps balances current. Multiple institutions supported.

### Correct Net Worth
Assets (checking, savings, investments) minus liabilities (credit card debt, auto loans) = your real net worth. No inflated numbers.

### Subscription Detection
After every sync, Jarvis scans your transaction history for recurring charges — monthly and weekly. It surfaces them in the Subscriptions tab sorted by cost, shows how long since each was last charged, and auto-flags dormant ones that are costing you more than $200/year.

### Auto-Generated Budget
Hit "Generate from Spending" on the Budget page and Jarvis builds a category-by-category budget from your last 90 days of real spend, using the median monthly amount per category. It caps the total at 80% of your income so 20% goes to savings. One click to commit.

### Savings Goals
Short and long-term goals with progress bars. After your first budget is committed, Jarvis automatically seeds a 3-Month Safety Buffer goal based on your monthly surplus.

### Jarvis Chat (Claude AI)
Ask Jarvis anything — "where am I overspending?", "what subscriptions should I cancel?", "am I on track this month?" The AI has full context: your net worth, account breakdown, budget vs. actual, goals, recent transactions, and month-over-month history.

### Weekly Sync
A scheduled task runs every Friday morning to pull fresh balances, sync new transactions, detect new subscriptions, and flag dormant ones.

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

On first launch you'll be taken through onboarding — connect a bank account via Plaid, optionally enter your monthly income, and you're in.

### 4. Sync your data

After linking accounts, hit the **SYNC** button in the nav bar to pull transactions and update balances. Subscription detection runs automatically after every sync.

---

## Project Structure

```
app/                  # Next.js pages and API routes
  api/
    plaid/            # link, exchange token, sync
    budgets/propose/  # auto-budget generation
    jarvis/           # AI chat + morning briefing
components/           # React UI components
lib/                  # Core logic
  plaid.ts            # Plaid API client
  db.ts               # SQLite schema + connection
  budget-proposal.ts  # 90-day median budget generator
  subscriptions.ts    # Recurring charge detection
  jarvis.ts           # AI context builder
scripts/
  weekly-sync.ts      # Standalone weekly maintenance script
tests/                # Vitest unit tests
```

---

## Running Tests

```bash
npm run test
```

---

## Notes

- The SQLite database (`jarvis.db`) is local to your machine and not committed to git. Your financial data never leaves your computer unless you configure a cloud deployment.
- Plaid `sandbox` mode uses fake data — no real bank credentials required to explore the app.
- The weekly sync script (`scripts/weekly-sync.ts`) can also be run manually: `npx tsx scripts/weekly-sync.ts`
