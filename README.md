# Roadmate — Full-Stack Roadside Assistance Platform (Django REST API Backend)

> **Python / Django / Django REST Framework / PostgreSQL / SimpleJWT**

Backend REST API for **Roadmate**, an on-demand roadside assistance platform connecting stranded commuters with verified roadside specialists across cities, highways, and remote roads.

---

## 🏗️ Architecture

```text
React 18 Frontend (http://localhost:5173)
       ↓ (REST APIs over CORS)
Django REST Framework (http://localhost:8000/api)
       ↓
PostgreSQL / SQLite Database
```

### Apps Architecture
- `apps.accounts`: Custom `User` model (`COMMUTER`, `PROVIDER`, `ADMIN`), JWT Authentication (`/api/auth/login/`, `/api/auth/register/`, `/api/auth/refresh/`, `/api/auth/me/`).
- `apps.vehicles`: Vehicle management CRUD (`/api/vehicles/`).
- `apps.services`: Breakdown service categories & base callout pricing (`/api/services/`).
- `apps.assistance`: Assistance request lifecycle (`/api/assistance/`, `/cancel/`, `/complete/`).
- `apps.providers`: ITI/Field-Tested specialist fleet, ratings & live availability switcher (`/api/providers/`, `/availability/`).
- `apps.reviews`: 5-star rating and feedback tags (`/api/reviews/`).
- `apps.notifications`: Notification inbox & mark as read (`/api/notifications/`).
- `apps.admin_ops`: Fleet command analytics & provider verification approvals (`/api/admin/`).

---

## 🚀 Getting Started

### 1. Requirements
- Python 3.10+
- pip

### 2. Setup Virtual Environment & Install Dependencies
```bash
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Run Migrations & Seed Initial Data
```bash
python manage.py migrate
python scripts/seed_data.py
```

### 4. Start Development Server
```bash
python manage.py runserver 8000
```
API endpoints will be available at `http://localhost:8000/api/`.

---

## 🔑 Pre-Seeded Demo Accounts

| Role | Username | Email | Password |
|---|---|---|---|
| **Commuter** | `charan_commuter` | `charan@example.com` | `password123` |
| **Provider (ITI Specialist)** | `rajesh_mechanic` | `rajesh.mech@roadmate.in` | `password123` |
| **Admin** | `admin_elena` | `admin@roadmate.in` | `admin123` |
