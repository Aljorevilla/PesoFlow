# PesoFlow

**PesoFlow** is a Salary, Budgeting, and Cashflow Management application built with **React**, a **Backend API**, and **Firebase**.

## Core Domain
- **Salary Management**: Track paychecks, deductions, pay schedules, and net take-home pay.
- **Budgeting**: Allocate income across categories/envelopes (needs, wants, savings, debt) and monitor spending against limits.
- **Cashflow Tracking**: Monitor inflows, outflows, recurring bills, and projected balances over time.

## Project Structure

```text
PesoFlow/
├── .agents/
│   └── skills/
│       └── universal-dev-orchestrator/   # Project AI engineering skill
├── frontend/                             # React web application
├── backend/                              # Backend API service
├── firebase/                             # Firebase config, Firestore rules, indexes & emulators
├── .env.example                          # Environment variable template
├── .gitignore                            # Git ignore rules
├── AGENTS.md                             # AI agent instructions & workspace conventions
└── README.md
```

## Getting Started

1. Copy `.env.example` to `.env` (or component-specific `.env` files) and fill in your Firebase and backend configuration.
2. Scaffold or install dependencies inside `frontend/` and `backend/`.
3. Install the Firebase CLI (`npm install -g firebase-tools`) if you plan to run local emulators or deploy from `firebase/`.
