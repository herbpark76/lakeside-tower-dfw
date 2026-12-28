# Lakeside Tower website — working guide

Website for Lakeside Tower, a 16-story, 55-residence condo high-rise at 2800 Lakeside Parkway, Flower Mound, TX (DFW), overlooking Lake Grapevine. Built and maintained by a volunteer resident (Herb) for the HOA board. The site was started in Bolt.new; Bolt is disconnected and Claude Code is now the only thing changing this code.

**This repository is public.** Never commit real resident, board or staff names, contact details, or anything from building emails. Refer to people by role ("the board contact", "the Lifestyle Manager"). The one exception is a shared, public-facing contact approved for the Contact page (currently the front desk line and concierge mailbox) — never an individual's name, direct line or address.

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
| Custom domain | www.lakesidetowerdfw.com — not attached yet; canonical/OG URLs, `robots.txt` and the sitemap already point to it |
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

Last verified build (2026-12-28): passes, **14 pages** (13 site pages + the 404 page), no errors. `typecheck` and `lint` are both clean; neither runs as part of the build, so run them yourself before calling work done.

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
| `SHOW_UNCONFIRMED` | `src/data/draft.ts` | `false` | `false` hides every `sample: true` item from visitors. `true` shows them with "Sample — board to confirm" markers for review. `SHOW_SAMPLE_MARKERS` follows it, and FAQPage JSON-LD is emitted only while it is off. |
| `SHOW_LISTINGS` | `src/data/listings.ts` | `false` | Off: the "Your view is waiting." section says listings are coming soon. |
| `SHOW_FLOOR_PLANS` | `src/data/floorPlans.ts` | `false` | Off: no floor plans section on Residences. |
| `SHOW_BOARD_NAMES` | `src/data/about.ts` | `false` | Off: board roles only. Decision: no individuals' names on the public site. |

Unconfirmed content is any object in `src/data/*.ts` with `sample: true`. To publish one, correct it and delete its `sample` line. `npm run sample-report` lists what is left.

## What's built (public site)

- **Home** — "Tonight at the lake" strip (suncalc + Open-Meteo, 5 time-of-day states, client-only render to avoid hydration errors; coordinates 32.98822, -97.06793), "Life here" 01–03 links, "From the Journal" strip.
- **Location** — walkability map: Leaflet + OpenStreetMap tiles with a CSS muted filter. **Do not switch to CARTO tiles — they need an API key.** Data in `src/data/lakesideMap.ts`. Walking times are measured from the Tower door: 12–16 min to Lakeside Village, 4 min to the trailhead.
- **Residences** — gallery from `src/data/gallery.ts` (11 photos in The Tower / The Trail / The View / The Village; "Residences" and "Amenities" categories stay hidden until photos exist), heading "Seen from the water's edge.", lightbox walks the full filtered set. Floor plans and listings are switched off for round 1 (see Flags); the dark section says "Coming soon".
- **Journal** — Markdown posts in `content/journal`. Front matter: `title`, `slug`, `date`, `excerpt`, `heroImage`, `cardImage`, `heroAlt`, `author`, and optional `showOnHome: false` to keep dated posts off the home page. Each post prerenders to `/journal/<slug>` with SEO tags and Article JSON-LD and is added to the sitemap automatically. Three posts: "Twenty-two miles from the lobby", "Dinner, on foot", "October in the Village". Byline: "By Lakeside Tower Community".
- **Contact** — 2 cards (front desk, management office) in a full-width 2-column grid; no board or buying card by decision; `?topic=<id>` scrolls to and highlights a card.
- **FAQ** — 5 confirmed Q&As showing, 9 unconfirmed ones hidden; accordion, category chips. Do not add dues or transfer fees (decision, 2026-12-28).
- **About** — facts strip (16 floors / 55 residences), "Owners at the helm.". Hidden until confirmed: year completed, board size, timeline "How we got here.", board roles "Elected by owners, for owners."
- **Owners** (`/owners`) — public "portal is coming" page. Prerendered but not listed in the sitemap.
- **Privacy**, and a branded **404 page** ("This page has drifted off.") served for any unknown URL.

## Owner portal (demo phase)

- `/portal` is client-only, `noindex`, excluded from the sitemap and disallowed in `robots.txt`.
- **Real sign-in (branch `claude/portal-logins`):** Supabase Auth with email and password, project `lakeside-tower-portal`. Invite-only: a database trigger refuses any email not in `invitations`, and role and unit are copied from there into `profiles`. First visit and forgotten password use the same emailed link, which lands on `/portal/set-password`. Code: `src/portal/auth/`, `SignInPage.tsx`, `SetPasswordPage.tsx`, `components/AuthShell.tsx`. The Supabase client loads only inside `/portal`.
- To invite someone: add a row to `invitations` in Supabase (lowercase email, display name, role, unit written like "Unit 402"), never in this repo. To shut someone out: set `active` to false in `profiles`.
- **Everything behind the sign-in is still sample data** that ships in the public JavaScript. Each section needs its own table and row-level security before real information goes in it.
- Three roles: owner, board, staff (staff = the management company's Lifestyle Manager / General Manager, who post events and notices).
- All data is sample data behind the `PortalDataSource` interface (`src/portal/data/dataSource.ts`, implemented by `mockDataSource.ts`, fed from `src/portal/mock/`).
- Next: swap the sample data source for Supabase tables, one section at a time.
- **Fictional names only.** Never put real resident or staff details in the demo.
- localStorage keys: `lakeside_portal_demo_rsvps`, `lakeside_portal_demo_events`, `lakeside_portal_events_view`, `lakeside_portal_demo_amenities` (staff amenity edits), `lakeside_portal_demo_issues` (issue reports + status changes), `lakeside_portal_demo_preferences` (per-user notification + directory preferences), `lakeside_portal_demo_reservations`, `lakeside_portal_demo_moves`, `lakeside_portal_demo_visitors`, `lakeside_portal_demo_meetings`, `lakeside_portal_demo_announcements`, `lakeside_portal_demo_polls`, `lakeside_portal_demo_renovations` (each holds only what changed in this browser: `{ created, patches }` over the sample data in `src/portal/mock/`), plus `lakeside_portal_demo_poll_responses` (a map keyed `pollId|unit` that overrides the sample answers, so each unit has one answer per poll).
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
  - **Main nav** is now Home, Announcements, Events, Building, Services, Documents, Directory. (Header identity was reworked in phase 2, see below.)
  - **Services** hub (`/portal/services`, `ServicesPage.tsx`): a card per service with the owner's open-request count (staff see what's waiting on them). Renovation Requests shows "Coming soon" until phase 2.
  - **Amenity Reservations** (`/portal/services/reservations`): 6 sample spaces (`mock/spaces.ts`; guest suites by the night up to 3, others in time blocks), week view per space, request form, My Reservations with cancel. Overlaps with *approved* bookings are refused (rules in `utils/serviceRules.ts`); staff approve/decline with a note, and approving is refused if it would overlap another approved booking. Board: read-only list of all, can book for own unit. Owners see other bookings only as "Booked".
  - **Moves & Deliveries** (`/portal/services/moves`): Move In / Move Out / Large Delivery / Contractor Load-In, morning / midday / afternoon windows. A request holds the service-elevator window while Requested or Confirmed (one per window per day). Sample "Before You Book" rules. Staff confirm/decline, then mark completed; owners can cancel. Board read-only.
  - **Visitors & Vendors** (`/portal/services/visitors`): owners (and board, for their own unit) add, edit and cancel visitors, with weekly recurrence and "may let in" permission; lists Expected Today / Upcoming / Past. Staff get a front-desk view of everyone expected today, searchable, with Checked In. Board never sees other residents' visitors.
  - **Meetings** (`/portal/documents/meetings`, `/:id`): linked from the top of Documents. Upcoming (soonest first) and Past (newest first), type filter; meeting page with agenda, recap, documents (via `relatedMeetingId`) and Add to Calendar for upcoming ones. Staff and board add meetings and edit agenda/recap inline. Document "From the …" tags now link to the meeting. Sample meetings in `mock/meetings.ts`, times pinned to Chicago with `toChicagoISO`.
  - Shared: `components/ServiceUI.tsx` (status chip, back link, role note, staff decision panel, Add to Calendar menu), `components/DocumentRow.tsx`, `utils/serviceRules.ts`. `calendarUtils` now accepts any `CalendarItem` (events and meetings).
- **Phase 2 (branch `claude/portal-admin`):**
  - **Header identity:** from 1280 px the bar shows a compact two-line block (name, then "Unit 402 · Owner" / "Unit 901 · Board" / the staff title). Preferences and Sign out are icon-only (with labels for screen readers and hover titles) between 1280 and 1535 px and get text labels from 1536. Below 1280 the top bar shows the short "Unit · role" next to the menu button, and the open menu starts with "Signed in as" name + detail. Staff also get a **Dashboard** link (icon + text) before Preferences. Checked: no overflow for any role at 375 / 768 / 1024 / 1280 / 1536.
  - **Announcement Editor** (`/portal/announcements/new`, `/portal/announcements/:id/edit`, `AnnouncementEditorPage.tsx`): staff and board create and edit (title, category, Markdown body with live preview, pinned, attachment titles only), Publish now or Schedule (Chicago date + time). Pin / Unpin / Archive / Restore on the announcement page. Announcements page has Published / Scheduled / Archived tabs for staff and board; owners see only live posts (rules in `utils/announcementRules.ts`). Seeds include one scheduled and one archived post.
  - **Polls** (`/portal/announcements/polls`, `/:id`; `PollsPage.tsx`, `PollDetailPage.tsx`): linked from the top of Announcements. Board and staff create polls (2–6 choices, closes end of a chosen day, optional "owners can see results before it closes"). One answer per unit, changeable until close; staff don't answer. Bars with counts, percentages and "N of 55 units responded". Board and staff always see results. "Polls are informal" note on every poll page. Seeds: two open, one closed (`mock/polls.ts`); rules in `utils/pollRules.ts`.
  - **Renovation Requests** (`/portal/services/renovations`, `RenovationsPage.tsx`): owners (and board, for their own unit) submit; statuses Submitted / Under Review / More Information Needed / Approved / Declined; board changes status and writes in a dated thread, owner replies on their own requests; staff read everything, change nothing, and see "Approved Work, Upcoming". Links to the paper form via `/portal/documents?category=Forms` (Documents now reads `?category=`). Seeds in `mock/renovations.ts`.
  - **Staff Dashboard** (`/portal/staff`, `StaffDashboardPage.tsx`): staff only (others get a friendly "This page is for building staff."). Seven panels with a count and the top 3 items, each linking to where staff act: open issue reports, reservations to approve, moves to confirm, visitors expected today, events in the next 14 days with RSVP counts, scheduled announcements, polls closing this week. `PortalLayout` now scrolls to `#section` links after the data loads, so panel links land on the right section.
  - Services hub: Renovation Requests card is live. Home quick links add Renovation Requests and Polls (and Staff Dashboard for staff).
  - Sample events (`mock/events.ts`, `mock/rsvps.ts`) are still written as an October 2026 calendar, but `fromSampleMonth()` in `utils/dateUtils.ts` moves them by whole weeks so October 1 lands 7–13 days ago: there are always recent and upcoming events. Event names and descriptions are seasonless (renamed 2026-12-08), and the Block Party's VIP link is an `example.com` placeholder.
  - **Time zone fix:** `toChicagoISO` used to give the wrong offset on any device not set to UTC (meetings showed six hours early on Central-time devices). It now treats the entered date and time as Central clock time and is identical on every device, CST and CDT included. `parseInstant()` in `lib/dates.ts` reads stored dates the same way everywhere (date only → that day in Chicago; no offset → Central time). Sample dates in `utils/dateUtils.ts` use Chicago's "today" and carry the Chicago offset. Also fixed: editing an existing event left its date boxes blank (dates came out month-first); the editor now fills them as YYYY-MM-DD.
- **Next:** Herb's review of phase 2, then: demo to the Lifestyle Manager, real document files.
- **Background:** building communications currently go out through the management company's mass-email tool; events use Evite plus a monthly "Save the Dates" flyer; billing notices stay with the management company. Decided 2026-12-28: the portal runs alongside the existing email tool.

## Open before launch

- **Privacy page** has no effective date and no contact.
- **Unconfirmed content.** Building history, board makeup and FAQ rules are hidden until the board confirms them.
- **Management office.** Needs a general phone or email for its Contact card.
- **Domain.** lakesidetowerdfw.com is registered at GoDaddy. After launch approval: add it in Vercel → Settings → Domains, then set the DNS records.
- **Journal.** The three posts are approved to start; the board contact will expand them.
- **Photos.** Need interior and amenity photos (owner permission for any unit photos).
- **Minor:** extra empty space under some heroes (e.g. FAQ).

## Conventions worth keeping

- **Time zones:** every portal time is Central (America/Chicago). Build times with `toChicagoISO(date, time)`, read stored ones with `parseInstant()` (both in `src/portal/lib/dates.ts`), and never use `new Date('YYYY-MM-DDTHH:MM')`, `getHours()` or `setHours()` on portal times. **Always test time handling with the device (or Playwright's `timezoneId`) on America/Chicago, not just UTC**, and ideally on another zone such as America/Los_Angeles too. Cloud test machines run on UTC, which hid a six-hour bug once.

- Lakeside Village is a 12–16 minute walk from the Tower. Never describe it as "at the foot of the tower/building" — that wording was removed site-wide on 2026-12-08.
- New portal events default to the "HOA Sponsored" category. Valid categories are listed in `src/portal/data/types.ts` (`EventCategory`).
- Bolt's files (`.bolt/`, `public/_redirects`, the README badge) were removed on 2026-12-08. Don't re-add them.
