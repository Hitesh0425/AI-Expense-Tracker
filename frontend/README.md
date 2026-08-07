# AI Expense Tracker

Full-stack expense tracker with authentication, dashboard metrics, CRUD transactions, Recharts visualizations, and Gemini AI insights.

## Features

- Register and login with local file-backed authentication
- Add, edit, delete, search, filter, and clear expenses
- Dashboard cards for total spend, monthly spend, average, and count
- Monthly budget progress tracking
- Category pie chart and monthly trend bar chart
- Gemini insights through the backend, with local fallback insights when no API key is configured

## Run the project

Open two terminals.

Backend:

```bash
cd C:\Users\hitesh\OneDrive\Desktop\AI-Expense-Tracker\backend
npm install
npm run dev
```

Frontend:

```bash
cd C:\Users\hitesh\OneDrive\Desktop\AI-Expense-Tracker\frontend
npm install
npm run dev
```

Then open the Vite URL, usually `http://localhost:5173`.

## Gemini setup

The app works without Gemini by using local insights. To enable Gemini, add your key in:

```txt
C:\Users\hitesh\OneDrive\Desktop\AI-Expense-Tracker\backend\.env
```

Use:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
```

Restart the backend after changing `.env`.

## Notes

Data is saved in `backend/data/store.json` when the backend runs. This keeps setup simple for learning and demos. For production, replace it with MongoDB or PostgreSQL and use persistent JWT sessions.
