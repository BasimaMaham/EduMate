# EduMate

Setup, commands and layout are in README.md. Requirements are in docs/EduMate-Project-Report.docx.

- The browser holds a public Supabase key, so access rules belong in `supabase/migrations`, with a test in
  `tests/db/access.test.ts` that tries to break them. Checks in the web app are only for good error messages.
- Never add a login bypass, and never use the Supabase secret key in `src`.
- Never show or log a student's email. It contains their roll number.
- After changing the database, run `npm run db:reset` and
  `npx supabase gen types typescript --local > src/lib/database.types.ts`.
- Once the site is live, add new migrations instead of editing old ones.
- `node_modules/next/dist/docs` has the docs for the installed Next.js version.
- `prototype/` is kept for reference only. Do not import from it.
