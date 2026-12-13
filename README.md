<<<<<<< HEAD
# AI Mock Interview Arena

AI-powered adaptive technical interview platform built with React, Express, PostgreSQL and Prisma.

## Quick Start

```powershell
npm install
npm --prefix frontend install
npm --prefix backend install
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health: http://localhost:5000/api/health

Opening the backend root at http://localhost:5000 redirects to the frontend.

## Database

The PostgreSQL database is automatically created and migrated:

- Database: `ai_mock_interview_arena`
- Application role: `arena_app`
- Port: `5432`
- Prisma models: User, Interview, Question, Answer, Resume, CodingProblem, Recommendation

```powershell
npm run db:setup
npm run db:migrate
npm run db:seed
npm run db:status
```

Normal startup uses `npm run db:setup` before starting frontend and backend. It never resets existing records.

## Demo Account

- Email: `demo@aimockarena.local`
- Password: `Demo@123`

## Groq AI

Set a valid Groq API key locally in `backend/.env`:

```env
GROQ_API_KEY=your-replacement-key
GROQ_MODEL=openai/gpt-oss-20b
```

The backend sends requests to `https://api.groq.com/openai/v1` using the
official `groq-sdk`. The default model is currently listed by Groq and supports
strict JSON-schema output for questions and evaluations. The model can be
overridden with `GROQ_MODEL`.

Check the live provider connection at `GET /api/health/ai`. This endpoint checks
the configured model against Groq's model list and makes a small chat request.
It reports `connected: true` only after both requests succeed.

If the key is missing or Groq rejects a request, AI question/evaluation
endpoints return an explicit error and do not save a fabricated result. Existing
demo results are labelled as demo in the interview room and report.

## Validation

- `npm run lint`
- `npm run build`
- `npm test`

## Features

Landing page, registration/login, protected dashboard, interview setup, interview room, demo or Groq question generation and evaluation, adaptive difficulty, feedback reports, history, resume upload with PDF text extraction, coding problem practice, analytics, recommendations and profile management.

## Docker

`docker-compose.yml` provides a PostgreSQL 17 container with persistent storage and health checking for environments with Docker available. The current Windows installation uses the installed PostgreSQL service.
=======
# Smart-AI-Interview-Arena
Practice smarter with AI-powered mock interviews, personalized feedback, and interview performance analysis to boost your confidence and career readiness.
>>>>>>> c3643aa8e2aeda256e0a669ae434e7efc131caf6
