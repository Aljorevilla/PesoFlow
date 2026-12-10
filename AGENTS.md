# PesoFlow — Agent Instructions

## Overview
**PesoFlow** is a Salary, Budgeting, and Cashflow Management application consisting of:
- `frontend/`: React client application
- `backend/`: Backend API server
- `firebase/`: Firebase configuration, Firestore security rules, indexes, and local emulator setup

## AI Skills
Project-level skills live in `.agents/skills/`:
- **Universal Dev Orchestrator**: `.agents/skills/universal-dev-orchestrator/SKILL.md`
  Use this skill for planning, TDD, implementation, code review, verification, database/security work, and multi-agent orchestration.

## Repository Conventions
- **Secrets**: Never commit `.env` files, Firebase service account keys, or API secrets. Only commit `.env.example` templates.
- **Security**: Keep Firestore rules (`firebase/firestore.rules`) deny-by-default and enforce per-user ownership on all financial records.
- **Financial Data**: Treat monetary amounts, salary breakdowns, and cashflow calculations with precision (avoid floating-point drift; store/compute in minor units or decimal-safe types where appropriate).
- **Scope**: Keep `frontend/`, `backend/`, and `firebase/` concerns cleanly separated.
