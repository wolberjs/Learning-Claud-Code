# FitLog: personal fitness & alcohol tracker (PWA)

A private, offline-capable web app you install on your phone's home screen. There are no accounts, no servers and no tracking. **All data stays on your device** (browser localStorage).

## Features

- **Train**: a swipeable calendar strip at the top (2 weeks back to 14 days ahead). Tap any day to see what you logged, the workout planned for it (Start, "Do it today instead" for future days, or "Log it" for missed days), rest days, and race day. Workouts are generated and pinned to dates for the next 14 days; during HYROX prep each week uses its own phase. Also shows today's full plan workout with a Start button, plus the rest of the week's sessions (tap to preview or start one instead). Tap **Edit plan** to change your goals, days, time or equipment. While training, log with weight × reps, timed holds (seconds) or cardio (minutes + distance). Each set is pre-filled from your last session. Tap ✓ to accept a set, and a rest timer starts automatically.
- **Plan** (Train → Edit plan): builds a weekly CrossFit-style plan from your goal, days per week, time per session (30–90 min), experience and equipment. Every session is **warm-up → strength or Olympic lift → a 15–25 minute metcon** (AMRAP, EMOM or For Time), plus accessory work and a cool-down when you have extra time. The main lift rotates through squat, clean, press, deadlift, snatch and pull. Tap ⟳ to swap the lift or get a new metcon.
- **HYROX race prep** (Train → Edit plan → Race prep): when your race countdown is a HYROX, the plan moves through phases automatically and refreshes each week:
  - **Base** (13+ weeks out): CrossFit sessions with HYROX-style metcons, plus one compromised-running session (500 m runs into short stations).
  - **Build** (7–12 weeks): about half the week is HYROX work: 800 m run intervals into stations, and station strength (squat/deadlift/pull plus a station EMOM).
  - **Peak** (3–6 weeks): HYROX half simulations (1 km run → full-volume station ×4) or a full 8-station simulation for sessions of 75+ min, 1 km intervals, and strength maintenance.
  - **Taper** and **race week**: race-pace openers, light strength, easy aerobic work and a shakeout the day before.

  Every station is written for the equipment you've ticked, with the closest substitute for anything missing: SkiErg → row / band ski pulls / KB swings, sled push → heavy DB box step-ups, sled pull → rows, row → bike / jump rope, sandbag → DB or KB lunges, wall balls → DB thrusters. Tick SkiErg, Sled or Sandbag if you have access to them.
- **Workout timer**: AMRAP countdown, EMOM minute rounds (shows which station you're on) and For Time count-up with a cap. It has a 10-second get-ready countdown and beeps, and it keeps your screen awake. "Finished — log my time" records your score automatically.
- **Metcon scores**: log rounds + reps (AMRAP), time (For Time) or rounds completed (EMOM). Use **Repeat** in History to retest a metcon and chart your improvement on the Progress tab.
- **Benchmark WODs** (Train → 🏆 Benchmark WODs): 14 classic CrossFit tests (Fran, Grace, Helen, Cindy, Murph and more) with Rx and scaled versions. Your best Rx and best Scaled scores are tracked separately.
- **Rx / Scaled, effort and notes**: tag every metcon score Rx or Scaled. Rate effort 1–10 on each set (shown as @8 in your history). Leave a note on any exercise, and it shows up the next time you do that exercise.
- **Personal records + % calculator** (Progress tab): 1-rep max for every lift, either tested (you enter it) or estimated from your logged sets. Tap a lift for a 50–100% chart and estimated 3/5/8/10-rep maxes. Also reachable from a lift card during a workout.
- **Weekly drink goal + planned alcohol-free days** (Alcohol tab): set a weekly limit and pick your dry days. A week dot row and ringed calendar days show how you're doing, plus "goal met X of the last 4 weeks."
- **Savings goal**: name something you're saving for and watch the money-saved progress bar fill.
- **Milestones**: badges for alcohol-free streaks, money saved, weekly goals met, workout count, week streaks and benchmarks, with a pop-up when you earn one.
- **Alcohol & training insights** (Progress tab, preview on Alcohol): compares how often you train, lift strength, metcon scores, effort and weekly workouts after drinking vs. after alcohol-free days. Each insight appears once there's enough data.
- **History**: a calendar heat map of the days you trained, a 6-month overview, a weekly streak, and every workout with Repeat / Edit / Delete.
- **Progress**: per-exercise charts (estimated 1-rep max, heaviest set, volume, reps, hold time, distance, duration, pace), personal records, and workouts per week.
- **Alcohol**: a heat-map calendar (green = alcohol-free, yellow → red = more drinks), days since your last drink, your longest alcohol-free run, and **money saved** compared with your previous average spending.
- **Settings**: lb/kg units, plus export/import backup and data reset.

## Design

Light "soft UI" by default, with a **Light / Dark / System** switch in Settings. Each area has its own color: blue for training, coral for workouts in progress, mint for alcohol tracking and amber for money. The Train tab is a bento-style dashboard with a week strip, today's workout, activity rings (workouts, alcohol-free days, savings goal), your streak and latest PR. Confetti marks PRs and milestones.

Font: [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans), bundled in `fonts/` under the SIL Open Font License (`fonts/OFL.txt`) so it works offline. The app icon source is `icons/icon.svg`.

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
