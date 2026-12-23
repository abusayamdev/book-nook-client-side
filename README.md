# BookNook — Client (Next.js)

BookNook is a small online community library. Anyone can browse the catalogue, search and filter books, and view book details after signing in. Signed-in members can add their own books, edit or delete them, borrow an available copy, and return it from **My Borrows**.

## Links

| | |
|---|---|
| **Live site (Vercel)** | <https://book-nook-client-side-ten.vercel.app/> |
| **Client repository (this repo)** | <https://github.com/abusayamdev/book-nook-client-side> |
| **Server API repository** | <https://github.com/abusayamdev/book-nook-server-site> |
| **Deployed API (Vercel)** | <https://book-nook-server-site.vercel.app/> |

> **Deployment status:** both apps are live on Vercel — client <https://book-nook-client-side-ten.vercel.app/> and API <https://book-nook-server-site.vercel.app/> (`/health` and `/books` return 200). Remaining env setup: in the **client** Vercel project set `NEXT_PUBLIC_API_URL=https://book-nook-server-site.vercel.app`, `MONGODB_URI`, `DB_NAME`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=https://book-nook-client-side-ten.vercel.app` (optional `IMGBB_API_KEY`, Google keys) and redeploy; in the **API** Vercel project set `FRONTEND_URL` and `BETTER_AUTH_URL` to `https://book-nook-client-side-ten.vercel.app` and redeploy. Until then the deployed client bundle still falls back to `http://localhost:5000`, `/api/auth/*` returns 500, and API CORS allows only `http://localhost:3000`.

## Features

- **Home page** — Swiper hero slider (3 slides, *"Browse Books"* → `/books`), **New Arrivals** (6 latest books, *"See All Books"*), **How Borrowing Works** and **Top Categories** sections.
- **All Books (`/books`)** — search by title/author/category, filter by category and availability, sort (`newest`, `oldest`, `title_asc`, `title_desc`), pagination. Filters live in the URL query string so views are shareable and Back/Forward works.
- **Authentication** — email + password (min 6 characters, upper + lower case enforced on Register) and optional Google sign-in via **Better Auth** with the MongoDB adapter. After registration the user is signed out and sent to `/login` (manual login), as required by the assignment. No email verification / password reset.
- **Book Details (`/books/[id]`, private)** — cover, title, author, category, availability, description, owner name and an **Edit Book** shortcut for the owner. Non-owners can open the **Borrow** dialog (read-only name + email) and borrow an available copy.
- **Add Book (`/add-book`, private)** — title, author, category select (`Fiction`, `Science`, `History`, `Kids`, `Others`), **Total Copies**, cover image upload (computer → imgbb), short description, and read-only owner **User Name / Email** loaded from the session.
- **My Books (`/my-books`, private)** — the signed-in user's own books with **View / Edit / Delete** (confirmation dialog). Delete is blocked while copies are on loan.
- **Edit Book (`/books/[id]/edit`, private, owner only)** — the same form reused in edit mode; changes are saved with `PATCH /books/:id` and cleared covers are sent as `image: null`.
- **My Borrows (`/my-borrows`, private)** — **Active / History** tabs, due dates with due-soon / overdue emphasis, pagination, and a double-submit-guarded **Return Book** action.
- **Custom 404** page (`src/app/not-found.tsx`), custom page titles (`BookNook | …`), loading spinners, friendly empty/error states and toast notifications (`sonner`) for every mutation.
- **Responsive & themed** — light / dark / system theme (`next-themes`), shadcn/ui (Base UI) components, compact horizontal book cards whose covers use `object-contain` so the full image is always visible whatever its aspect ratio.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Cache Components, React Compiler), React 19 |
| Styling | Tailwind CSS v4, shadcn/ui (Base UI `base-nova` style), `lucide-react`, `sonner`, `next-themes` |
| Auth | Better Auth (MongoDB adapter), email + password, optional Google OAuth, JWT plugin (short-lived tokens verified by the API via JWKS) |
| Data | MongoDB (shared database with the API), `mongodb` driver, `zod` validation |
| UI extras | Swiper (hero slider), `tw-animate-css` |

## Pages & routes

| Route | Access | Description |
|---|---|---|
| `/` | Public | Hero slider, New Arrivals, How Borrowing Works, Top Categories |
| `/books` | Public | Catalogue with search, filters, sort and pagination |
| `/books/[id]` | Private | Book details + Borrow dialog; owner sees *Your book* / Edit |
| `/add-book` | Private | Add a book form |
| `/my-books` | Private | Own books with View, Edit and Delete (confirm dialog) |
| `/books/[id]/edit` | Private, owner only | Edit a book |
| `/my-borrows` | Private | Active / History borrows with Return Book |
| `/login`, `/register` | Public (guests) | Email/password + optional Google button |
| `/my-profile` | Private | Signed-in member's name, email, photo, member since |
| `/api/auth/[...all]` | Public | Better Auth route handler (session, sign-up/in/out, token, JWKS) |
| `/api/uploads/image` | Public (form upload) | Server-side image upload to imgbb (JPG/PNG/WebP ≤ 5 MB) |
| any unknown path | Public | Custom 404 page |

Private routes are optimistically protected by `src/proxy.ts` (Next.js 16 Proxy): if the Better Auth session cookie is missing, the request is redirected to `/login?next=<original path>`. The real authorization happens in the pages (`useSession`) and in the Express API (JWT verification + ownership checks).

## How it works

### Authentication & API calls

1. Better Auth runs inside Next.js (`src/lib/auth.ts`) at `/api/auth/[...all]` and stores users/sessions/accounts in MongoDB.
2. The browser holds an httpOnly **session cookie** for UI state (`useSession`).
3. Before calling the Express API, the client asks Better Auth for a **short-lived JWT** (`authClient.token()`, 15 minute expiry, payload only `{ id }`).
4. The JWT is sent as `Authorization: Bearer <token>` to the API. Express verifies it with `jose` against the JWKS at `BETTER_AUTH_URL/api/auth/jwks` (issuer and audience = `BETTER_AUTH_URL`). The API never reads the session cookie; identity comes only from the verified token.
5. When the API is unreachable or the JWKS cannot be fetched, the API returns `503 SERVICE_UNAVAILABLE` instead of treating a valid token as invalid.

### Protected lifecycles

- **Register:** validate → optional photo is uploaded to imgbb **only when Register is pressed** → `signUp.email` → sign out → toast → `/login`.
- **Add / Edit Book:** `bookFormSchema` validation → if a new cover was picked it is uploaded **once on submit** → short-lived JWT → `POST /books` or `PATCH /books/:id` → toast → `/books/[id]`.
- **Cover clearing (Edit):** removing an existing cover sends `image: null`; leaving it untouched omits the field.
- **Borrow:** Book Details → *Borrow This Book* → confirmation dialog (read-only user name + email) → JWT → `POST /borrows` → toast with the due date → book refreshes.
- **Return:** My Borrows → *Return Book* → JWT → `DELETE /borrows/:id` (semantic return; record is kept as history) → toast → the active list refetches. The button shows a spinner, all Return buttons are disabled while a request is in flight, and a ref guard ignores repeated clicks in the same tick.
- **Delete Book (My Books):** confirmation dialog → JWT → `DELETE /books/:id`. If copies are still on loan the dialog explains the blocker and disables the button; the API also enforces `409 BOOK_HAS_ACTIVE_BORROWS`.

### Image uploads

- Browser picks a file → local `blob:` preview only (`useImageField` hook); nothing is uploaded yet.
- On form submit the file is validated (JPG/PNG/WebP, ≤ 5 MB) and posted to `/api/uploads/image` (Next.js route handler).
- The route keeps `IMGBB_API_KEY` server-side, base64-encodes the file and calls imgbb, returning `{ url }`.
- If the key is missing the route answers `503 UPLOAD_NOT_CONFIGURED`; imgbb errors are passed through as a readable `502 UPLOAD_FAILED` message and shown in a toast + inline error.

### Book cards & grids

- `BookCard` is a landscape card: cover on the left (`object-contain`, full image always visible), category badge, title, author, 3-line description, availability pill and a **View Details** button on the right.
- Home **New Arrivals** and **All Books** use a responsive 1 / 2 / 3 column grid (mobile / tablet / desktop).
- **My Books** uses a compact card with View + Edit and a full-width Delete action.

## Getting started

### Prerequisites

- Node.js 20+ and npm
- A MongoDB database (MongoDB Atlas recommended; the same database is shared with the API and Better Auth)
- The BookNook API (`api/`) running — see its README: <https://github.com/abusayamdev/book-nook-server-site>
- Optional: a free [imgbb](https://api.imgbb.com/) API key for image uploads, and Google OAuth credentials

### 1. Install

```bash
git clone https://github.com/abusayamdev/book-nook-client-side.git
cd book-nook-client-side
npm install
```

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Public origin of the Express API (e.g. `http://localhost:5000`). Inlined at build time, so changing it requires a rebuild. |
| `MONGODB_URI` | Yes | MongoDB connection string (shared with the API). |
| `DB_NAME` | No | Database name (default `booknook`). |
| `BETTER_AUTH_SECRET` | Yes | Long random secret for Better Auth (e.g. `openssl rand -hex 32`). Server-only. |
| `BETTER_AUTH_URL` | Yes | Public origin of this Next.js app (e.g. `http://localhost:3000`). Also used as JWT issuer/audience and JWKS base URL; must match the API's `BETTER_AUTH_URL`. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | Enables **Continue with Google**. Without them the button stays visible and explains that Google sign-in is not configured. |
| `IMGBB_API_KEY` | No | Enables image uploads (profile photo, book covers). Server-only secret — never prefix with `NEXT_PUBLIC_`. |

> Never put secrets in `NEXT_PUBLIC_*` variables or commit `.env.local` (it is gitignored).

### 3. Run the apps

Start the API first from the `api/` repository (port 5000 by default), then:

```bash
npm run dev
```

Open <http://localhost:3000>. There are no seeded/demo accounts — create one from `/register` and sign in from `/login`.

### Google OAuth (optional)

If you add Google keys, register this authorized redirect URI in Google Cloud Console:

- Local: `http://localhost:3000/api/auth/callback/google`
- Production: `https://book-nook-client-side-ten.vercel.app/api/auth/callback/google`

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Next.js dev server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (Next.js config) |
| `npx tsc --noEmit` | Type-check without emitting |
| `npm run shadcn -- add <component>` | Add a shadcn/ui component |

## API overview

The browser talks to the Express API at `NEXT_PUBLIC_API_URL`. Full contract, error codes and deployment notes are in the server README; summary:

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | Liveness check |
| `GET` | `/books` | Public (`Bearer` needed for `createdBy=me`) | List/search books (`search`, `category`, `available`, `createdBy`, `sort`, `page`, `limit`) |
| `GET` | `/books/:id` | Public | One book |
| `POST` | `/books` | Bearer JWT | Create a book (owner from token) |
| `PATCH` | `/books/:id` | Bearer JWT, owner | Update a book |
| `DELETE` | `/books/:id` | Bearer JWT, owner | Delete a book (blocked while copies are on loan) |
| `POST` | `/borrows` | Bearer JWT | Borrow an available copy |
| `GET` | `/borrows` | Bearer JWT | Own borrows (`status=active\|returned\|all`, `page`, `limit`) |
| `DELETE` | `/borrows/:id` | Bearer JWT, borrower | Return a book (marks the record returned, keeps history) |

All API responses use the envelope `{ success, message, data }` or `{ success: false, message, error: { code, details? } }`. The client unwraps it in `src/lib/api.ts` and surfaces API `message`s verbatim in toasts.

## Project structure

```text
src/
├─ app/
│  ├─ page.tsx                  # Home
│  ├─ books/page.tsx            # All Books
│  ├─ books/[id]/page.tsx       # Book Details (private)
│  ├─ books/[id]/edit/page.tsx  # Edit Book (private, owner)
│  ├─ add-book/page.tsx         # Add Book (private)
│  ├─ my-books/page.tsx         # My Books (private)
│  ├─ my-borrows/page.tsx       # My Borrows (private)
│  ├─ my-profile/page.tsx       # My Profile (private)
│  ├─ login/, register/         # Auth pages
│  ├─ not-found.tsx             # Custom 404
│  └─ api/
│     ├─ auth/[...all]/route.ts # Better Auth handler
│     └─ uploads/image/route.ts # imgbb upload (server-only key)
├─ components/
│  ├─ books/                    # BookCard, BookDetails, BookForm, BooksExplorer, MyBooks, MyBorrows, EditBook
│  ├─ home/                     # HeroSlider, NewArrivals, HowBorrowingWorks, TopCategories
│  ├─ auth/                     # Login/Register forms, Google button, password input
│  ├─ shared/                   # ImageUploadField
│  └─ ui/                       # shadcn/ui components (Base UI)
├─ hooks/                       # useImageField (deferred uploads), useRedirectIfSignedIn
├─ lib/                         # auth.ts, auth-client.ts, api.ts, upload.ts, validations, constants
└─ proxy.ts                     # Optimistic route protection (session cookie check)
```

## Deployment

The frontend is designed for **Vercel**, with the Express API on **Vercel** (zero-config Express backend) or **Render**, and MongoDB on **Atlas**. Both are live on Vercel:
- Client: <https://book-nook-client-side-ten.vercel.app/>
- API: <https://book-nook-server-site.vercel.app/>

1. **API:** the Express repo is deployed on Vercel at `https://book-nook-server-site.vercel.app` (zero-config Express; env vars are listed in its README). Make sure the API's `FRONTEND_URL` and `BETTER_AUTH_URL` both point to `https://book-nook-client-side-ten.vercel.app`.
2. **Set environment variables in the client's Vercel project** (Project → Settings → Environment Variables):
   - `NEXT_PUBLIC_API_URL=https://book-nook-server-site.vercel.app`
   - `MONGODB_URI`, `DB_NAME`
   - `BETTER_AUTH_SECRET`
   - `BETTER_AUTH_URL=https://book-nook-client-side-ten.vercel.app`
   - optional: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `IMGBB_API_KEY`
3. **Redeploy both projects** after adding variables — `NEXT_PUBLIC_API_URL` is inlined at build time (without it the client falls back to `http://localhost:5000`), and API CORS/auth settings are read from `FRONTEND_URL` / `BETTER_AUTH_URL`.
4. If using Google OAuth, add `https://book-nook-client-side-ten.vercel.app/api/auth/callback/google` as an authorized redirect URI.
5. Smoke-test the live site: register → login → add book → borrow → return.

> **Current live-deployment gaps (until fixed):** the client is still built with the fallback `http://localhost:5000` (`NEXT_PUBLIC_API_URL` not set in Vercel), `/api/auth/*` returns `500` on the client domain because Better Auth's server env vars (`MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`) are missing, `/api/uploads/image` returns `503 UPLOAD_NOT_CONFIGURED` without `IMGBB_API_KEY`, and the API's CORS still answers `Access-Control-Allow-Origin: http://localhost:3000` because `FRONTEND_URL` / `BETTER_AUTH_URL` are not set to the live client origin yet.

## Notes & decisions

- `/books/[id]` (Book Details) is treated as a **private route**, as listed in the assignment; `/books` (All Books) is public.
- No email verification, password reset or unauthenticated uploads; passwords must be at least 6 characters with uppercase and lowercase letters.
- The API stores only hosted image URLs; the imgbb API key never reaches the browser.
- Test data was removed after verification — register a fresh account to explore the app.
