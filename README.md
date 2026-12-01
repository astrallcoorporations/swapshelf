# SwapShelf

A school-only marketplace for graded used textbooks, exam guides, lab coats, calculators and
stationery. Outgoing students sell last year's gear 40–60% below retail. Buyers reserve it and
collect it at a SwapShelf booth on campus in week one of term. SwapShelf holds the buyer's
money through a 48-hour check, then pays the seller.

Built by team Ironclad for The Business Grand Prix 2026–27. The business rules come from the
team's six planning PDFs (Blueprint, Unit Economics, Risks and Judge Q&A, Survey, Competitor
Matrix, Next Steps). Where anything disagrees, those PDFs win.

## Run it

No build step. Plain HTML, CSS and JavaScript.

```bash
python3 -m http.server 8000
```

Open http://localhost:8000, or open `index.html` directly, or drop the folder on any static host
(Netlify, Vercel, GitHub Pages).

## The business, as built

| Rule | Value | Where |
| --- | --- | --- |
| Condition tiers | Like New 40%, Lightly Highlighted 50%, Exam Annotated 60%, Verified Gear 45–55% off retail | `SS.TIERS` in `js/core.js` |
| Commission | 15% of the sale price | `SS.RATES` |
| Grade bundle handling fee | ₹40, shared by the sellers in the bundle | `SS.RATES` |
| Featured boost | ₹99, early-bird sellers free | `SS.RATES` |
| Photos | 3 required per listing | `SS.RATES.minPhotos` |
| Upload cooldown | One new listing per 60 seconds, 20 a day. Enforced in the database too; editable in the console's Setup tab | `SS.RATES`, `listings_rate_limit` trigger |
| Inspection window | 48 hours after handover, then payout | `SS.RATES.inspectHours` |
| Verification | School email or admission ID, checked by the team (or auto-verified by school email domain) | Team console, People and Setup |
| Booklist check | Books and guides not on the school's grade booklist go to review | Team console, Setup |

## Screenshots

Twelve ready-to-share screenshots (desktop, dark mode and phone) are in [`screenshots/`](screenshots/).

## Pages

**Storefront:** Browse, Item, Bundles (built from live items per grade), Wanted board, Sell,
Your shelf (buying, selling, saved), Account, Create account, How it works, Survey.

**Team console** (`#admin`, protected by a PIN you set on first use):

- **Overview**: what needs attention, orders vs break-even, revenue, pipeline.
- **People**: verify or reject accounts.
- **Review**: listings that failed the booklist check, featured-boost requests.
- **Pickups**: run booth day. A handover needs "item matches" and "payment collected" ticked.
- **Payouts**: release a seller's payout after the 48-hour window (or early), with their UPI ID.
- **Disputes**: refund in full, adjust the price, or reject the claim.
- **Survey**: results against the targets (30–50 responses, >65% buy, >60% sell), CSV export.
- **Model**: the Unit Economics three-scenario model with editable assumptions and break-even.
- **Setup**: schools, auto-verify email domains, booklists, sample stock, backup and restore.

## Booth day, step by step

1. Open **Pickups** in the console. It lists confirmed requests by day.
2. Seller brings the item. Check it against its tier and photos.
3. Buyer pays by UPI or cash. Tick both boxes and press **Complete handover**.
4. The 48-hour clock starts. The buyer can report an issue from **Your shelf**.
5. After 48 hours, open **Payouts**, send the UPI transfer, then press **Release payout** to mark it paid.

## Where the data lives

**Local mode (default).** With `js/config.js` blank, everything is saved in the browser
(`localStorage`, key `swapshelf.v3`). That is enough to run a booth from one laptop or tablet.
Several accounts can share one device. Download a backup from **Setup** before clearing browser
data.

**Shared mode (Supabase).** Fill in `js/config.js` and every phone and laptop sees the same
shelf. Accounts use email and password, or Google sign-in (a school Google account verifies
instantly). The database, security rules and setup steps are in [`supabase/`](supabase/README.md),
and 60 security checks run against a local Postgres.

Either way:

- No payments run through the site. Money moves by UPI or cash at the booth, and payout
  transfers are sent by hand from the console's Payouts list.
- In local mode the console PIN only keeps casual visitors out. In shared mode the console is
  protected by real admin accounts.

## Sample stock

The shelf starts with 16 clearly tagged "Sample" listings so it never looks empty. They are
excluded from the console numbers. Remove them in **Setup** once the team has real stock
(milestone: collect 10–15 real books and gear, grade and photograph them).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, meta tags, fonts |
| `styles.css` | Design tokens, light and dark themes, components |
| `js/config.js` | Supabase URL and key (blank = local mode) |
| `js/core.js` | Business rules, data layer, accounts, shared helpers |
| `supabase/` | Database schema, security rules, seed data, tests |
| `js/shop.js` | Storefront views and actions |
| `js/console.js` | Team console |
| `js/main.js` | Routing, header, events, boot |
| `favicon.svg` | Icon |

## Things in the planning PDFs to fix before judging

- Judge Q&A #4 says 100 orders earns "over ₹19,000 in revenue and ₹14,500+ in net profit". The
  Unit Economics model says ₹16,200 revenue and ₹11,700 profit at 100 orders.
- The Blueprint says the optimistic case reaches "₹19,800+" profit and break-even is "25–30
  bundle transactions". The model says ₹26,400 and 21 orders.
- Judge Q&A #6 says "we are already surveying 40+ students". The survey tracker has one response.
  Quote the real number.

## AI disclosure

This prototype was built with AI assistance (Claude). The Business Grand Prix deck guidelines
ask teams to disclose that in their submission.
