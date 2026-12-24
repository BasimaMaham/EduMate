# EduMate

Study notes shared by FCCU students, for FCCU students. Built with Next.js and Supabase.

**In this version:** sign-in with a code sent to an FCCU email, course pages, note uploads and downloads, search and
filters, star ratings, reports, and a page where admins review them.

## Run it on your computer

You need [Node.js 22 or newer](https://nodejs.org) and [Docker Desktop](https://www.docker.com/products/docker-desktop/), running.

```sh
npm install
npm run db:start        # starts Supabase locally, a few minutes the first time
npx supabase status -o env | sed -n 's/^API_URL=/NEXT_PUBLIC_SUPABASE_URL=/p; s/^PUBLISHABLE_KEY=/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=/p' > .env.local
npm run demo            # optional: made-up students and notes
npm run dev             # http://localhost:3000
```

Sign in with any made-up address, such as `261234567@formanite.fccollege.edu.pk`. No real email is sent: the code
arrives in the local inbox at http://127.0.0.1:54324. If the first email has a link instead of a code, Supabase was
still starting: wait ten seconds and ask for a new code. There is no test login in the app itself, so nothing needs to be
switched off for the real site.

`npm run db:reset` empties the database and starts over.

## Tests

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Types |
| `npm test` | Small functions, and the database access rules against the local Supabase |
| `npm run build && npm run test:e2e` | A browser going through the app as students and an admin, at desktop and phone size |

GitHub runs all of them on every pull request.

## Put it online

1. Create a project at [supabase.com](https://supabase.com), then run `npx supabase login`,
   `npx supabase link` and `npx supabase db push --include-seed`.
2. In the Supabase dashboard, under Authentication:
   - Keep **Confirm email** on. Without it, people could sign up with an address they do not own.
   - Set the email code length to 6 digits.
   - Paste `supabase/templates/code.html` into both the **Confirm signup** and **Magic Link** templates.
   - Connect an email sender (custom SMTP). Supabase's built-in sender is only for trying things out.
   - Raise the rate limits. Students on campus Wi-Fi can share one internet address.
3. Deploy the repository to a Next.js host such as Vercel, with the two variables from `.env.example` set to your
   project's URL and publishable key.
4. Sign in yourself, then make yourself an admin in the Supabase SQL editor:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'YOUR_FCCU_EMAIL');
   ```

## Everyday changes

- **Email domain:** the allowed domains are rows in `private.allowed_email_domains`. Nothing else needs to change.
- **Courses:** the 2026-27 catalog is in `supabase/seed.sql`. Edit it and push again with `--include-seed`; existing
  courses are updated. Fifteen courses have no credit hours, because the catalog leaves them out.
- **Suspend someone:** set `suspended_at = now()` on their row in `public.profiles`.

## Where things are

- `src/app` pages and server actions, `src/components` shared interface, `src/lib` everything else
- `supabase/migrations` the database and its access rules
- `docs` the project report and screenshots, `prototype` the original click-through prototype
