import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

/**
 * The app shows one language at a time: English by default, Bahasa Melayu
 * when the user switches. Every phrase is a pair: [English, Malay].
 */
export type Pair = readonly [en: string, ms: string];
export type Lang = 'en' | 'ms';

const LANG_KEY = 'jm.lang.v1';
let current: Lang = 'en'; // read by tr() for alerts, placeholders and shared text

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then((v) => {
      if (v === 'ms' || v === 'en') { current = v; setLangState(v); }
    }).catch(() => {});
  }, []);
  const setLang = (l: Lang) => {
    current = l;
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
  };
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

/** Call in any screen that uses tr() outside <Bi>, so it redraws when the language changes. */
export const useLang = () => useContext(LangContext);

/** The phrase in the current language. */
export const tr = (p: Pair) => (current === 'ms' ? p[1] : p[0]);
// Older names, kept so call sites read naturally.
export const line = tr;
export const lines = tr;

/** A phrase in the current language, drawn as text. (Name kept from the bilingual version.) */
export function Bi({
  t,
  style,
  center,
  numberOfLines,
  containerStyle,
}: {
  t: Pair;
  style?: StyleProp<TextStyle>;
  msStyle?: StyleProp<TextStyle>; // no longer used
  center?: boolean;
  numberOfLines?: number;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const { lang } = useLang();
  const text = <Text style={[style, center && { textAlign: 'center' }]} numberOfLines={numberOfLines}>{lang === 'ms' ? t[1] : t[0]}</Text>;
  return containerStyle || center ? <View style={[center && { alignItems: 'center' }, containerStyle]}>{text}</View> : text;
}

/** "today", "3 days ago", "2 months ago"… */
export function ago(iso: string, now = new Date()): Pair {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return T.today;
  if (days === 1) return T.yesterday;
  if (days < 14) return fmt(T.daysAgo, { n: days });
  if (days < 60) return fmt(T.weeksAgo, { n: Math.floor(days / 7) });
  if (days < 730) return fmt(T.monthsAgo, { n: Math.floor(days / 30) });
  return fmt(T.yearsAgo, { n: Math.floor(days / 365) });
}

/** Fill {n}-style placeholders in both languages. */
export function fmt(p: Pair, vars: Record<string, string | number>): Pair {
  const f = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return [f(p[0]), f(p[1])];
}

export const T = {
  // tabs & titles
  map: ['Map', 'Peta'],
  community: ['Community', 'Komuniti'],
  wall: ['Wall', 'Wall'],
  language: ['Language', 'Bahasa'],
  passport: ['Passport', 'Pasport'],
  checkIn: ['Check in', 'Daftar masuk'],
  addMasjid: ['Add a masjid', 'Tambah masjid'],
  signIn: ['Sign in', 'Log masuk'],
  post: ['Post', 'Hantaran'],
  qibla: ['Qibla', 'Kiblat'],
  ramadan: ['Ramadan', 'Ramadan'],

  // landing
  landingTagline: ['Hunt masjids around the world', 'Jejaki masjid di seluruh dunia'],
  landingEnter: ['Enter', 'Masuk'],
  landingMap: ['Map', 'Peta'],
  landingPassport: ['Passport', 'Pasport'],

  // map
  next: ['Next prayer', 'Solat seterusnya'],
  todayTimes: ["Today's times", 'Waktu hari ini'],
  close: ['Close', 'Tutup'],
  searchMasjid: ['Search masjids', 'Cari masjid'],
  all: ['All', 'Semua'],
  notCollected: ['Not collected', 'Belum dikumpul'],
  masjid: ['Masjid', 'Masjid'],
  surau: ['Surau', 'Surau'],
  searchHere: ['Search here', 'Cari di sini'],
  loadFailed: ["Couldn't load masjids. Tap Search here to try again.", 'Gagal memuatkan masjid. Tekan Cari di sini untuk cuba lagi.'],
  collected: ['Collected', 'Dikumpul'],
  navigate: ['Navigate', 'Navigasi'],
  missingHint: ['Masjid missing? Long-press the map to add it.', 'Masjid tiada? Tekan lama pada peta untuk menambahnya.'],

  // check-in
  photoToClaim: ['Photo to claim the stamp', 'Gambar untuk claim cop'],
  photoHelp: [
    'Snap the masjid, or anything that shows it: the dome, its signboard, the mimbar, the view from the saf. It goes on your wall.',
    'Snap masjid, atau apa sahaja yang menggambarkannya: kubah, papan tanda, mimbar, pemandangan dari saf. Ia akan masuk ke wall anda.',
  ],
  takePhoto: ['Take photo', 'Snap gambar'],
  gallery: ['Gallery', 'Galeri'],
  retake: ['Retake', 'Snap semula'],
  chooseAnother: ['Choose another', 'Pilih lain'],
  prayer: ['Prayer', 'Solat'],
  whatLike: ['What was it like?', 'Bagaimana keadaannya?'],
  caption: ['Caption (optional)', 'Kapsyen (pilihan)'],
  captionPh: ['Beautiful dome, quiet at Asar…', 'Kubah cantik, tenang waktu Asar…'],
  shareTitle: ['Share to Community', 'Kongsi ke Komuniti'],
  shareSub: ['Other jemaah can see this photo on your wall and on the masjid page.', 'Jemaah lain boleh lihat gambar ini di wall anda dan halaman masjid.'],
  wallOnly: ['This photo stays on your wall only. Sign in to share it with the community.', 'Gambar ini kekal di wall anda sahaja. Log masuk untuk kongsi dengan komuniti.'],
  saving: ['Saving…', 'Menyimpan…'],
  photoFirst: ['Take a photo first to claim', 'Snap gambar dulu untuk claim'],
  claimShare: ['Claim stamp & share', 'Claim cop & kongsi'],
  claimWall: ['Claim stamp & post to wall', 'Claim cop & post ke wall'],
  cameraOff: ['Camera not allowed', 'Kamera tidak dibenarkan'],
  cameraOffMsg: ['Choose from your gallery, or allow the camera in Settings.', 'Pilih dari galeri, atau benarkan kamera di Settings.'],
  photoSaveFail: ["Couldn't save the photo", 'Gambar tak dapat disimpan'],
  photoSaveFailMsg: ['Please take the photo again.', 'Sila snap gambar sekali lagi.'],
  editCaption: ['Change your caption', 'Ubah kapsyen anda'],

  // add masjid
  addHelp: ["Can't find it on the map? Add it here, right where you long-pressed.", 'Tiada dalam peta? Tambah di sini, tepat di tempat anda tekan lama.'],
  name: ['Name', 'Nama'],
  namePh: ['e.g. Surau Al-Hidayah, Taman Connaught', 'cth. Surau Al-Hidayah, Taman Connaught'],
  type: ['Type', 'Jenis'],
  addAndCheckIn: ['Add and check in', 'Tambah dan daftar masuk'],

  // stamp reveal
  newStamp: ['New stamp!', 'Cop baharu!'],
  stampAgain: ['Stamp added', 'Cop ditambah'],
  stampUnique: ['Every masjid has its own stamp design. Collect them all.', 'Setiap masjid ada reka bentuk cop tersendiri. Kumpul semuanya.'],
  newEdition: ['You unlocked a special edition', 'Anda membuka edisi istimewa'],
  photoOnWall: ['Your photo is on your wall.', 'Gambar anda ada di wall anda.'],
  viewPassport: ['View passport', 'Lihat pasport'],
  done: ['Done', 'Selesai'],
  stampsHere: ['My stamps here', 'Cop saya di sini'],
  visitNth: ['Visit no. {n} to this masjid', 'Lawatan ke-{n} ke masjid ini'],
  slotStamp: ['{s} stamp', 'Cop {s}'],

  countries: ['Countries', 'Negara'],
  malaysiaStates: ['States in Malaysia', 'Negeri di Malaysia'],
  noCountries: ['Your first check-in adds a country here.', 'Daftar masuk pertama anda akan menambah negara di sini.'],
  shareMsgGlobal: ['My Jejak Masjid passport: {n} masjids in {c} countries 🕌', 'Pasport Jejak Masjid saya: {n} masjid di {c} negara 🕌'],
  masyaallah: ['MasyaAllah', 'MasyaAllah'],
  masyaallahCount: ['{n} MasyaAllah', '{n} MasyaAllah'],

  // visit record
  visitRecord: ['Your visit record', 'Rekod lawatan anda'],
  visitsWord: ['visits', 'lawatan'],
  visitWord: ['visit', 'lawatan'],
  firstVisit: ['First visit', 'Lawatan pertama'],
  lastVisit: ['Last visit', 'Lawatan terakhir'],
  usuallyAt: ['You usually come in the {s}', 'Anda biasanya datang waktu {s}'],
  byTime: ['By time of day', 'Mengikut waktu'],
  byPrayer: ['By prayer', 'Mengikut solat'],
  stampBook: ['Stamp book', 'Buku cop'],
  stampBookSub: ['One stamp for every visit, coloured by the time you came.', 'Satu cop untuk setiap lawatan, berwarna mengikut waktu anda datang.'],
  today: ['today', 'hari ini'],
  yesterday: ['yesterday', 'semalam'],
  daysAgo: ['{n} days ago', '{n} hari lalu'],
  weeksAgo: ['{n} weeks ago', '{n} minggu lalu'],
  monthsAgo: ['{n} months ago', '{n} bulan lalu'],
  yearsAgo: ['{n} years ago', '{n} tahun lalu'],

  // explore
  explore: ['Explore', 'Teroka'],
  exploreTitle: ['Explore', 'Teroka'],
  exploreSub: ['Masjid photos taken by jemaah around the world', 'Gambar masjid oleh jemaah di seluruh dunia'],
  exploreSearch: ['Search by masjid name', 'Cari nama masjid'],
  featured: ['Most photos this week', 'Paling banyak gambar minggu ini'],
  photosCount: ['{n} photos', '{n} gambar'],
  latest: ['Latest', 'Terkini'],
  nothingHere: ['Nothing here yet', 'Belum ada apa-apa'],
  nothingHereMsg: ['Try another place or search, or be the first to post a photo here.', 'Cuba tempat atau carian lain, atau jadi yang pertama kongsi gambar di sini.'],

  // passport
  ramadanMode: ['Ramadan mode', 'Mod Ramadan'],
  trackTerawih: ['Track terawih night by night', 'Jejak terawih malam demi malam'],
  terawihCount: ['{n} terawih check-ins', '{n} daftar masuk terawih'],
  badges: ['Badges', 'Lencana'],
  states: ['States', 'Negeri'],
  myStamps: ['My stamps', 'Cop saya'],
  share: ['Share', 'Kongsi'],
  noStamps: ['No stamps yet. Find a masjid on the map and check in to collect your first one.', 'Belum ada cop. Cari masjid di peta dan daftar masuk untuk kumpul cop pertama.'],
  masjids: ['Masjids', 'Masjid'],
  fridays: ['Fridays', 'Jumaat'],
  shareMsg: ['My Jejak Masjid passport: {n} masjids across {s} states 🕌', 'Pasport Jejak Masjid saya: {n} masjid di {s} negeri 🕌'],

  // wall
  musafir: ['Traveller', 'Musafir'],
  yourName: ['Your name', 'Nama anda'],
  save: ['Save', 'Simpan'],
  photos: ['Photos', 'Gambar'],
  pendingUpload: ['{n} photos waiting for internet to share.', '{n} gambar menunggu internet untuk dikongsi.'],
  sharedShow: ['Shared photos appear in Community.', 'Gambar yang dikongsi muncul di Komuniti.'],
  myPublicWall: ['My public wall', 'Wall awam saya'],
  signOut: ['Sign out', 'Log keluar'],
  localOnly: ['This wall is only on your phone. Sign in to share with other jemaah.', 'Wall ini hanya di telefon anda. Log masuk untuk kongsi dengan jemaah lain.'],
  reportProblem: ['Report a problem: {e}', 'Laporkan masalah: {e}'],
  wallEmpty: ['Your wall is empty', 'Wall anda masih kosong'],
  wallEmptyMsg: ['Claim your first stamp by taking a photo of a masjid. Every photo shows up here.', 'Claim cop pertama dengan snap gambar masjid. Setiap gambar akan muncul di sini.'],
  findNearby: ['Find masjids nearby', 'Cari masjid berdekatan'],

  // photo / post
  deleted: ['This post has been deleted.', 'Hantaran ini telah dipadam.'],
  deletePostQ: ['Delete this post?', 'Padam hantaran ini?'],
  deletePostMsg: ['The photo and this check-in will be removed. Your stamp stays if you have other visits to this masjid.', 'Gambar dan daftar masuk ini akan dibuang. Cop kekal jika anda ada lawatan lain ke masjid ini.'],
  cancel: ['Cancel', 'Batal'],
  delete: ['Delete', 'Padam'],
  deleteFail: ["Couldn't delete from Community", 'Tidak dapat padam dari Komuniti'],
  checkInternet: ['Check your internet connection and try again.', 'Semak sambungan internet dan cuba lagi.'],

  // community
  notConnected: ['Community not connected yet', 'Komuniti belum disambung'],
  notConnectedMsg: ['Fill in the .env file with your Supabase URL and key, then restart the app.', 'Isi fail .env dengan URL dan kunci Supabase, kemudian mulakan semula app.'],
  seeOthers: ["See other jemaah's walls", 'Lihat wall jemaah lain'],
  seeOthersMsg: ['Sign in to see masjid photos from around the world and share your own.', 'Log masuk untuk lihat gambar masjid dari seluruh dunia dan kongsi gambar anda.'],
  following: ['Following', 'Ikutan'],
  error: ['Error', 'Ralat'],
  loadError: ["Couldn't load. Check your internet connection.", 'Tidak dapat memuatkan. Semak sambungan internet.'],
  noFollowing: ["You're not following anyone yet", 'Belum ikut sesiapa'],
  noFollowingMsg: ["Tap a name on a post to see their wall and follow them.", 'Tekan nama jemaah pada hantaran untuk lihat wall mereka dan ikut.'],
  noPosts: ['No posts yet', 'Belum ada hantaran'],
  noPostsMsg: ['Be the first: claim a masjid stamp with a photo.', 'Jadilah yang pertama: claim cop masjid dengan gambar.'],

  // post menu
  yourPost: ['Your post', 'Hantaran anda'],
  deleteFromCommunity: ['Delete from Community', 'Padam dari Komuniti'],
  thisPost: ['This post', 'Hantaran ini'],
  reportPost: ['Report post', 'Laporkan hantaran'],
  block: ['Block', 'Sekat'],
  blockQ: ['Block {u}?', 'Sekat {u}?'],
  blockMsg: ["You'll no longer see each other's posts. They won't be told.", 'Anda tidak akan nampak hantaran masing-masing lagi. Mereka tidak dimaklumkan.'],
  whyReport: ['Why are you reporting this post?', 'Kenapa anda laporkan hantaran ini?'],
  thanks: ['Thank you', 'Terima kasih'],
  thanksMsg: ["We'll review this report within 24 hours.", 'Kami akan semak laporan ini dalam masa 24 jam.'],
  reportFail: ["Report not sent", 'Laporan tidak dihantar'],
  thisUser: ['this user', 'pengguna ini'],

  // user page
  signInToSee: ["Sign in to see other jemaah's walls.", 'Log masuk untuk lihat wall jemaah.'],
  userNotFound: ['User not found.', 'Pengguna tidak dijumpai.'],
  followers: ['Followers', 'Pengikut'],
  follow: ['Follow', 'Ikut'],
  noPhotosYet: ['No photos yet.', 'Belum ada gambar.'],
  postGone: ['This post is no longer available.', 'Hantaran ini tiada lagi.'],

  // masjid page
  visitedTimes: ['Visited {n}×', 'Dilawati {n}×'],
  notVisited: ['Not visited yet', 'Belum dilawati'],
  checkInAgain: ['Check in again', 'Daftar masuk lagi'],
  communityPhotos: ['{n} photos from jemaah', '{n} gambar jemaah'],
  myVisits: ['My visits', 'Lawatan saya'],
  visitsEmpty: ['Your visits, notes and photos here will show up in this list.', 'Lawatan, nota dan gambar anda di sini akan dipaparkan di senarai ini.'],

  // qibla
  facingQibla: ['Facing the Qibla', 'Menghadap kiblat'],
  qiblaDirection: ['Qibla direction', 'Arah kiblat'],
  fromNorth: ['{d}° from north', '{d}° dari utara'],
  fromKL: ['from KL, location is off', 'dari KL, lokasi dimatikan'],
  noCompass: ['Compass not available on this device. Use the bearing above with a compass.', 'Kompas tiada pada peranti ini. Guna darjah di atas dengan kompas.'],
  startingCompass: ['Starting compass…', 'Memulakan kompas…'],
  youAreFacing: ['You are facing the Qibla.', 'Anda sedang menghadap kiblat.'],
  turnRight: ['Turn right {d}°', 'Pusing ke kanan {d}°'],
  turnLeft: ['Turn left {d}°', 'Pusing ke kiri {d}°'],
  calibrate: ['Compass needs calibrating: move your phone in a figure-8, away from metal and magnets.', 'Kompas perlu ditentukur: gerakkan telefon membentuk angka 8, jauh dari besi dan magnet.'],

  // ramadan
  daysUntil: ['{n} days until the first terawih', '{n} hari lagi ke terawih pertama'],
  ramadanHelp: ['Check in with "Terawih" at any masjid and that night fills in.', 'Daftar masuk dengan "Terawih" di mana-mana masjid dan malam itu akan terisi.'],
  nights: ['Nights', 'Malam'],
  ramadanNote: ['Dates follow the expected start on 8 February 2027 and may shift by a day after the official moon sighting.', 'Tarikh mengikut jangkaan 1 Ramadan pada 8 Februari 2027 dan mungkin berubah sehari selepas rukyah rasmi.'],

  // login
  joinTitle: ['Join the community', 'Sertai komuniti'],
  welcomeBack: ['Sign in', 'Log masuk'],
  password: ['Password', 'Kata laluan'],
  passwordHint: ['At least 8 characters.', 'Sekurang-kurangnya 8 aksara.'],
  createAccount: ['Create account', 'Daftar akaun'],
  haveAccount: ['Already have an account? Sign in', 'Sudah ada akaun? Log masuk'],
  noAccount: ['New here? Create an account', 'Baru di sini? Daftar akaun'],
  wrongPassword: ['Wrong email or password.', 'E-mel atau kata laluan salah.'],
  emailTaken: ['This email already has an account. Sign in instead.', 'E-mel ini sudah ada akaun. Sila log masuk.'],
  confirmEmailOn: ['Account created, but Supabase is still set to confirm emails. Ask the app owner to turn off "Confirm email".', 'Akaun dicipta, tetapi Supabase masih menetapkan pengesahan e-mel. Minta pemilik app matikan "Confirm email".'],
  tooMany: ['Too many tries. Wait a minute and try again.', 'Terlalu banyak cubaan. Tunggu seminit dan cuba lagi.'],
  joinSub: ["Share masjid photos, follow friends and see other jemaah's walls.", 'Kongsi gambar masjid, ikut rakan dan lihat wall jemaah lain.'],
  email: ['Email', 'E-mel'],
  sendCode: ['Send code', 'Hantar kod'],
  enterCode: ['Enter the code', 'Masukkan kod'],
  checkEmail: ['Check your email', 'Semak e-mel anda'],
  linkSent: ['We sent a sign-in link to {e}. Open it on this phone and tap Sign in: the app opens already signed in. Check your spam folder if it is not there.', 'Kami hantar pautan log masuk ke {e}. Buka di telefon ini dan tekan Sign in: app akan terbuka dan anda sudah log masuk. Semak folder spam jika tiada.'],
  haveCode: ['Got a 6-digit code instead? Enter it here', 'Dapat kod 6 digit? Masukkan di sini'],
  resendLink: ['Send the link again', 'Hantar pautan sekali lagi'],
  signingIn: ['Signing you in…', 'Sedang log masuk…'],
  linkExpired: ['This sign-in link has expired or was already used. Request a new one.', 'Pautan log masuk ini sudah tamat atau telah digunakan. Minta pautan baru.'],
  codeSent: ['We sent a 6-digit code to {e}. Check your spam folder if it is not there.', 'Kami hantar kod 6 digit ke {e}. Semak folder spam jika tiada.'],
  verify: ['Verify', 'Sahkan'],
  newCode: ['Send a new code', 'Hantar kod baru'],
  changeEmail: ['Change email', 'Tukar e-mel'],
  pickUsername: ['Pick a username', 'Pilih username'],
  usernameSub: ['This is the name other jemaah see on your wall.', 'Ini nama yang jemaah lain nampak di wall anda.'],
  username: ['Username', 'Username'],
  usernameHint: ['3 to 20 characters: lowercase letters, numbers, dots or underscores.', '3 hingga 20 aksara: huruf kecil, nombor, titik atau garis bawah.'],
  displayName: ['Display name (optional)', 'Nama paparan (pilihan)'],
  rulesTitle: ['Community rules', 'Peraturan komuniti'],
  rule1: ['Share photos of masjids and suraus only: buildings, domes, mimbar, signboards.', 'Kongsi gambar masjid dan surau sahaja: bangunan, kubah, mimbar, papan tanda.'],
  rule2: ['Be respectful. Offensive content, hate, spam or ads will be removed.', 'Jaga adab. Kandungan tidak sopan, kebencian, spam atau iklan akan dibuang.'],
  rule3: ['Do not photograph people praying, or anyone without their permission.', 'Jangan ambil gambar jemaah yang sedang solat atau orang lain tanpa izin.'],
  rule4: ['Reported posts are reviewed within 24 hours. Accounts that break the rules are closed.', 'Hantaran yang dilaporkan disemak dalam 24 jam. Akaun yang melanggar peraturan akan ditutup.'],
  contactUs: ['Contact us: {e}', 'Hubungi kami: {e}'],
  agree: ['I agree to the community rules. There is zero tolerance for content that breaks them.', 'Saya bersetuju dengan peraturan komuniti. Tiada toleransi untuk kandungan yang melanggarnya.'],
  start: ['Start', 'Mula'],
  wrongCode: ['Wrong or expired code. Request a new one.', 'Kod salah atau sudah tamat tempoh. Minta kod baru.'],
  usernameTaken: ['That username is taken.', 'Username ini sudah diambil.'],
  signInFirst: ['Please sign in first.', 'Sila log masuk dulu.'],

  // proximity check-in
  tooFar: ["You're {d} away", 'Anda {d} dari sini'],
  getWithin: ['Get within 150 m of the masjid to claim its stamp.', 'Hampiri masjid dalam 150 m untuk claim cop.'],
  hereClaim: ["You're here. Add a photo to claim the stamp.", 'Anda di sini. Tambah gambar untuk claim cop.'],
  checkingLocation: ['Checking your location…', 'Menyemak lokasi anda…'],
  noLocationClaim: ["Couldn't get your location, so the distance isn't checked.", 'Lokasi anda tidak dapat dikesan, jadi jarak tidak disemak.'],
  testingOn: ['Testing mode: distance check is off', 'Mod ujian: semakan jarak dimatikan'],
  tooFarBtn: ['Get closer to claim', 'Hampiri untuk claim'],

  // nearby radar
  sightings: ['Nearby masjids to collect', 'Masjid berdekatan untuk dikumpul'],
  radarPill: ['{n} nearby', '{n} berdekatan'],

  // xp & ranks
  rank: ['Rank', 'Pangkat'],
  levelN: ['Level {n}', 'Tahap {n}'],
  xpToNext: ['{n} XP to {r}', '{n} XP ke {r}'],
  topRank: ['Highest rank reached', 'Pangkat tertinggi dicapai'],
  xpPlus: ['+{n} XP', '+{n} XP'],
  xpEarned: ['XP earned', 'XP diperoleh'],

  // streaks
  streakDays: ['{n}-day streak', '{n} hari berturut'],
  streakStart: ['Claim a stamp today to start a streak', 'Claim cop hari ini untuk mulakan streak'],
  dayStreak: ['Day streak', 'Streak harian'],
  jumaatStreak: ['Jumaat streak', 'Streak Jumaat'],
  subuhStreak: ['Subuh streak', 'Streak Subuh'],
  bonusToday: ['+{n} XP daily bonus', '+{n} XP bonus harian'],

  // leaderboard
  leaderboard: ['Leaderboard', 'Papan pendahulu'],
  lbMasjids: ['Most masjids', 'Terbanyak masjid'],
  lbStreak: ['Longest streak', 'Streak terpanjang'],
  lbCountries: ['Countries', 'Negara'],
  lbEmpty: ['No rankings yet. Claim a stamp to join.', 'Belum ada ranking. Claim cop untuk sertai.'],
  lbYou: ['You', 'Anda'],
  showAll: ['Show all {n}', 'Tunjuk semua {n}'],
  showLess: ['Show less', 'Tunjuk kurang'],

  // when something goes wrong or is not known
  klTimes: ['Times for Kuala Lumpur. Turn on location for yours.', 'Waktu Kuala Lumpur. Hidupkan lokasi untuk waktu anda.'],
  noMatch: ['No masjid here matches. Clear the search or filter.', 'Tiada masjid sepadan di sini. Kosongkan carian atau penapis.'],
  tryAgain: ['Try again', 'Cuba lagi'],
  stampMissing: ['This stamp is not on this phone.', 'Cop ini tiada di telefon ini.'],
  blockFail: ["Couldn't block this user", 'Tidak dapat menyekat pengguna ini'],
  postOptions: ['Post options', 'Pilihan hantaran'],
  editName: ['Change name', 'Tukar nama'],
  photoOf: ['Photo of {m}', 'Gambar {m}'],
  doubleTap: ['Double-tap the photo to say MasyaAllah', 'Tekan dua kali pada gambar untuk MasyaAllah'],
  blockWho: ['Block {u}', 'Sekat {u}'],
  north: ['N', 'U'],
} as const satisfies Record<string, Pair>;

/** Check-in tags are stored in English; this gives each its Malay line. */
export const TAG_MS: Record<string, string> = {
  Parking: 'Tempat letak kereta',
  'Clean wudhu area': 'Tempat wuduk bersih',
  "Women's section": 'Ruang solat wanita',
  'Clean toilets': 'Tandas bersih',
  'Open outside prayer times': 'Dibuka di luar waktu solat',
  'Wheelchair access': 'Akses kerusi roda',
  'Air-conditioned': 'Berhawa dingin',
  'Near highway exit': 'Dekat susur lebuh raya',
};
export const tagPair = (t: string): Pair => [t, TAG_MS[t] ?? t];
