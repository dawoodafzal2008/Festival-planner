# Festival Planner (stage 1)
Run (Node 18+): `npm install`, then `npm run dev`, and open the printed address.
Deploy: import into Vercel or Netlify; build `npm run build`, output `dist`.
No environment variables are needed yet.

Limits
- Data is saved in this browser only. The Supabase SQL is ready but not connected.
- Reminders fire only while the app is open. Closed-app alerts need Web Push plus a server scheduler.
- Some mobile browsers do not show these notifications.
- Forecasts cover 16 days.

Next: Supabase login and sync, schedule manager, server push, separate pages, search, settings.
