# Beginner's deployment guide (GitHub -> MongoDB Atlas -> Render -> Vercel)

Do the steps IN THIS ORDER. Keep a notepad open to paste URLs and passwords.

## 0. Install tools
- Node.js LTS (https://nodejs.org) and Git (https://git-scm.com). Check: `node -v` and `git --version`.
- Free accounts: GitHub, MongoDB Atlas, Render, Vercel (sign up to Render and Vercel with "Continue with GitHub").

## 1. Run it on your computer first
Follow "Run locally" in README.md. Register a user, add a transaction. If it works locally, deployment is just copying settings.

## 2. MongoDB Atlas (database)
1. Create a free **M0** cluster.
2. Database Access -> Add New Database User -> username + password (use letters/numbers only, avoids URL problems). Save them.
3. Network Access -> Add IP Address -> **Allow access from anywhere (0.0.0.0/0)** (Render's IPs change).
4. Database -> Connect -> Drivers -> copy the string, e.g.
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/finance_tracker?retryWrites=true&w=majority`
   Replace USER and PASSWORD, and make sure `/finance_tracker` (database name) is before the `?`.

## 3. Push the code to GitHub
In the project root (the folder containing `client` and `server`):
```bash
git init
git add .
git commit -m "Initial commit: FinTrack MERN capstone"
git branch -M main
# create an EMPTY repo on github.com (no README), then:
git remote add origin https://github.com/YOUR_USERNAME/fintrack.git
git push -u origin main
```
Check on github.com that `.env` files are NOT in the repo (only `.env.example`).

## 4. Deploy the backend on Render
1. Render dashboard -> New + -> **Web Service** -> connect your GitHub repo.
2. Settings:
   - Root Directory: `server`
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance type: Free
3. Environment variables (Advanced -> Add):
   - `MONGO_URI` = your Atlas string
   - `JWT_SECRET` = a long random string (e.g. run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `NODE_ENV` = `production`
   - `CLIENT_URL` = `http://localhost:5173` for now (you will change it in step 6)
4. Create Web Service. Wait for "Your service is live". Copy the URL (like `https://fintrack-api.onrender.com`).
5. Test: open `https://YOUR-RENDER-URL/api/health` -> should show `{"status":"ok",...}`.

## 5. Deploy the frontend on Vercel
1. Vercel -> Add New -> Project -> import the same repo.
2. Settings:
   - Root Directory: `client`
   - Framework Preset: Vite (auto-detected)
   - Environment Variable: `VITE_API_URL` = your Render URL (no trailing slash)
3. Deploy. Copy the live URL (like `https://fintrack-xyz.vercel.app`).

## 6. Connect them (CORS) - do not skip
Render -> your service -> Environment -> set `CLIENT_URL` to your exact Vercel URL (no trailing slash, e.g. `https://fintrack-xyz.vercel.app`). Save; Render redeploys automatically.
If you add a custom domain later, put both, separated by a comma.

## 7. Final test (this is your submission check)
Open the Vercel URL -> Sign up -> add a transaction -> see the dashboard chart -> refresh the page (stays logged in) -> logout.

## 8. Submission
Submit: Vercel URL (live app) + GitHub repo URL. Put both in README.md too.

## Free-tier behaviour you should know
- Render free services sleep after ~15 min idle; the first request can take 30-60 s. Open the backend URL once just before your demo/viva.
- Every time you `git push`, Vercel and Render redeploy automatically.

## Troubleshooting
| Symptom | Fix |
|---|---|
| Browser console: CORS error / "Not allowed by CORS" | `CLIENT_URL` on Render must exactly equal the Vercel URL (https, no trailing slash). |
| Login says "Cannot reach the server" | `VITE_API_URL` wrong or missing. Fix it in Vercel, then Deployments -> Redeploy (Vite bakes env vars in at build time). |
| Render log: `MongooseServerSelectionError` | Atlas Network Access must allow 0.0.0.0/0; check username/password in `MONGO_URI`. |
| Render log: `MONGO_URI is not set` | Add the env variable on Render. |
| Refreshing `/transactions` gives 404 on Vercel | `client/vercel.json` must be present (it is). |
| Password with special characters breaks the Atlas URI | URL-encode it or create a new DB user with a simple password. |

## Make yourself an admin (optional demo of role-based access)
Atlas -> Browse Collections -> `finance_tracker.users` -> edit your user -> set `role` to `admin`. Then call `GET /api/admin/stats` with your token.
