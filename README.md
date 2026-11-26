# SwapShelf

A school-only marketplace for graded used textbooks, lab coats, calculators and stationery.
Seniors sell last year's gear 40–50% below retail. Buyers reserve it and collect it on
campus in week one of term.

Built by team Ironclad for The Business Grand Prix 2026–27.

## Run it

No build step. It is plain HTML, CSS and JavaScript.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. You can also open `index.html` directly, or drop the
folder on any static host (Netlify, Vercel, GitHub Pages).

## What it does

- **Browse** the shelf for your school, with search, category, condition and sort.
- **Sell**: list an item with a photo, a condition grade (Like New, Highlighted, Annotated)
  and a price that stays 40–50% below retail. The page shows what the seller earns after the
  12% commission.
- **Reserve**: a buyer picks a pickup day and sends a request. The seller confirms or
  declines, then marks the item handed over. Buyers can cancel or report an issue.
- **Class bundles** build themselves from live listings for one class, with a ₹40 handling fee.
- **Wanted board** for books nobody has listed yet.
- **How it works** page covering fees, grading, disputes and payment (cash or UPI at handover).

The 19 starter listings are SwapShelf's own seed stock (`starter()` in `app.js`).

## Where the data lives

By default everything is saved in the browser (`localStorage`), so each browser has its own
shelf. That is enough for a live demo on one laptop.

To share one shelf between phones and laptops, the data layer in `app.js` needs a backend.
It is isolated in the "data layer" section (`write`, `patch`, `erase`, `initData`) so a
hosted database can be swapped in without touching the views. When the page runs inside
claude.ai as an Artifact with the `db` capability, it uses that shared store automatically.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, meta tags, fonts |
| `styles.css` | Design tokens, light and dark themes, components |
| `app.js` | Data layer, views, routing and interactions |
| `favicon.svg` | Icon |

## Business rules (from the idea sheet)

- Items are priced 40–50% below retail, by condition grade.
- Commission: 12% of the sale price (inside the 10–15% range). Bundles: flat ₹40 handling fee.
- Pickup happens during the first week of the academic term.

## Design notes

Library-card details, a highlighter-yellow accent (one of the grades is literally
"Highlighted"), and a Bricolage Grotesque / DM Sans pairing. Works at phone width and in
light and dark mode.

## AI disclosure

This prototype was built with AI assistance (Claude). The Business Grand Prix deck
guidelines ask teams to disclose that in their submission.
