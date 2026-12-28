# Ledgerly — Expense Tracker with Auth & Firebase

A clean, modern personal expense tracker built with **React**, **TypeScript**, **Vite**, **Vanilla CSS**, **Recharts**, **Firebase Authentication**, and **Cloud Firestore**.

## Features

- **Authentication**: Email & Password sign-up/sign-in, Google Sign-In, Password Reset, and protected per-user sessions.
- **Cloud Firestore Real-Time Sync**: Live `onSnapshot` listeners scoped strictly under `users/{uid}` with validated security rules (`firestore.rules`).
- **Dual-Mode (Instant Demo Mode)**: Runs immediately out of the box with sample data persisted in `localStorage` when Firebase credentials are not yet configured.
- **Overview Dashboard**: Total balance, monthly income, expenses, savings rate, 6-month cashflow bar chart, category donut chart, and recent transactions.
- **Transactions Ledger**: Add/Edit/Delete modal, search, multi-facet filtering (month/all-time, type, category, payment method), column sorting, and **CSV export**.
- **Monthly Budgets**: Set category spending targets with live progress bars and threshold statuses (`On track`, `Near limit`, `Exceeded`).
- **Analytics**: Daily spending pace area chart, category breakdown table, and top expense merchants.
- **Preferences & Themes**: Currency switcher (`USD`, `INR`, `EUR`, `GBP`, `JPY`), Light/Dark mode toggle, JSON backup export, and Firebase status panel.

## Quick Start

```bash
npm install
npm run dev
```

## Connecting Your Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable **Authentication** → Sign-in method → **Email/Password** and **Google**.
3. Create a **Cloud Firestore** database.
4. Register a **Web App** in Project Settings and copy your config values.
5. Copy `.env.example` to `.env` and fill in your values:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef
```

6. Deploy the Firestore security rules and indexes:

```bash
firebase deploy --only firestore
```

7. Restart `npm run dev`. The sidebar badge will switch automatically from **Local Demo Mode** to **Firestore Synced**.

## Data Model (Cloud Firestore)

```text
users/{uid}
  ├── displayName, email, settings: { currency, theme }
  ├── transactions/{transactionId}
  │     └── title, amount, type, category, date, paymentMethod, notes, createdAt, updatedAt
  └── budgets/{budgetId}
        └── category, limit, month, updatedAt
```

## Build & Deploy

```bash
npm run build
firebase deploy --only hosting
```
