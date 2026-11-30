# FitLog: personal fitness & alcohol tracker (PWA)

A private, offline-capable web app you install on your phone's home screen. There are no accounts, no servers and no tracking. **All data stays on your device** (browser localStorage).

## Features

- **Train**: shows today's full plan workout with a Start button, plus the rest of the week's sessions (tap to preview or start one instead). Tap **Edit plan** to change your goals, days, time or equipment. While training, log with weight × reps, timed holds (seconds) or cardio (minutes + distance). Each set is pre-filled from your last session. Tap ✓ to accept a set, and a rest timer starts automatically.
- **Plan** (Train → Edit plan): builds a weekly CrossFit-style plan from your goal, days per week, time per session (30–90 min), experience and equipment. Every session is **warm-up → strength or Olympic lift → a 15–25 minute metcon** (AMRAP, EMOM or For Time), plus accessory work and a cool-down when you have extra time. The main lift rotates through squat, clean, press, deadlift, snatch and pull. Tap ⟳ to swap the lift or get a new metcon.
- **Workout timer**: AMRAP countdown, EMOM minute rounds (shows which station you're on) and For Time count-up with a cap. It has a 10-second get-ready countdown and beeps, and it keeps your screen awake. "Finished — log my time" records your score automatically.
- **Metcon scores**: log rounds + reps (AMRAP), time (For Time) or rounds completed (EMOM). Use **Repeat** in History to retest a metcon and chart your improvement on the Progress tab.
- **History**: a calendar heat map of the days you trained, a 6-month overview, a weekly streak, and every workout with Repeat / Edit / Delete.
- **Progress**: per-exercise charts (estimated 1-rep max, heaviest set, volume, reps, hold time, distance, duration, pace), personal records, and workouts per week.
- **Alcohol**: a heat-map calendar (green = alcohol-free, yellow → red = more drinks), days since your last drink, your longest alcohol-free run, and **money saved** compared with your previous average spending.
- **Settings**: lb/kg units, plus export/import backup and data reset.

## Money saved: how it's calculated

```
saved = (your old average spend per day × days since start date) − what you actually spent
```

- Enter your average spend (per day, week, month or year) on the Alcohol tab → **Add my average spending**.
- On days you drink, the app subtracts the amount you entered for that day. If you didn't enter one, it uses drinks × your typical cost per drink.

## Run it locally

```bash
cd fitness-app
python3 -m http.server 8000
# open http://localhost:8000
```

The app must be served over http(s). Opening `index.html` directly as a file won't work, because ES modules and the service worker need a server.

## Put it on your phone (privately)

Your phone needs to reach the app over HTTPS. Any of these free options works. The URL isn't listed anywhere, and the site has a `noindex` tag so search engines won't index it:

1. **Netlify Drop** (easiest): go to https://app.netlify.com/drop and drag the `fitness-app` folder onto the page. You get a URL like `https://random-name.netlify.app`.
2. **Cloudflare Pages / Vercel**: connect this (private) GitHub repo and set the root directory to `fitness-app`. There's no build command.

Then on your phone:
- **iPhone (Safari):** open the URL → Share → **Add to Home Screen**
- **Android (Chrome):** open the URL → ⋮ → **Install app**

## Updating the app

After you change any file, bump `VERSION` in `sw.js` (e.g. `fitlog-v2`) and redeploy. Phones pick up the new version the next time the app is opened, or the time after that.

## Back up your data

Data lives only in the browser on that device. Use **Settings → Export backup** regularly, and especially before changing phones or clearing Safari/Chrome data. You can restore it with **Import backup**.

> Note: on iPhone, a home-screen app has its own storage, separate from Safari. Export your backup from the installed app itself.

## Files

```
index.html             app shell + tab bar
styles.css             all styling (dark + light mode)
sw.js                  offline cache
manifest.webmanifest   install metadata
js/app.js              router, modal, rest timer, events
js/store.js            localStorage persistence
js/data.js             exercise library + plan generator
js/workouts.js         progress metrics
js/charts.js           SVG line/bar charts
js/calendar.js         heat-map calendars
js/views/*.js          one file per screen
```
