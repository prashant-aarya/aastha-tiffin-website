# Aastha Tiffin Service website

One-page website: a scroll-driven 3D tiffin on top, then order timings, thalis, menu, monthly plan, order form, FAQ and contact form.

**Phone number, prices, dishes, address, FAQ:** all in `src/site/data.js`. Run `npm run build` after a change.

**Prices** are shown with an order total. Set `SHOW_PRICES = false` in `data.js` to show "Price on Request" instead. The monthly plan is always on request.

**Reviews:** a visitor's review arrives on WhatsApp. To show it to everyone, add it as one line to `REVIEWS` in `data.js`. Until then the shop's own promises (`SPECIALS`) are shown; they all disappear with the first real review.

**Orders and contact messages** open WhatsApp with the message already written; the customer presses Send. Nothing is stored on a server, so there is no database or admin panel in this project.

| Section | File |
| --- | --- |
| Header | `src/site/Site.jsx` |
| Footer (tiffin picture by `tools/tiffin.js`) | `src/site/Footer.jsx` |
| FAQ as a phone chat (`FAQS` in `data.js`; `CARDS` holds one picture per question, in the same order) | `src/site/Faq.jsx` |
| About, plans, why us, card effects | `src/site/Sections.jsx` |
| Opening scene: the whistling cooker (pictures by `tools/cooker.js`) | `src/site/Intro.jsx` |
| Why Choose Us: six moving scenes (their motion is under "Why scenes" in `src/index.css`) | `src/site/Why.jsx` |
| Turning thali and the four menu doors (dishes in `DISHES`/`TIERS` in `data.js`; photo cut-outs by `tools/dish-cutouts.py`, dishes without a photo drawn by `tools/draw-dishes.py`) | `src/site/Menu.jsx` |
| Moving kitchen scene in About (layers made by `tools/cook-layers.py`) | `src/site/Cooking.jsx` |
| Tiffin-into-scooter animation on order buttons | `src/site/Delivery.jsx` |
| Order section: packing the tiffin and the delivery slip | `src/site/Order.jsx` |
| Contact section: water, floating vegetables (pictures by `tools/vegetables.js`) and the lunch-box form | `src/site/Contact.jsx`, `src/site/water.js` |
| Sliding review cards, and the review form | `src/site/Reviews.jsx` |
| Google Map (`mapPlace` and `map` in `data.js`) | `src/site/Place.jsx` |
| Floating WhatsApp, call and chat buttons, chat window | `src/site/Help.jsx` |
| What the chat helper understands and answers (runs in the browser, answers from `data.js`) | `src/site/bot.js` |
| Order form: today/tomorrow and the last order times are in `days()` in `data.js`; the street above it is `Street.jsx` | `src/site/Order.jsx` |
| Mortar pounding spices (`pound.js` moves it, `khal.json` is its camera; pictures by `tools/khal.js`, whose result goes into `khal.json`) | `src/site/Khal.jsx` |
| Shared form parts | `src/site/Forms.jsx` |
| Colours, buttons, title animation | `src/index.css` |
| Loose ingredients in the menu, FAQ and Why sections (pictures by `tools/bits.js`) | `Bit` in `src/site/Menu.jsx` |
| Photos | `public/photos/` |
| Salad, achar, coriander, flying spices | `src/experience/scene/garnish.js` |

# The 3D section

A full-screen, pinned landing section. Scrolling opens the steel tiffin, reveals the food and serves a thali; scrolling up plays it back exactly in reverse. The scene is a 3D model, but visitors do not run it: every frame is rendered beforehand and stored in `public/film/` as short pieces of H.264 video (`.bin`, 10 frames each). The browser's video chip unpacks them and scrolling (GSAP ScrollTrigger) picks the frame, forwards or backwards. That keeps it smooth on phones and laptops without a graphics card.

## Run it

Needs Node 20.19 or newer.

    npm install
    npm run dev        # development
    npm run build      # production files in dist/
    npm run preview    # serve dist/ locally

## Deploy

Upload the contents of `dist/` to any static host.

- GitHub Pages, for a demo only (its terms do not allow running an online business): Settings > Pages > Source: GitHub Actions, then Actions > Deploy website > Run workflow.
- Vercel, Netlify or Cloudflare Pages: build command `npm run build`, output folder `dist`
- Your own server or cPanel: copy everything inside `dist/` to the site folder. Paths are relative, so a sub-folder works too. Turn on gzip or Brotli.

## Put it in an existing React site

Copy `src/experience/`, `public/film/`, `public/stills/` and the styles from `src/index.css`, then:

    import TiffinExperience from './experience/TiffinExperience.jsx'
    <TiffinExperience />

Your other sections go after it. Replace its import of `jump` from `src/site` if you leave that folder out. It needs `gsap`, `three` (only for rendering the film again), Tailwind 4 and the two font packages imported in `src/main.jsx`.

## Where to change things

| What | File |
| --- | --- |
| Text and when it appears | `src/experience/TiffinExperience.jsx` (`STORY`, `TIMING`) |
| Scroll length | `LENGTH` in the same file (6.5 = six and a half screen heights) |
| Scene timing, camera, positions (desktop and mobile) | `src/experience/story.js` |
| Tiffin model and steel | `src/experience/scene/tiffin.js`, `scene/env.js` |
| Food | `src/experience/scene/food.js`, `scene/textures.js` |
| Rendering of a frame: light, shadows, blur | `src/experience/engine.js`, `stage.js` |
| Sizes and number of frames (wide, tablet, phone) | `src/experience/cuts.js` |
| Player | `src/experience/film.js` |
| Tiffin, spices and letters that follow the mouse (pieces made by `tools/hero.js`; run it again after rendering the film) | `src/experience/play.js` |

After changing `story.js`, run `node tools/collisions.mjs`. It reports any moment where steel passes through steel.

Text and scroll length change at once. Anything in the 3D scene itself shows only after the film is rendered again (below).

## Render the film again

With `npm run dev` running, open `http://localhost:5188/src/experience/cuts.js` (use your dev server's port) in Chrome or Edge and use its console. It takes about 25 minutes for everything; keep the tab in front.

    const x = await import('/tools/film.js')
    for (const c of ['d', 't', 'm']) { await x.render(c); await x.pack(c) }   // wide, tablet, phone
    await x.stills()     // the still images

`x.render('d', 198, 200)` renders only frames 198 and 199; run `x.pack('d')` afterwards. The full-quality frames are kept in `render/check` until you delete that folder. Then run `npm run build`.

## How it behaves

- **Loading:** a still image shows at once, and the film starts after its first three pieces. The rest load nearest first. Only the set for the visitor's screen shape is loaded.
- **Browsers without video decoding (WebCodecs), slow connections, data saver:** every fifth or tenth frame as a WebP picture instead.
- **Reduced motion, or if the frames fail to load**: three still images with the same text. Preview with `?mode=stills`.
