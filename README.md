# Overprint ’27: one-page event site

A responsive one-page site for a sample two-day festival, styled like a risograph-printed poster: fluorescent pink, yellow and blue inks that overprint where they meet.

No build step and no dependencies beyond a Google Fonts stylesheet (Archivo).

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## What's on the page

| Section | What it does |
| --- | --- |
| Sticky nav | Stays on top. The link for the section in view is highlighted. On phones the links sit in a second row that scrolls sideways and keeps the active link in view. |
| Hero | Generative poster art (Truchet tiles, halftone and a sun, drawn to fit any width) with a live countdown to doors. When the event starts the countdown changes to a "happening now" message, and afterwards to a wrap-up. Shows overall capacity. |
| Schedule | Day tabs (arrow keys work) and track filters, both remembered between visits. Sessions that are running get an "On now" badge. |
| Speakers | Six cards with generated riso-style portraits. "In the schedule" jumps to the session and highlights it. |
| Venue | Address, transport and access details beside an illustrated map placeholder. |
| Passes | Four ticket-stub tiers with capacity meters and messages for passes that are almost gone or sold out. A sold-out tier switches to a waitlist. |
| RSVP | Validated form with inline errors, a live order summary, and a draft that survives a reload. After you submit it shows a ticket-style confirmation with a code and confetti. You can add it to Google Calendar, download an .ics file, copy the details, or cancel it. |

All the content is plain HTML, so the page still reads without JavaScript (both schedule days are listed in full); the script adds the interactive parts. Animations are switched off when the visitor's system is set to reduce motion, and the page follows the system's light or dark theme.

## Make it yours

- **Event facts**: the copy is in `index.html`; dates, time zone and venue for the countdown and calendar links are in the `EVENT` object at the top of `js/main.js`.
- **Passes and capacity**: each `.tier` in `index.html` has `data-cap`, `data-claimed` and `data-price`. Every capacity figure on the page is worked out from these numbers.
- **RSVP backend**: `sendRSVP()` in `js/main.js` only simulates a request. Replace it with a real `fetch` to your endpoint. Until then, RSVPs are kept in the visitor's `localStorage`.
- **Map**: `#map` is an illustrated placeholder drawn by `drawMap()`. To use a real map, replace it with an embed (an `<iframe>` or a map library) and remove the `mapRO` observer.
- **Speakers**: portraits come from the `data-*` attributes on each `.portrait` (`bg`, `dots`, `face`, `cloth`, `hair`, `glasses`).

## Files

```
index.html       markup and all content
css/styles.css   styles, light and dark theme, breakpoints at 1100/980/900/760/640px
js/main.js       nav, countdown, art, portraits, map, schedule, capacity, RSVP
favicon.svg
```

All names, the venue, the address and the passes are placeholders.
