# South Melbourne Beach Volley

Rates how worth it beach volleyball at South Melbourne Beach will be, hour by hour, 0–10, from the ECMWF 51-member ensemble (via [Open-Meteo](https://open-meteo.com), free for non-commercial use). Sends a push notification when a weekend session is forecast to be Epic.

- `index.html`: the forecast page (timeline, best windows, weekend buckets, past weekends). It saves the last forecast in the browser. A return visit shows that copy straight away while a fresh one loads, and the saved copy stays up if Open-Meteo can't be reached.
- `scoring.js`: settings and scoring shared by the page and the alerts. Tune thresholds here, then bump the `?v=` on its `<script>` tag in `index.html` so browsers don't keep a stale cached copy.
- `share.js`: "Share card" image and video (1080×1350, Blumen styling) for weekend cards, best windows and past weekends. The background draws that session's weather: wind streamlines in the real direction (density and smoothness from wind speed, turbulence and gust streaks from gustiness), a sun glow from UV and heat, and rain streaks. Behind it sits a faint map of the shoreline (Port Melbourne to St Kilda, main piers, the courts), from OpenStreetMap (© OpenStreetMap contributors, ODbL), so the wind reads onshore or offshore. The video animates the wind as drifting particles and encodes a 6-second MP4 in the browser: H.264 High profile, exactly 30 fps, 10 Mbps, standard fast-start MP4 (WebCodecs + the vendored `assets/vendor/mp4-muxer-5.2.2.js`, MIT), falling back to real-time MediaRecorder where WebCodecs isn't available. Blumen's mark is `assets/blumen-mark.png`.
- `scripts/alert.js`: checks the weekend buckets and sends notifications through [ntfy](https://ntfy.sh).
- `.github/workflows/alerts.yml`: runs the alert check twice a day (about 8am and 8pm Melbourne time).
- `alert-state.json`: written by the workflow so it only notifies on changes. Don't edit by hand.

## Setup

1. **Host the page.** Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`. The page appears at `https://jjdunlop.github.io/beach_volleyball_weather/`.
2. **Get the ntfy app** (iOS or Android) and subscribe to a topic name nobody will guess, e.g. `smb-volley-7f3k9q`. Anyone who knows the topic name can read it, so share it with friends who want the alerts and nobody else.
3. **Add the topic as a secret.** Settings → Secrets and variables → Actions → *New repository secret*: name `NTFY_TOPIC`, value your topic name.
4. **Optional: make notifications open the page.** Same screen, *Variables* tab → `PAGE_URL` = the Pages URL from step 1.
5. **Test it.** Actions → *Epic alerts* → *Run workflow* (leave "Send a test notification" ticked). Your phone should get the current weekend outlook within a minute.

## How the rating works

All in `scoring.js`.

- **Location:** the ~25 km model grid puts the beach between a bay cell (38.0°S 145.0°E) and a land cell (37.75°S 145.0°E). Both are fetched and blended by direction: wind off the bay uses the bay cell, wind off the city the land cell, side-on a mix. Temperature and feels-like use the land cell only: the bay cell sits over cool water mid-bay and reads several degrees colder than the beach.
- **Wind** sets the ceiling: up to 8 km/h (10 m model wind, adjusted for direction) is 10, 14 km/h is 7.5, 25 km/h is 2. The beach faces 209° (SSW; shoreline runs 299°/119°). On top of the blend, offshore NNE wind gets local shelter from the buildings and trees along Beaconsfield Parade: 15% off in light wind, fading to 5% by 25 km/h, and offshore winds get at least the WMO-typical gustiness for their exposure (gust factor 1.38 onshore up to ~1.6 offshore), since the model grid can't see that turbulence.
- **Gustiness** (gusts above the average wind) costs extra: steady wind can be played around, sudden changes can't. Model gusts are reduced by 5 km/h first, because ECMWF over-forecasts gusts by about 1.5 m/s on average (SMHI verification).
- **Feels-like temperature** (includes sun, wind and humidity) outside 16–32°C, **rain**, and **wet sand** from rain in the previous 12 hours scale the rating down.
- **Storms:** lightning isn't in the ensemble data, so an hour counts as stormy for a run when the air is unstable (CAPE ≥ 400 J/kg, the more unstable of the bay and land cells) and it's producing showers (≥ 0.3 mm). Stormy hours are ×0.2; storm risk is the share of runs that are stormy.
- **Holding up:** an hour can't score above the average of itself and its neighbours (forecast timing is often out by an hour), and a bucket is 75% its average hour + 25% its worst hour.
- **Data alignment:** Open-Meteo wind and temperature are instantaneous at each hour mark, while gusts and precipitation cover the preceding hour, so the hour h→h+1 averages the marks at h and h+1 and uses the gust and rain stamped at h+1.

## What triggers a notification

- A weekend bucket (Fri night, Sat midday, Sat arvo, Sun midday, Sun arvo) up to 5 days ahead turns **Epic**: median rating ≥ 8.5 and the lower quartile of ensemble members ≥ 7, so most members agree.
- A bucket that was Epic drops out.
- Friday morning: a summary of all five buckets (set `FRIDAY_SUMMARY: "false"` in the workflow env to turn off).

GitHub may start scheduled runs 10–30 minutes late. The state file is committed at least weekly, which keeps the schedule from being paused for inactivity.

## Running the alert check locally

```sh
NTFY_TOPIC=your-topic node scripts/alert.js            # real run
TEST_NOTIFY=1 node scripts/alert.js                     # print/send the current outlook
```

Without `NTFY_TOPIC` the script only prints what it would send.
