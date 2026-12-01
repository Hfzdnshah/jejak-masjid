# Jejak Masjid

**Web app:** https://hfzdnshah.github.io/jejak-masjid/ (open in Safari on iPhone, then Share → Add to Home Screen).
Every push to `main` rebuilds and republishes it (see `.github/workflows/deploy.yml`).

Find masjids near you, check in, and collect stamps in your masjid passport.

## Screens
1. **Peta (Map)**: masjids and suraus near you (green = not yet visited, gold = collected), next prayer time, tap a pin to Navigate or Check in.
2. **Check in**: pick the prayer, snap an optional photo, tag what it was like (parking, wudhu area, women's section…), add a private note.
3. **Pasport**: stats (masjids, states, Jumaat), the 16 states and territories filling in, and your stamp grid with a Share button.
4. **Ramadan mode** (from the Pasport tab): 30-night terawih grid with a countdown. Check in with "Terawih" and that night fills in with the masjid name.
5. **Add a masjid**: long-press anywhere on the map to add a missing masjid or surau, then check in straight away.
6. **Today's prayer times**: tap the green banner on the map to see all six times for today.
7. **Search and filters**: search by name; filter by Not collected yet, Masjid or Surau.
8. **Kiblat**: a live compass that turns with your phone and tells you when you're facing the Qibla.
9. **Masjid page**: tap a masjid's name or a stamp to see every visit there, with notes and photos.
10. **Lencana (badges)**: 9 badges with progress bars, e.g. Pejuang Subuh (Subuh 7 times) and Satu Malaysia (all 16 states).
11. **Photo to claim**: a stamp can only be claimed with a photo of the masjid (or anything that shows it: dome, signboard, mimbar). Camera or gallery, cropped square, saved permanently in the app's own folder.
12. **Wall**: each user's own photo wall with their name, counts and a 3-column grid. Tap a photo for the full view, caption, Kongsi (shares the image) and Padam.
13. **Komuniti** (Supabase): sign in with email + password (no emails sent when "Confirm email" is off in Supabase), pick a username, and accept the community rules. Shared photos upload in the background (and retry when offline). There's a feed (Semua / Ikutan), public profiles with Ikut (follow), photos from other jemaah on each masjid page, and Report / Block on every post.
14. **Unique stamps**: every masjid has its own stamp design, generated from its id (shape, ink colour, border, dome style, minarets, crescent, pattern, serial number), so it is the same for every user and different from other masjids. Jumaat, Subuh and Terawih check-ins give special editions (gold, dawn and night colours). After each check-in a reveal screen "stamps" it onto the page. See `src/lib/stampDesign.ts` and `src/components/Stamp.tsx`.
15. **Explore (Teroka)**: a VSCO-style discovery tab: white page, light type, search, states as quiet text tabs, "Most visited this week", and a two-column grid of community photos at their natural shape. Photos are no longer cropped square, and their size is stored (`photo_w`, `photo_h`).
16. **Stamp colours by time of check-in**: dawn violet, morning blue, midday yellow-orange, afternoon orange, dusk magenta, night gold on navy. The shape stays unique to each masjid. Jumaat adds a gold ring, Terawih adds stars.
17. **Visit record** on each masjid page: number of visits, first and last visit, a time-of-day bar, "you usually come…", visits by prayer, and a stamp book with every visit's stamp. The reveal says "Visit no. N to this masjid".
18. **Global**: check-ins store the country; Passport counts countries (Malaysian states shown only if you've visited Malaysia); Explore filters by country; badges "Masjid hunter" (3 countries) and "Around the world" (10). Prayer times use each country's standard method (JAKIM-tuned for Malaysia, Diyanet for Türkiye, Umm al-Qura for Saudi Arabia, and so on). Ramadan mode appears only from a month before Ramadan until just after Raya.
19. **MasyaAllah ✨ reactions** on community posts: tap the button or double-tap the photo.

## Community backend (Supabase)
Already set up: project **jejak-masjid** (Singapore), tables, security rules and the `wall` photo bucket. `supabase/schema.sql` is the record of what was applied. The app reads its keys from `.env` (already filled in; the publishable key is safe to ship in an app).

**3 things only you can do in the Supabase dashboard (supabase.com/dashboard → jejak-masjid):**
1. **Sign-in works by email link** (already set up): the app sends a link; opening it on the phone opens the app signed in. `exp://**` and `jejakmasjid://**` are allowed under Authentication → URL Configuration. Supabase only lets you edit email templates after setting up custom SMTP (step 3). Once you have, you can also send a 6-digit code (the app already has a "Got a code?" box): Authentication → Emails → Magic link or OTP, body:
   ```html
   <h2>Kod log masuk Jejak Masjid</h2>
   <p>Masukkan kod ini dalam app: <strong>{{ .Token }}</strong></p>
   <p>Kod ini tamat dalam 1 jam. Abaikan e-mel ini jika anda tidak meminta kod.</p>
   ```
2. **Your contact email**: put it in `.env` as `EXPO_PUBLIC_CONTACT_EMAIL`. Apple requires community apps to show one.
3. **Before launch, custom SMTP**: Authentication → Emails → SMTP Settings (e.g. Resend or Brevo, both have free tiers). Supabase's built-in email is only for testing and sends very few emails per hour.

**Moderating (Apple requires a response to reports within 24 hours):** SQL Editor →
```sql
select r.created_at, r.reason, c.id, c.caption, c.photo_path, p.username
from reports r join checkins c on c.id = r.checkin_id join profiles p on p.id = c.user_id
order by r.created_at desc;
```
Remove a post: `delete from checkins where id = '…';` · Ban a user: Authentication → Users → delete. A post is hidden automatically after 3 different people report it.

When submitting to Apple, give App Review a test email they can sign in with (App Store Connect → App Review Information).

## Language
English by default. Wall tab → **Language · Bahasa** switches the whole app to Bahasa Melayu (saved on the phone). Every phrase is an `[English, Malay]` pair in `src/lib/i18n.tsx` (the `T` dictionary); `<Bi t={T.something} />` shows it in the current language, and `tr()` does the same for alerts and placeholders.

## Run it on your iPhone (from Windows)
1. Install Node.js LTS from nodejs.org.
2. Unzip this folder and double-click **`Mula Jejak Masjid.bat`**. It installs everything the first time and shows the QR code. (Or in PowerShell run the commands below; the included `.npmrc` avoids a harmless peer-dependency error.)
   ```
   npm install
   npx expo start
   ```
3. Install **Expo Go** on your iPhone and scan the QR code shown in PowerShell (use the iPhone Camera app).
   Your phone and PC must be on the same Wi-Fi. If they can't connect, run `npx expo start --tunnel`.

## Build for the App Store (no Mac needed)
You need an Apple Developer account (USD 99/year).
```
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform ios
npx eas-cli@latest submit --platform ios
```
Change `com.yourname.jejakmasjid` in `app.json` to your own bundle ID first.

## Before launch
- **Prayer times**: calculated offline, tuned to JAKIM e-Solat (Subuh 18°, +1 minute on every prayer). Checked for KL, Kota Bharu and Johor Bahru: within 1 minute, except Isyak in Kelantan which is a few minutes later than JAKIM.
- **Ramadan date**: set to the expected 1 Ramadan, 8 February 2027, in `src/lib/ramadan.ts`. Update it after the official announcement and push it with `npx eas-cli@latest update` (no new App Store build needed).
- **Masjid data**: free from OpenStreetMap. Missing ones can be added by long-pressing the map (saved on the phone only in v1).
- **Tags and added masjids** stay on the user's phone in v1. Sharing them between users needs a small backend (v2).
- **Pro unlock**: Ramadan mode is free for now. To charge a one-time price, create an in-app purchase in App Store Connect and add `expo-iap`; this needs your Apple Developer account and a development build (not Expo Go).

## Project layout
```
src/app/(tabs)/index.tsx     Map screen
src/app/(tabs)/passport.tsx  Passport screen
src/app/checkin/[id].tsx     Check-in modal
src/lib/masjids.ts           OpenStreetMap masjid search
src/lib/prayer.ts            Prayer time calculation
src/app/ramadan.tsx          Ramadan mode
src/app/qibla.tsx            Qibla compass
src/app/masjid/[id].tsx      Masjid page with your visit history
src/lib/badges.ts            Badge rules
src/app/(tabs)/wall.tsx      The user's photo wall
src/app/photo/[id].tsx       One wall post
src/lib/photos.ts            Saves photos permanently on the phone
src/app/(tabs)/komuniti.tsx  Community feed
src/app/login.tsx            Email code sign-in, username, community rules
src/app/user/[id].tsx        Someone's public wall: follow, block
src/app/post/[id].tsx        One community post
src/lib/supabase.ts          Supabase client
src/lib/auth.tsx             Sign-in state
src/lib/cloud.ts             Upload, feed, follow, report, block
src/lib/sync.tsx             Background upload with retry
src/lib/moderation.ts        Caption filter, report reasons
supabase/schema.sql          Database, security rules, storage
src/lib/i18n.tsx             All English/Malay text and the Bi component
src/app/(tabs)/explore.tsx   Explore (VSCO-style discovery)
src/app/stamp/[id].tsx       Stamp reveal after check-in
src/lib/stampDesign.ts       Unique stamp generator
src/components/Stamp.tsx     Draws a stamp
src/lib/states.ts            States and spelling clean-up
src/lib/countries.ts         Flags and country lists
src/components/VisitRecord.tsx  Visit record and stamp book
src/app/add-masjid.tsx       Add a missing masjid
src/lib/ramadan.ts           Ramadan dates and night logic
src/lib/store.tsx            App state + saving to the phone
```

---

## App Store listing

**Title (30 max):** Jejak Masjid: Masjid Passport

*(The listing below was written for Malaysia; now that the app is global, consider a subtitle like "Hunt masjids around the world".)*

**Subtitle (30 max):** Find masjids, collect stamps

**Keywords (100 max):**
surau,mosque,solat,prayer times,waktu solat,terawih,jumaat,musafir,ramadan,malaysia,travel

**Promotional text:**
Ramadan is coming. Track every masjid you visit for terawih and build your own masjid journal.

**Description:**
Every masjid has a story. Jejak Masjid helps you find them, remember them, and collect them.

Find a masjid nearby
• See masjids and suraus around you on the map
• Next prayer time always at the top
• Practical info that matters: parking, wudhu area, women's section, clean toilets, open outside prayer times

Check in and collect
• Collect a stamp each time you visit a new masjid
• Add a photo and a private note
• Log Subuh to Isyak, Jumaat and Terawih

Your masjid passport
• Watch all 16 states and territories fill in
• See how many masjids you've visited
• Ramadan mode: track terawih night by night

Made for musafir
Driving balik kampung? Find a masjid near your exit with parking and clean toilets, without guessing.

Private by default
Your passport stays on your phone. Share only if you want to.

**Screenshot captions:**
1. Find masjids near you, anywhere in Malaysia
2. Know the next prayer time at a glance
3. Check in and collect your stamp
4. Watch your masjid passport fill up
5. Terawih at a different masjid every night
