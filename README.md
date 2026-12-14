# Student Management System

A full-stack student management application built with React, FastAPI, SQLAlchemy, and PostgreSQL.

## Local project addresses

- Frontend: http://localhost:5173
- Backend API: http://127.0.0.1:8001
- Swagger API documentation: http://127.0.0.1:8001/docs
- PostgreSQL: 127.0.0.1:5433
- PostgreSQL database: student_management_db

## Backend setup

```powershell
cd C:\Users\Akshay\Desktop\student_management_system
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Copy `.env.example` to `.env` and set the database password:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@127.0.0.1:5433/student_management_db
VITE_API_URL=http://127.0.0.1:8001
```

## Frontend setup

Open a second terminal:

```powershell
cd C:\Users\Akshay\Desktop\student_management_system\frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open http://localhost:5173 in the browser.

## Notes

- PostgreSQL must be running before the backend starts.
- `.env`, virtual environments, node dependencies, build output, and log files are ignored by Git.
- Never commit real database passwords or secret keys.
