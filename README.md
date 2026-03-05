# Discipline Weapon - Final Evolution

Solo-Leveling inspired self-discipline tracking SaaS.

## Project Structure

```text
.
├─ backend/
│  ├─ .env.example
│  ├─ manage.py
│  ├─ requirements.txt
│  ├─ config/
│  │  ├─ __init__.py
│  │  ├─ asgi.py
│  │  ├─ settings.py
│  │  ├─ urls.py
│  │  └─ wsgi.py
│  └─ apps/
│     ├─ __init__.py
│     └─ game/
│        ├─ __init__.py
│        ├─ admin.py
│        ├─ apps.py
│        ├─ models.py
│        ├─ serializers.py
│        ├─ signals.py
│        ├─ urls.py
│        ├─ views.py
│        ├─ migrations/
│        │  └─ __init__.py
│        └─ services/
│           ├─ __init__.py
│           ├─ badges.py
│           ├─ progression.py
│           ├─ quests.py
│           └─ retention.py
└─ frontend/
   ├─ .env.example
   ├─ index.html
   ├─ package.json
   ├─ vite.config.js
   └─ src/
      ├─ App.jsx
      ├─ main.jsx
      ├─ styles.css
      ├─ api/
      │  └─ api.js
      ├─ components/
      │  ├─ BadgeGrid.jsx
      │  ├─ Card.jsx
      │  ├─ ProtectedRoute.jsx
      │  ├─ QuestList.jsx
      │  ├─ RelapseModal.jsx
      │  ├─ StatsGrid.jsx
      │  ├─ StatsRadarChart.jsx
      │  └─ XPChart.jsx
      ├─ context/
      │  └─ AuthContext.jsx
      └─ pages/
         ├─ DashboardPage.jsx
         ├─ LoginPage.jsx
         └─ RegisterPage.jsx
```

## Backend Setup

1. Create virtual environment and install dependencies:

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Update `.env` values for PostgreSQL:
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `DB_HOST`
- `DB_PORT`

4. Run migrations and start API:

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

Backend runs at `http://127.0.0.1:8000`.

## Frontend Setup

1. Install dependencies:

```bash
cd frontend
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Start dev server:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`.

## API Endpoints

- `POST /api/auth/register/`
- `POST /api/auth/login/`
- `POST /api/auth/refresh/`
- `GET /api/profile/`
- `GET /api/dashboard/`
- `GET /api/quests/`
- `GET /api/quests/daily/`
- `POST /api/quests/{id}/complete/`
- `GET /api/reflections/`
- `POST /api/retention/relapse/`

## Production Deployment

### Backend

1. Set `DEBUG=False` and secure `SECRET_KEY`.
2. Set real `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS`.
3. Configure managed PostgreSQL credentials in env vars.
4. Run:

```bash
python manage.py migrate
python manage.py collectstatic --noinput
gunicorn config.wsgi:application --bind 0.0.0.0:8000
```

### Frontend

1. Set `VITE_API_URL` to production backend URL with `/api`.
2. Build:

```bash
npm run build
```

3. Deploy `frontend/dist` to static hosting (Netlify, Vercel, Nginx, S3+CloudFront).

## Feature Coverage

- JWT auth (register/login/refresh/logout client-side token clear)
- Protected routes + auto attached Bearer token
- Full profile progression system with level formula (`level * 100`)
- Random +3 stat on level up
- Rank tiers
- Daily quest generation (3/day, once/day)
- Quest completion rewards (+XP, +2 stat, weekly progress, XP history)
- Shadow level increase for previous-day incomplete quests
- Weekly boss reward (+200 XP + badge + weekly reset)
- Retention streak auto increment per day
- Relapse endpoint with reflection logging and impulse control floor
- Badge unlock system with locked/unlocked API state
- XP line chart and stats radar chart auto-refreshing after actions
- Responsive dark glassmorphism UI with neon cyan accents and modal animations
"# SOLO" 
