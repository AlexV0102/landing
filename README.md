# Lead magnet landing

Static site: plain HTML, CSS and a little vanilla JS. No build step.

```
index.html      landing page (two signup forms)
thanks.html     "Check your inbox" page, fires the Meta Lead event
privacy.html    privacy policy + imprint
css/styles.css  all styles (colour and type tokens at the top)
js/main.js      shared: UTM fields, placeholder form, cookie banner, Meta Pixel
js/page.js      landing only: shop-photo crossfade, the live "brief" prompt, copy buttons, entrances
fonts/          Rokkitt + Literata, self-hosted and subset (no Google Fonts requests: GDPR)
img/            shop photos (+ 700px versions), footer stamp, credits.json; og-image.jpg (you add it)
favicon.svg     placeholder icon
.nojekyll       tells GitHub Pages to serve files as they are
```

All links are relative, so the site works at `https://USER.github.io/REPO/` as well as on a custom domain.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy to GitHub Pages

1. Create a new repository on GitHub and push these files to the `main` branch (the files must be at the repository root).
2. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`, Save.
3. After a minute the site is live at `https://USER.github.io/REPO/`. Optional: add a custom domain on the same settings page.
4. Update the `og:image` and `og:url` tags in `index.html` with your real URL.

## 1. Paste the email form embed (Kit or MailerLite)

In `index.html` there are **two** blocks marked:

```html
<!-- EMAIL FORM EMBED (top) ... -->
<!-- EMAIL FORM EMBED (bottom) ... -->
```

In each, delete the `<form data-placeholder-form> ... </form>` and paste your embed code in its place. Keep it inside its wrapper (`<div class="hero__form" data-signup>` at the top, `<div class="card" data-signup>` at the bottom) so it keeps its place and the UTM fields get filled.

- **Use the "HTML" / "raw HTML" embed**, not the JavaScript popup, so the form keeps the page's look and stays fast.
- **Redirect to thanks.html:** in Kit, form Settings → Incentive / After subscribing → *Redirect to an external page*. In MailerLite, form → Success page → *Redirect to URL*. Use the full URL: `https://USER.github.io/REPO/thanks.html`.
- **UTM fields:** create custom fields called `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` in Kit/MailerLite. `js/main.js` fills any input named `utm_source` or `fields[utm_source]` from the page URL, and adds a hidden field if the embed has none. UTMs are kept for the browser session, so they survive if someone clicks around first.
- The embed may bring its own CSS. If it fights the page style, remove the embed's `<style>` block; the page CSS styles `input[type=email]` and `.btn`. You can add `class="btn"` to the embed's submit button.

Until you paste the embed, the placeholder form checks the email and goes to `thanks.html` without sending anything.

## 2. Paste the Meta Pixel ID

Open `js/main.js`, line 7:

```js
var PIXEL_ID = 'PIXEL_ID';
```

Replace `PIXEL_ID` with your numeric pixel ID, e.g. `'123456789012345'`.

How it behaves:
- Nothing from Meta loads until the visitor clicks **Accept** in the cookie banner. The choice is saved in `localStorage` (`cookie-consent`).
- After consent: `PageView` on every page, plus `Lead` on `thanks.html` (once per session).
- **Decline** loads nothing. "Cookie settings" in the footer reopens the banner; switching to Decline removes the `_fbp`/`_fbc` cookies and reloads.
- Test with the **Meta Pixel Helper** Chrome extension or Events Manager → Test events. To see the banner again, run `localStorage.removeItem('cookie-consent')` in the browser console.

## 3. Other placeholders

- **Photos:** the four shop photos are real pictures from Wikimedia Commons (CC BY / CC BY-SA). They show the kind of business the checklist is for, not your customers. Their credits are in the footer of `index.html` and in `img/credits.json`; keep the credits if you keep the photos. To swap one, replace both `img/shop-NAME.webp` (1100px) and `img/shop-NAME-700.webp` (700px), update the `alt` text and caption, and the matching credit.
- **Portrait (optional):** add `img/oleksandr.jpg` (square, at least 96×96) and uncomment the `<img class="letter__portrait">` line in the letter section.
- **Sample prompts:** the three prompt texts on the paper slips and the example businesses in `js/page.js` are samples written for the page. Replace them with the real prompts from your checklist.
- `img/og-image.jpg`: social preview, 1200×630.
- `favicon.svg`: replace with your own.
- `privacy.html`: fill in `[NAME]`, `[EMAIL]`, `[ADDRESS]`, `[DATE]` and `[EMAIL SERVICE]`. Have a lawyer look at it if you're unsure; this is a plain-English starting point, not legal advice.
