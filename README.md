# Ceylinco Salvage Sale Portal (Phase 1)

Next.js 14 + Tailwind + SQLite (libSQL) + SheetJS. **Phase 1 includes:** project structure, login with admin/cashier roles, stock upload with automatic heading detection, stock views (admin can edit/delete), activity log. **Phase 2 (next):** sales, Non-Motor tender rules, receipts (PDF), reports, charts.

## Run locally
```bash
npm install
cp .env.example .env.local     # set JWT_SECRET and the initial passwords
npm run dev                    # http://localhost:3000
npm run templates              # (optional) regenerate sample Excel templates
```
Default users, created on first run: `Sagarad` (admin) and `Cashier1` to `Cashier5`. Their passwords come from `ADMIN_PASSWORD` / `CASHIER_PASSWORD` in your env (default `ChangeMe@123`, so **always set your own**). Data is stored in `data/salvage.db`; copy that file to back up.

## Deploy free (GitHub + Vercel + Turso)
Vercel's filesystem is not persistent, so a plain SQLite file would be wiped. Turso is free hosted SQLite and works with the same code.
1. Push this folder to a new GitHub repository.
2. Create a free account at turso.tech, then: `turso db create salvage`, `turso db show salvage --url`, `turso db tokens create salvage`.
3. On vercel.com choose **Add New > Project**, import the repo.
4. Under **Environment Variables** add `JWT_SECRET`, `ADMIN_PASSWORD`, `CASHIER_PASSWORD`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`.
5. Click **Deploy**. Tables and the six users are created on the first request.

## Excel upload
First non-empty row = headings. Recognised automatically: Item No (required), Item Type, Description, Quantity, Estimated Value, Tender Date (common spellings accepted). All other columns are kept and shown. Items whose Item No already exists in that stock type are skipped.

## Structure
`app/` pages and API routes, `components/`, `lib/db.js` (schema + seed), `lib/auth.js` (JWT cookie), `lib/excel.js` (heading detection), `middleware.js` (login gate).

## Phase 2: sales and receipts
Sales and receipts are included. Non-motor rule: an ID number cannot buy the same Item No twice (different Item Nos allowed). Items a cashier adds to a sale are locked for other cashiers (5-minute hold, refreshed while the sale page is open). The database also refuses a double sale at the final step.

## Sign up and approval
Anyone can create an account on `/signup` (cashier role, status "pending"). They cannot sign in until the admin approves them under **Users**. The admin can also reject, disable, enable and reset passwords. Disabling takes effect immediately.

## Important: GitHub Pages cannot run this app
GitHub Pages only serves static files. This portal needs a server (login, database), so deploy it on Vercel as described above. GitHub only stores the code.
