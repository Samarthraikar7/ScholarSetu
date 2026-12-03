# ScholarSetu

ScholarSetu helps people explore scholarships and government schemes. The backend includes authentication, profile management, scholarship and scheme browsing, saved scholarships, and rule-based eligibility checks.

## Requirements

- Node.js 20 or later
- MongoDB Community Server running locally, or a MongoDB Atlas connection URI

## Configure the backend

In PowerShell from the project root:

```powershell
cd backend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

If `backend/.env` already exists, do not overwrite it. Edit it and set:

- `MONGO_URI` to your local MongoDB URI or Atlas driver URI
- `JWT_SECRET` to a random secret of at least 32 characters
- `CLIENT_URL` to the frontend origin
- `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 12 characters

Keep `.env` private and never commit or share its secrets.

## Seed data

From the `backend` directory:

```powershell
npm run seed:schemes
npm run seed
```

`npm run seed:schemes` inserts the official-source catalog records without overwriting existing admin edits. The initial catalog includes CSSS and PM-YASASVI from the National Scholarship Portal and PM-KISAN from its official portal. Seeded amounts, deadlines, and eligibility criteria remain empty/unverified. `npm run seed` also creates or updates the separate admin account from `.env`; it requires a unique `ADMIN_PASSWORD` of at least 12 characters. Seed commands are one-time setup tasks, not server start commands.

## API

All responses use JSON. Errors have the shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid"
  }
}
```

- `POST /api/auth/register` — create a user with `fullName`, `email`, `password`, and optional `accountType` (`student` or `citizen`)
- `POST /api/auth/login` — user login
- `GET /api/auth/me` — current user or admin; requires `Authorization: Bearer <token>`
- `POST /api/admin/login` — separate admin login
- `GET /api/profile` and `PUT /api/profile` — read or update the signed-in user's profile
- `GET /api/scholarships` — list active scholarships; supports `state`, `category`, `maxIncome` (applicant income), `educationLevel`, `course`, `level`, `q`, `page`, `limit`, and `sort`
- `GET /api/scholarships/search?q=...` — scholarship search
- `GET /api/scholarships/:id` — scholarship details
- `GET /api/schemes` — list government schemes with state, category, income, education, course, level, search, pagination, and sort filters
- `GET /api/schemes/search?q=...` and `GET /api/schemes/:id` — scheme search and details
- `GET /api/saved` — list the signed-in user's saved scholarships
- `POST /api/saved/:scholarshipId` and `DELETE /api/saved/:scholarshipId` — save or remove a scholarship
- `POST /api/eligibility/check` — check one scholarship (`scholarshipId`), one scheme (`schemeId`), or all active records. Provide `profile` in the body or sign in to use the saved profile.
- `GET /api/admin/stats` — admin dashboard counts
- `/api/admin/scholarships` — admin-only GET/list, POST, GET-by-id, PUT, DELETE; `PATCH /:id/verify` and `PATCH /:id/deadline`
- `/api/admin/schemes` — admin-only GET/list, POST, GET-by-id, PUT, DELETE, and `PATCH /:id/verify`
- `/api/admin/users` — admin-only GET/list, `PATCH /:id`, and `DELETE /:id`
- `GET /api/health` — API and database status

All `/api/admin/*` routes other than `POST /api/admin/login` require an admin bearer token. Content edits clear verification; deadline and amount verification are tracked separately.

The eligibility response includes a `results` array, per-rule `checks`, a status (`ELIGIBLE`, `NOT_ELIGIBLE`, or `PARTIAL_INFO`), deadline status and verification details, and a summary count. Missing profile values produce `PARTIAL_INFO`; no rule is assumed to pass when its required value is missing.

`POST /api/register` and `POST /api/login` remain as compatibility aliases for the original prototype.

### Test with curl.exe on Windows

From PowerShell in `backend`:

```powershell
curl.exe -i http://localhost:5000/api/health
curl.exe -i -X POST http://localhost:5000/api/auth/register -H "Content-Type: application/json" --data-raw '{"fullName":"Test User","email":"test-user@example.com","password":"a-unique-test-password"}'
curl.exe -i -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" --data-raw '{"email":"test-user@example.com","password":"a-unique-test-password"}'
```

Copy the `token` from the login response and use it to test the protected endpoint:

```powershell
curl.exe -i http://localhost:5000/api/auth/me -H "Authorization: Bearer YOUR_TOKEN"
```

Use your own test email and a unique password. Do not use a real account password in examples or shared logs.

### Eligibility engine tests

Run the Jest suite from `backend`:

```powershell
npm test
```

## Run locally

From the project root, install the root process runner and both app dependencies:

```powershell
npm install
npm --prefix backend ci
npm --prefix frontend ci
if (-not (Test-Path 'backend\.env')) { Copy-Item 'backend\.env.example' 'backend\.env' }
if (-not (Test-Path 'frontend\.env')) { Copy-Item 'frontend\.env.example' 'frontend\.env' }
```

Set the backend values described above and `VITE_API_URL=http://localhost:5000/api` in the frontend. Do not overwrite existing `.env` files.

Seed and start both apps:

```powershell
npm --prefix backend run seed:schemes
npm --prefix backend run seed
npm run dev
```

The root `npm run dev` command starts the API and Vite together. Open `http://localhost:5173`. Press Ctrl+C to stop both processes.

Alternatively, open two VS Code terminals at the project root and run one command in each:

```powershell
npm --prefix backend run dev
```

```powershell
npm --prefix frontend run dev
```

The frontend reads the backend API base URL from `VITE_API_URL` in `frontend/.env`; the default is `http://localhost:5000/api`. The API listens on port 5000 unless `PORT` is set.

## Frontend build and tests

From the project root:

```powershell
npm run build
npm test
```

The frontend production output is written to `frontend/dist`.

The frontend includes scholarship and scheme search, account registration and login, profile editing, saved scholarships, and eligibility results. Profile and saved-scholarship pages require a signed-in user; the eligibility checker can also be used without an account. Administrators sign in separately at `/admin/login` using the account created from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` by `npm --prefix backend run seed`. The protected dashboard provides platform statistics, scholarship and scheme CRUD, explicit verification and scholarship deadline controls, and user search, editing, and deletion. Editing catalogue details clears their verified status so updated information must be reviewed again.

## Deployment

### MongoDB Atlas

1. Create a production cluster and a dedicated database user with only the permissions the app needs.
2. Add the backend host's outbound IP addresses to Atlas Network Access. Prefer fixed/known addresses; avoid leaving a broad `0.0.0.0/0` rule enabled in production.
3. Use Atlas's application connection string as `MONGO_URI`. Replace its database name and credentials as instructed by Atlas, URL-encode special characters in the username/password, and keep the URI only in the backend host's environment settings.
4. Confirm the production backend can connect before seeding. Never put `MONGO_URI` in frontend variables.

### Backend on Render

1. Create a Render Web Service from this repository and set its **Root Directory** to `backend`.
2. Use `npm ci` as the build command and `npm start` as the start command. Render supplies `PORT`; the API listens on that value.
3. Add these environment variables in the Render dashboard:
   - `NODE_ENV=production`
   - `MONGO_URI` — the Atlas application URI
   - `JWT_SECRET` — a newly generated, random secret of at least 32 characters
   - `JWT_EXPIRES_IN` — for example `2h`
   - `CLIENT_URL` — the exact deployed frontend origin, such as `https://your-app.vercel.app` (no trailing slash)
   - `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` — a unique admin identity and a strong password of at least 12 characters
4. Deploy, then check `https://<service>.onrender.com/api/health`.
5. From a Render Shell or another trusted environment using the same production environment variables, run `npm run seed:schemes` and then `npm run seed` once. Do not run these commands on every server start.

### Frontend on Vercel

1. Import the repository as a Vercel project and set **Root Directory** to `frontend` (enable access to files outside the root directory if prompted).
2. Set the framework preset to Vite, build command to `npm run build`, and output directory to `dist`.
3. Add `VITE_API_URL=https://<service>.onrender.com/api` to the Vercel environment variables for the required deployment environments, then deploy.
4. The included `frontend/vercel.json` rewrites client-side routes to `index.html`, so paths such as `/admin/login` and `/scholarships` work on direct visits and page refreshes.
5. Set the backend's `CLIENT_URL` to the exact Vercel origin. If you add a custom domain, update `CLIENT_URL` to that origin and redeploy the backend.

`VITE_*` variables are embedded in the public frontend build: only put public configuration such as the API base URL there. Never put database credentials, JWT secrets, or admin passwords in frontend variables.

### Deployment checklist

- Keep all `.env` files and production secrets out of source control; use the hosting provider's secret environment-variable store.
- Use HTTPS for the frontend and API, a strong unique JWT secret, and least-privilege Atlas credentials.
- Keep CORS restricted to the deployed frontend origin using `CLIENT_URL`.
- Verify `/api/health`, registration/login, and the admin login after deployment. Create admin accounts through the seed command, not hard-coded credentials.
- Set up provider logs/alerts and database backups, and rotate any secret that may have been exposed.
#   S c h o l a r S e t u  
 