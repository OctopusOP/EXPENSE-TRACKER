# Expense Tracker

A clean, modern personal expense tracker built with **React**, **TypeScript**, **Next.js**, **Vanilla CSS**, **Recharts**, **Firebase Authentication**, and **Cloud Firestore**.

## Features

- **Authentication**: Email & Password sign-up/sign-in, Google Sign-In, Password Reset, and protected per-user sessions.
- **Cloud Firestore Real-Time Sync**: Live `onSnapshot` listeners scoped strictly under `users/{uid}` with validated security rules (`firestore.rules`).
- **Overview Dashboard**: Total balance, monthly income, expenses, savings rate, 6-month cashflow bar chart, category donut chart, and recent transactions.
- **Transactions Ledger**: Add/Edit/Delete modal, search, multi-facet filtering (month/all-time, type, category, payment method), column sorting, and **CSV export**.
- **Monthly Budgets**: Set category spending targets with live progress bars and threshold statuses (`On track`, `Near limit`, `Exceeded`).
- **Analytics**: Daily spending pace area chart, category breakdown table, and top expense merchants.
- **Preferences & Themes**: Currency switcher (`USD`, `INR`, `EUR`, `GBP`, `JPY`), Light/Dark mode toggle and JSON backup export.

## Quick Start

```bash
npm ci
npm run dev
```

## Connecting Your Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable **Authentication** → Sign-in method → **Email/Password** and **Google**.
3. Create a **Cloud Firestore** database.
4. Register a **Web App** in Project Settings and copy your config values.
5. Copy `.env.example` to `.env.local` and fill in your values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef
```

6. Deploy the Firestore security rules and indexes:

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore --project YOUR_PROJECT_ID
```

7. Restart `npm run dev` and sign in. Authentication requires valid Firebase settings.

## Data Model (Cloud Firestore)

```text
users/{uid}
  ├── displayName, email, settings: { currency, theme }
  ├── transactions/{transactionId}
  │     └── title, amount, type, category, date, paymentMethod, notes, createdAt, updatedAt
  └── budgets/{budgetId}
        └── category, limit, month, updatedAt
```

## Deploy to Vercel

Use Node.js 24 and npm. Test locally with `npm run build` followed by `npm start`.

1. Push the Next.js changes to GitHub and import the repository at https://vercel.com/new.
2. Select Next.js, use the repository root, and leave build and output settings at their defaults.
3. Add the six public Firebase web settings above to Vercel before deploying. Sign-in is unavailable without configuration. Never put service account credentials in public variables.
4. Deploy and add your production hostname under Firebase Authentication → Settings → Authorized domains. Add any custom sign-in domain there too.
5. Verify sign-in and save a transaction. Refresh to confirm it persists. Redeploy after changing environment variables.

Vercel builds the frontend. Deploy Firestore rules and indexes separately using the command above.

## Cash, UPI and lending

Publish the updated `firestore.rules` before deploying this version. Older rules reject transfers, loans and repayments.

- Set current balances on Overview or Budgets. The app adjusts the opening amounts for existing entries. Balances are manual and include all recorded dates.
- A transfer uses the outgoing payment method. The other account receives the same amount.
- For money lent, use Loan → I lent. Use Loan → Repaid to me with the same name for full or partial repayment. Names are matched without regard to case.
- Cash and UPI monthly limits count expenses only. Category totals exclude these limits so an expense is never counted twice in the summary.
- Card, bank transfer and wallet entries affect the overall balance and appear under other methods. They are separate from the UPI account.
