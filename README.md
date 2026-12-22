# ResQLink AI

Production-style emergency resource coordination demonstration built with FastAPI, SQLAlchemy, SQLite, React and Vite.

## Demo accounts

- Citizen: `citizen@resqlink.demo` / `Demo@123`
- Hospital: `hospital@resqlink.demo` / `Demo@123`
- Administrator: `admin@resqlink.demo` / `Demo@123`
- Blood bank administrator: `bloodbank@resqlink.demo` / `Demo@123`

## Setup

```powershell
cd D:\ResQLink-AI
python -m venv .venv
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
& .\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd frontend
npm install
```

Copy `.env.example` to `.env` and replace the development secret before deployment.

## Run

Backend:

```powershell
cd D:\ResQLink-AI\backend
& ..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Frontend:

```powershell
cd D:\ResQLink-AI\frontend
$env:ESBUILD_BINARY_PATH="$PWD\node_modules\@esbuild\win32-x64\esbuild.exe"
node .\node_modules\vite\bin\vite.js --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

## Tests

```powershell
cd D:\ResQLink-AI\backend
& ..\.venv\Scripts\python.exe -m pytest tests -q

cd D:\ResQLink-AI\frontend
node --test
```

## Database

SQLite is the default development database and is stored at `backend/resqlink.db`. Set `DATABASE_URL` to a PostgreSQL SQLAlchemy URL for PostgreSQL deployments.

## Core APIs

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET|POST /api/requests`
- `PATCH /api/requests/{id}/status`
- `GET|POST /api/resources`
- `PATCH /api/resources/{id}/availability`
- `GET /api/requests/{id}/matches`
- `POST /api/requests/{id}/recalculate`
- `POST /api/requests/{id}/fallback`
- `GET|PATCH /api/notifications`
- `GET|PATCH /api/ambulances`
- `GET|PATCH /api/blood`
- `GET /api/disasters`
- `GET /api/analytics`
- `GET|PATCH /api/admin/users`

## Known limitations

- Resource GPS, ambulances and dispatch are simulated demonstration features.
- Maps use OpenStreetMap and require network access.
- The AI assistant is a field-preparation assistant, not a medical diagnosis or emergency dispatch service.
- Blood inventory and clinical decisions require qualified provider integration and validation.
- Password reset is a simulated interface until email/provider integration is configured.
