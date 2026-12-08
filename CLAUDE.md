# Lakeside Tower website — working guide

Website for Lakeside Tower, a 16-story, 55-residence condo high-rise at 2800 Lakeside Parkway, Flower Mound, TX (DFW), overlooking Lake Grapevine. Built and maintained by a volunteer resident (Herb) for the HOA board. The site was started in Bolt.new; Bolt is disconnected and Claude Code is now the only thing changing this code.

**This repository is public.** Never commit real resident, board or staff names, contact details, or anything from building emails. Refer to people by role ("the board contact", "the Lifestyle Manager").

## How to work here

- **Branch → preview → approve → merge.** `main` is the live site. Always work on a branch, check the Vercel preview, and merge to `main` only when Herb approves.
- **Run the production build before calling anything done** (`npm run build`). The dev preview hides production-only bugs. Watch especially for React hooks placed after an early return (React error #310) and for missing imports.
- **Check layouts at 375 / 768 / 1280 px.** New sections go full width, with serif title-case headings and `overflow-wrap` on long text. No narrow side columns with tiny uppercase text.
- **Confirm changes are actually live** on the preview or production URL after every change. Don't assume a deploy happened.
- **Explain things in plain language.** Herb is not a front-end developer.

## Setup

| | |
|---|---|
| Repo | `herbpark76/lakeside-tower-dfw`, branch `main` |
| Hosting | Vercel, auto-deploys from `main`; every other branch gets a preview URL |
| Live URL | https://lakeside-tower-dfw.vercel.app |
| Custom domain | www.lakesidetower.com — not attached yet; canonical/OG URLs, `robots.txt` and the sitemap already point to it |
| Stack | React 18 + Vite + TypeScript + Tailwind, prerendered to static pages with `vite-react-ssg`. No database. |

## Commands

```
npm ci                  # install
npm run build           # production build: regenerates the sitemap, prerenders every page, writes dist/404.html
npm run dev             # local dev server
npm run sample-report   # list placeholder content the board still needs to replace
npm run typecheck       # TypeScript check — should report 0 errors
npm run lint            # ESLint — should report 0 errors (5 harmless "fast refresh" warnings are expected)
```

Last verified build (2026-12-08): passes, **14 pages** (13 site pages + the 404 page), no errors. `typecheck` and `lint` are both clean; neither runs as part of the build, so run them yourself before calling work done.

The build rewrites `public/sitemap.xml`, which is a committed file. If you add a page or Journal post, commit the regenerated sitemap with it.

## Where things live

- `src/App.tsx` — one ~2,000-line file holding every public page (Home, Residences, Life at Lakeside, Location, Journal index, About, Contact, FAQ, Privacy, Owners, NotFound), the header/footer, and the `routes` array at the bottom.
- `src/components/` — shared pieces: `TonightAtTheLake`, `WalkabilityMap` (+ `WalkabilityMapInner`), `PhotoGallery`, `JournalPages`, `Seo`, `Img`/`Photo`, `SampleNote`, `SampleBlock`.
- `src/data/` — page content as data: `about.ts`, `contacts.ts`, `faq.ts`, `floorPlans.ts`, `listings.ts`, `gallery.ts`, `lakesideMap.ts`, `journal.ts`, `draft.ts`.
- `src/hooks/useReveal.ts` — scroll-reveal (per-element observer), used site-wide.
- `content/journal/*.md` — Journal posts.
- `src/portal/` — the owner portal demo (see below).
- `scripts/` — `generate-sitemap.mjs`, `sample-report.mjs`, `emit-404.mjs` (moves the prerendered 404 page to `dist/404.html`, where Vercel looks for it).
- `index.html` / `portal.html` — the two HTML shells. `vercel.json` rewrites `/portal` and `/portal/*` to `portal.html`.
- Imports use the `@/` alias for `src/` (e.g. `@/components/Seo`).

## Flags

Each flag lives in a different file:

| Flag | File | Now | Meaning |
|---|---|---|---|
| `SHOW_SAMPLE_MARKERS` | `src/data/draft.ts` | `true` | Shows "Sample — board to confirm" pills and dashed outlines. Flip to `false` at launch. Also gates FAQPage JSON-LD (emitted only when off). |
| `SHOW_LISTINGS` | `src/data/listings.ts` | `true` | Shows the "Your view is waiting." listings section on Residences. |
| `SHOW_BOARD_NAMES` | `src/data/about.ts` | `true` | Shows board member names on About. |

Sample content is any object in `src/data/*.ts` with `sample: true`. `npm run sample-report` currently reports **33 items across 4 pages** (About 12, Contact 4, FAQ 11, Residences 6).

## What's built (public site)

- **Home** — "Tonight at the lake" strip (suncalc + Open-Meteo, 5 time-of-day states, client-only render to avoid hydration errors; coordinates 32.98822, -97.06793), "Life here" 01–03 links, "From the Journal" strip.
- **Location** — walkability map: Leaflet + OpenStreetMap tiles with a CSS muted filter. **Do not switch to CARTO tiles — they need an API key.** Data in `src/data/lakesideMap.ts`. Walking times are measured from the Tower door: 12–16 min to Lakeside Village, 4 min to the trailhead.
- **Residences** — gallery from `src/data/gallery.ts` (11 photos in The Tower / The Trail / The View / The Village; "Residences" and "Amenities" categories stay hidden until photos exist), heading "Seen from the water's edge.", lightbox walks the full filtered set. 4 sample floor plans (placeholder SVGs) and 2 sample listings on the dark section.
- **Journal** — Markdown posts in `content/journal`. Front matter: `title`, `slug`, `date`, `excerpt`, `heroImage`, `cardImage`, `heroAlt`, `author`. Each post prerenders to `/journal/<slug>` with SEO tags and Article JSON-LD and is added to the sitemap automatically. Three posts: "Twenty-two miles from the lobby", "Dinner, on foot", "October in the Village". Byline: "By Lakeside Tower Community".
- **Contact** — 4 cards (board, management, front desk, buying) in a full-width 2-column grid; `?topic=<id>` scrolls to and highlights a card.
- **FAQ** — 11 sample Q&As, accordion, category chips.
- **About** — facts strip (16 floors / 55 residences are real; 2020 and 5 are sample), timeline "How we got here.", "Owners at the helm.", board roles "Elected by owners, for owners."
- **Owners** (`/owners`) — public "portal is coming" page. Prerendered but not listed in the sitemap.
- **Privacy**, and a branded **404 page** ("This page has drifted off.") served for any unknown URL.

## Owner portal (demo phase)

- `/portal` is client-only, `noindex`, excluded from the sitemap and disallowed in `robots.txt`.
- Button-only demo sign-in — no email or password fields. Three roles: owner, board, staff (staff = the management company's Lifestyle Manager / General Manager, who post events and notices).
- All data is sample data behind the `PortalDataSource` interface (`src/portal/data/dataSource.ts`, implemented by `mockDataSource.ts`, fed from `src/portal/mock/`).
- **No database until real auth exists.** When that happens, swap the data source for Herb's own Supabase instance with row-level security — not a Bolt-created one.
- **Fictional names only.** Never put real resident or staff details in the demo.
- localStorage keys: `lakeside_portal_demo_user`, `lakeside_portal_demo_rsvps`, `lakeside_portal_demo_events`, `lakeside_portal_events_view`, `lakeside_portal_demo_amenities` (staff amenity edits), `lakeside_portal_demo_issues` (issue reports + status changes), `lakeside_portal_demo_preferences` (per-user notification + directory preferences), `lakeside_portal_demo_reservations`, `lakeside_portal_demo_moves`, `lakeside_portal_demo_visitors`, `lakeside_portal_demo_meetings` (each holds only what changed in this browser: `{ created, patches }` over the sample data in `src/portal/mock/`).
- Dates: use the shared America/Chicago utility in `src/portal/lib/dates.ts`. (`src/portal/utils/dateUtils.ts` is different — it generates sample dates relative to today so the demo always looks current.)
- **Done:** sign-in, portal home (building-status strip, announcements, coming up), Announcements (categories, attachments), Events (month + list views, filters, detail pages, native RSVP with guests / potluck dish / note / capacity / waitlist / deadline, Evite fallback link, .ics + Google calendar, staff editor create/edit/duplicate/cancel, attendee table + CSV, printable monthly "Save the Dates" flyer with 4 accent colors).
- **Also done (2026-12-08):**
  - **Building** (`BuildingPage.tsx`): amenity status cards (staff edit status / message / until inline; the home "Building Status" strip reads the same data), projects with status filter and newest-first updates, Report an Issue (urgent-goes-to-front-desk note, confirmation, "Your Reports" for owners / "All Reports" for board and staff; only staff change status). Seed reports in `src/portal/mock/issues.ts`.
  - **Documents** (`DocumentsPage.tsx`): category pills, title search, Living Document and "From the Town Hall" badges, disabled "Sample – no file in demo" download button, empty state.
  - **Directory** (`DirectoryPage.tsx`): Management Staff / Board / Residents, search by name, unit or title, `mailto:`/`tel:` links. Owners get a "Your Listing" card. The owner's own entry is linked by `DirectoryEntry.userId`, and `listDirectory()` hides or trims it per their preferences.
  - **Preferences** (`/portal/preferences`, `PreferencesPage.tsx`, linked next to Sign out, not in the main nav): notification topics × Email / Text (urgent email locked on), frequency, billing note, directory listing toggles (board and staff are always listed), Save with "Saved" confirmation. Defaults in `src/portal/mock/preferences.ts`.
  - Shared bits: `components/PortalUI.tsx` (page header, section, filter pills), `components/formStyles.ts`, `components/amenityStyles.ts`.
  - The portal header shows the full nav bar only from 1280 px; below that it uses the menu button (the bar didn't fit at 768–1024 px).
- **Phase 1 of the services build (branch `claude/portal-services`):**
  - **Main nav** is now Home, Announcements, Events, Building, Services, Documents, Directory. The signed-in name in the header bar shows only from 1536 px (`2xl`) so the bar fits at 1280; it's still on the home greeting and in the mobile menu.
  - **Services** hub (`/portal/services`, `ServicesPage.tsx`): a card per service with the owner's open-request count (staff see what's waiting on them). Renovation Requests shows "Coming soon" until phase 2.
  - **Amenity Reservations** (`/portal/services/reservations`): 6 sample spaces (`mock/spaces.ts`; guest suites by the night up to 3, others in time blocks), week view per space, request form, My Reservations with cancel. Overlaps with *approved* bookings are refused (rules in `utils/serviceRules.ts`); staff approve/decline with a note, and approving is refused if it would overlap another approved booking. Board: read-only list of all, can book for own unit. Owners see other bookings only as "Booked".
  - **Moves & Deliveries** (`/portal/services/moves`): Move In / Move Out / Large Delivery / Contractor Load-In, morning / midday / afternoon windows. A request holds the service-elevator window while Requested or Confirmed (one per window per day). Sample "Before You Book" rules. Staff confirm/decline, then mark completed; owners can cancel. Board read-only.
  - **Visitors & Vendors** (`/portal/services/visitors`): owners (and board, for their own unit) add, edit and cancel visitors, with weekly recurrence and "may let in" permission; lists Expected Today / Upcoming / Past. Staff get a front-desk view of everyone expected today, searchable, with Checked In. Board never sees other residents' visitors.
  - **Meetings** (`/portal/documents/meetings`, `/:id`): linked from the top of Documents. Upcoming (soonest first) and Past (newest first), type filter; meeting page with agenda, recap, documents (via `relatedMeetingId`) and Add to Calendar for upcoming ones. Staff and board add meetings and edit agenda/recap inline. Document "From the …" tags now link to the meeting. Sample meetings in `mock/meetings.ts`, times pinned to Chicago with `toChicagoISO`.
  - Shared: `components/ServiceUI.tsx` (status chip, back link, role note, staff decision panel, Add to Calendar menu), `components/DocumentRow.tsx`, `utils/serviceRules.ts`. `calendarUtils` now accepts any `CalendarItem` (events and meetings).
- **Next:** phase 2 on `claude/portal-admin` (from `main` after phase 1 is approved and merged): Announcement Editor (create/edit/pin/archive, schedule), Polls & Surveys (`/portal/announcements/polls`, one response per unit), Renovation Requests (`/portal/services/renovations`, board review with comment thread), then the Staff Dashboard (`/portal/staff`, link next to Preferences for staff only). After that: demo to the Lifestyle Manager, real document files, and the board decision on portal vs. existing email tool.
- **Background:** building communications currently go out through the management company's mass-email tool; events use Evite plus a monthly "Save the Dates" flyer; billing notices stay with the management company. Open board decision: portal as the primary channel, or alongside the existing email tool.

## Open before launch

- **Privacy page** has no effective date and no contact.
- **Sample content.** Waiting on the board's review worksheet → swap in real info → `npm run sample-report` until it prints 0 → set `SHOW_SAMPLE_MARKERS` to `false`.
- **Domain.** Waiting on registrar details from the board contact → add in Vercel → Settings → Domains.
- **Journal review.** Board to review the Journal posts (three now, not two).
- **Photos.** Need interior and amenity photos (owner permission for any unit photos).
- **Minor:** extra empty space under some heroes (e.g. FAQ); small low-contrast "Listed with" line on the dark listings section.

## Conventions worth keeping

- Lakeside Village is a 12–16 minute walk from the Tower. Never describe it as "at the foot of the tower/building" — that wording was removed site-wide on 2026-12-08.
- New portal events default to the "HOA Sponsored" category. Valid categories are listed in `src/portal/data/types.ts` (`EventCategory`).
- Bolt's files (`.bolt/`, `public/_redirects`, the README badge) were removed on 2026-12-08. Don't re-add them.
