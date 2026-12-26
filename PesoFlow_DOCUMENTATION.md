# PesoFlow — Application Documentation

**PesoFlow** is a full-stack **Salary, Budgeting, and Bills Management** web application built with **React + TypeScript + Vite**, **Tailwind CSS v4 + shadcn/ui**, and **Firebase (Authentication + Cloud Firestore)**, deployed on **Vercel**.

---

## 1. Project Overview & Goals

PesoFlow is designed for individuals managing Philippine Peso (`₱`) personal finances across **Semi-Monthly (15th/30th)** or **Monthly** pay cycles. It enables users to:
- Log **Actual** paychecks (Gross with deductions or Net salary) and create **Forecast Paychecks** to plan future income ahead of time.
- Manage **Cutoff Budgets** with custom expenses, extra cash income (part-time/freelance), custom categories, recurring expenses with start/end dates, and per-period payment statuses (`Pending`, `Paid`, `Partial`, `Skipped`, and automatic `Overdue`).
- Track **Bills & Due Dates** on a full monthly calendar with recurring monthly schedules (with start/end date ranges) that automatically sync into the corresponding cutoff budgets.
- Monitor overall financial health on an **Overview** dashboard with clickable breakdown modals.

---

## 2. System Architecture

PesoFlow uses a **Firebase-only serverless architecture** where the React frontend communicates directly with **Firebase Authentication** and **Cloud Firestore**, protected by strict per-user Firestore Security Rules.

```mermaid
flowchart TB
    User["User (Desktop & Mobile Browser)"] --> Vercel["Vercel Static Hosting\n(Vite + React + TypeScript)"]
    Vercel --> Auth["Firebase Authentication\n(Gmail Email/Password + Google Sign-In)"]
    Vercel --> DB["Cloud Firestore\n(users/{uid}/...)"]
    Rules["firebase/firestore.rules\n(uid == request.auth.uid &&\nemail_verified == true)"] -. "Enforces Access Control" .-> DB
```

### Repository Structure

```text
PesoFlow/
├── .agents/
│   └── skills/
│       └── universal-dev-orchestrator/   # Project AI engineering skill
├── firebase/
│   ├── firebase.json                     # Firestore & local emulator ports (Auth 9099, Firestore 8080, UI 4001)
│   ├── firestore.rules                   # Per-user ownership & email_verified enforcement
│   └── firestore.indexes.json            # Composite index definitions
├── frontend/
│   ├── public/
│   │   └── pesoflow-logo.jpg             # PesoFlow piggy-bank logo & favicon
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   ├── LoginPage.tsx         # Facebook-style split login + Gmail-only Sign Up modal
│   │   │   │   └── VerifyEmailPage.tsx   # Email verification gate for unverified accounts
│   │   │   ├── bills/
│   │   │   │   └── BillsSection.tsx      # Monthly calendar, recurring bills & status tracking
│   │   │   ├── budgets/
│   │   │   │   └── CutoffBudgetsSection.tsx # Cutoff cards, expenses, extra income, statuses & categories
│   │   │   ├── dashboard/
│   │   │   │   └── OverviewSection.tsx   # KPI cards with clickable breakdown modals
│   │   │   ├── layout/
│   │   │   │   └── AppShell.tsx          # Auto-hide hover sidebar, mobile drawer & bottom nav
│   │   │   ├── salary/
│   │   │   │   └── SalarySection.tsx     # Gross/Net calculator, Actual/Forecast & Mark Received
│   │   │   └── ui/                       # shadcn/ui primitives (Button, Card, Dialog, Select, Table, etc.)
│   │   ├── context/
│   │   │   └── AuthContext.tsx           # Firebase Auth state, Gmail validation & verification helpers
│   │   ├── hooks/
│   │   │   ├── useBills.ts               # Firestore real-time sync for users/{uid}/bills
│   │   │   ├── useBudgets.ts             # Firestore real-time sync for users/{uid}/budgeting/semiMonthly
│   │   │   └── usePaychecks.ts           # Firestore real-time sync for users/{uid}/paychecks
│   │   ├── lib/
│   │   │   ├── bills.ts                  # Shared bill date-range & cutoff matching helpers
│   │   │   ├── currency.ts               # Integer minor-unit (centavos) PHP formatting & parsing
│   │   │   ├── expenses.ts               # Shared recurring expense date-range matching helper
│   │   │   ├── firebase.ts               # Firebase App, Auth, Firestore & optional emulator init
│   │   │   └── utils.ts                  # shadcn/ui cn() utility
│   │   ├── types/
│   │   │   ├── bills.ts                  # BillItem interface
│   │   │   ├── budgeting.ts              # ExpenseCategoryItem, CustomExpenseItem, CustomIncomeItem
│   │   │   ├── finance.ts                # Paycheck, SalaryDeductions
│   │   │   ├── status.ts                 # PaymentStatus, DisplayPaymentStatus & badge helpers
│   │   │   └── user.ts                   # AuthUser, UserSettings
│   │   ├── App.tsx                       # Root routing between Login, VerifyEmail & AppShell tabs
│   │   ├── index.css                     # Render.com-inspired Tailwind v4 theme variables
│   │   └── main.tsx                      # Entry point wrapped in AuthProvider
│   ├── .env.example                      # Firebase web config template
│   ├── components.json                   # shadcn/ui configuration
│   ├── package.json
│   └── vite.config.ts                    # Vite + React + @tailwindcss/vite + @/* alias
├── AGENTS.md                             # Project agent instructions & conventions
├── README.md
└── PesoFlow_DOCUMENTATION.md             # This documentation
```

---

## 3. Tech Stack & UI Design System

### Core Technologies
- **Frontend**: React 19, TypeScript, Vite 8
- **Styling & Components**: Tailwind CSS v4 (`@tailwindcss/vite`), [shadcn/ui](https://ui.shadcn.com/) (Base UI primitives), `lucide-react` icons
- **Backend / Database**: Firebase Authentication + Cloud Firestore (`firebase` JS SDK)
- **Linting & Build**: `oxlint`, `tsc -b && vite build`
- **Hosting**: Vercel (auto-deployed from GitHub with Root Directory `frontend`)

### Design System (Render.com-Inspired)
- **Color Palette** (`frontend/src/index.css`):
  - **Canvas & Surfaces**: Crisp white cards (`#ffffff`) over a cool light-gray canvas (`--background`) with sharp `1px` neutral borders (`--border`).
  - **Primary & Accent**: High-contrast obsidian black (`--primary`) paired with electric violet (`--ring`, `--secondary-foreground`, `--sidebar-primary`) for active navigation, focus rings, and Forecast indicators.
  - **Semantic Status Colors**: Emerald (`Paid` / `Income` / `Good`), Amber (`Pending`), Violet (`Partial` / `Forecast`), Rose (`Overdue` / `Expenses` / `Over`), Muted Gray (`Skipped`).
  - **Geometry & Typography**: Sharp modern border radius (`--radius: 0.375rem`), standard desktop container (`max-w-[1440px]`), and `tabular-nums` on monetary figures for clean vertical alignment.

### Responsive Navigation & Mobile Design
- **Desktop (`>= 768px`)**:
  - **Auto-Hide Hover Sidebar**: Starts collapsed as a `64px` icon rail on the left, smoothly expands to `256px` on hover/focus without reflowing page content, and collapses automatically on mouse leave.
  - **Top Header**: Page title, contextual subtitle, and a clickable user profile box (displaying Google profile photo or initials, display name, email, and a `Logout` dropdown).
- **Mobile (`< 768px`)**:
  - Fixed 4-tab **Bottom Navigation Bar** (`Overview`, `Salary`, `Budgets`, `Bills`) + slide-over **Hamburger Drawer**.
  - **Mobile-Native Stacked Cards** (`md:hidden`) replace dense 5-column tables in **Budgets** and **Paycheck History**, eliminating horizontal overflow and clipped numbers.
  - **Compact Mobile Calendar**: Displays color-coded status dots (`sm:hidden`) inside day cells on small phone screens while showing wrapped full bill-name pills on tablet/desktop (`hidden sm:block`).

---

## 4. Monetary Precision & Data Model

### Integer Minor Units (`centavos`)
To prevent floating-point drift (e.g., `0.1 + 0.2 !== 0.3`), all monetary amounts are stored and computed in **integer centavos** (`1 PHP = 100 centavos`) via `frontend/src/lib/currency.ts`:
- `parsePesoInput(raw)` converts user input strings into integer centavos.
- `formatPhp(centavos)` formats centavos using `Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })`.

### Firestore Database Schema

All financial data is isolated per user under `users/{uid}`:

| Firestore Path | Description | Key Fields |
|---|---|---|
| `users/{uid}` | User profile & settings | `userId`, `hasCompletedOnboarding`, `salarySchedule`, `budgetMode` |
| `users/{uid}/paychecks/{paycheckId}` | Actual & Forecast paychecks | `id`, `payDate`, `periodLabel`, `grossCentavos`, `deductions` (`taxCentavos`, `sssCentavos`, `philHealthCentavos`, `pagIbigCentavos`), `netCentavos`, `isForecast` |
| `users/{uid}/budgeting/semiMonthly` | Categories, custom expenses & extra income | `categories[]` (`id`, `name`), `expenses[]` (`id`, `name`, `categoryId`, `amountCentavos`, `paycheckId`, `isRecurring`, `startDate`, `endDate`, `status`, `statusByPeriod`), `incomes[]` (`id`, `name`, `amountCentavos`, `paycheckId`) |
| `users/{uid}/bills/{billId}` | Scheduled & recurring calendar bills | `id`, `name`, `amountCentavos`, `dueDate`, `isRecurring`, `endDate`, `status`, `statusByPeriod` |

---

## 5. Authentication & Security

### Login & Gmail-Only Registration
- **Facebook-Style Split Layout** (`LoginPage.tsx`): Brand showcase on the left, **Log In** card on the right (**Email/Password** + **Continue with Google**), and a separate **Sign Up** modal.
- **Gmail-Only Enforcement** (`AuthContext.tsx`): Email/Password registration validates `/^[^\s@]+@gmail\.com$/i` before calling `createUserWithEmailAndPassword`.
- **2-Step Email Verification** (`VerifyEmailPage.tsx`):
  - On Email/Password sign-up, Firebase immediately sends a verification email (`sendEmailVerification`).
  - Unverified users are gated on **Verify Your Gmail** (with **"I've Verified My Email"**, **"Resend Verification Email"**, and **"Sign Out"**) and cannot query Firestore until verified.
  - Google Sign-In users are automatically verified by Google.

### Firestore Security Rules (`firebase/firestore.rules`)
```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId
        && request.auth.token.email_verified == true;

      match /{subcollection=**} {
        allow read, write: if request.auth != null
          && request.auth.uid == userId
          && request.auth.token.email_verified == true;
      }
    }
  }
}
```

---

## 6. Feature Modules & Implementation Details

### A. Overview (`OverviewSection.tsx`)
- **3 Clickable KPI Cards**:
  1. **Total Net Income**: Sums **Actual** paychecks (`!isForecast`) + Extra Income. Shows `+₱X forecasted` if Forecast paychecks exist. Clicking opens a breakdown separating Actual income from Forecasted (Not Yet Received) income.
  2. **Expenses This Month**: Sums every custom expense (including recurring expenses within their date range) and bill (including recurring bills within their date range) across all cutoffs in the current `YYYY-MM` month. Clicking lists every contributing item with its category and cutoff period.
  3. **Latest Paycheck**: Shows the most recent **Actual** paycheck's net pay. Clicking displays Gross Pay, Withholding Tax, SSS, PhilHealth, Pag-IBIG, and Net Pay.
- **Expenses by Category**: Visual progress bars comparing each category's monthly allocation against Total Net Income.
- **Recent Paychecks**: Lists the latest 4 paychecks with `Net Pay` or `Forecast` badges.

### B. Salary & Paychecks (`SalarySection.tsx`)
- **Record Type**: Toggle between **Actual Paycheck** and **Forecast**.
- **Paycheck Type**: Toggle between **Gross Salary** (with Withholding Tax, SSS, PhilHealth, Pag-IBIG) and **Net Salary** (zero deductions).
- **Pay Schedule & Auto-Period**: Toggle **Semi-Monthly** or **Monthly**; selecting **Pay Date** automatically formats **Period** (e.g., `Dec 1 – Dec 15, 2026` or `Dec 1 – Dec 31, 2026`) with an `(i)` info tooltip, while keeping **Period** editable.
- **Mark Received Flow**: Any **Forecast** paycheck in Paycheck History has a **Received** button that opens a confirmation dialog pre-filled with the forecasted Net Pay, allowing optional adjustment before promoting it to **Actual** (preserving the same `id` so all linked cutoff expenses remain intact).

### C. Budgets (`CutoffBudgetsSection.tsx`)
- **Per-Cutoff Cards** (ordered by `payDate` descending):
  - Each saved paycheck (Actual or Forecast) generates a cutoff card showing **Extra Income**, auto-synced **Bills**, and **Custom Expenses**, alongside a right-hand summary (`Total Income`, `Total Expenses`, `Paid / Unpaid`, `Difference` with `Good`/`Over` badge, and **By Category** percentages).
  - **Forecast Cutoff Cards** are visually distinguished with dashed violet borders, violet headers, a `Forecast` badge, and a **Mark Received** button.
  - **Independent of Deleted Paychecks**: If a paycheck is deleted, any cutoff that still holds expenses or extra income remains visible with `₱0.00` base paycheck income.
- **Recurring Expenses with Date Range** (`lib/expenses.ts`):
  - Custom expenses can be marked **Recurring Expense (Every Cutoff)** with optional **Start Date** and **End Date** so they appear only in cutoffs within `[startDate, endDate]`.
- **Category Settings**:
  - Every user starts with 3 preset categories (**Savings**, **Needs**, **Wants**) and can add, rename, or delete custom categories per account.
- **Payment Statuses** (`types/status.ts`):
  - Supports `Pending`, `Paid`, `Partial`, `Skipped`, and auto-derived `Overdue` (for past-due pending bills).
  - Recurring items store `statusByPeriod` keyed by `paycheckId` (expenses) or `YYYY-MM` (bills), ensuring status updates never bleed across months/cutoffs.

### D. Bills Management (`BillsSection.tsx`)
- **Monthly Calendar**: Click any day to add a bill pre-filled with that date; click an existing bill pill to edit it.
- **Recurring Monthly Bills with Date Range** (`lib/bills.ts`):
  - Checking **Recurring Monthly Bill** switches the form to **Start Date** + **End Date (Optional)**, repeating on that day-of-month only within `[dueDate, endDate]`.
- **Automatic Sync to Budgets**: All scheduled and recurring bills automatically appear inside their matching cutoff card in **Budgets** under the `Bills` badge and count toward **Overview → Expenses This Month**.
- **Bills Category Expenses**: Any custom expense tagged under a `"Bills"` category in Budgets also appears on the calendar and can be converted to a scheduled/recurring bill via **Schedule** (automatically removing the original custom expense to prevent duplicate counting).

---

## 7. Local Development & Setup

### Prerequisites
- Node.js 20+ (`npm`)
- A Firebase project with **Authentication** (Email/Password + Google) and **Cloud Firestore** enabled

### Steps
1. Copy `frontend/.env.example` to `frontend/.env.local` and fill in your Firebase Web App credentials:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_USE_FIREBASE_EMULATOR=false
   ```
2. Install dependencies and start the dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Build & lint verification:
   ```powershell
   npm run lint
   npm run build
   ```

---

## 8. Deployment (Vercel)

1. Push the repository to GitHub (`.gitignore` automatically excludes `.env*.local` and service account keys).
2. Import the repository in [Vercel](https://vercel.com/):
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add all `VITE_FIREBASE_*` variables under **Vercel → Project Settings → Environment Variables** and deploy.
4. Add your permanent Vercel production domain (e.g., `peso-flow.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.
5. Publish `firebase/firestore.rules` in **Firebase Console → Firestore Database → Rules**.
