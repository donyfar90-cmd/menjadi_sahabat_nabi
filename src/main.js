import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { App as CapApp } from '@capacitor/app';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import './style.css';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const FIRST = 14, KEY = 'sahabatNabiku';
const TOTAL = 237;
// [judul, halaman awal] — kisah berakhir tepat sebelum kisah berikutnya
const chapters = [
  ['Pelukan Hangat dari Manusia Terindah', 14], ['Jangan Buat Induk Burung Itu Menangis', 30],
  ['Duka Kecil di Rumah Abu Talhah', 42], ['Saat Sang Nabi Menjadi “Kuda-kudaan” Cucunya', 56],
  ['Kasih Sayang Nabi di Atas Sajadah', 71], ['Usapan Lembut yang Mengubah Kebencian', 83],
  ['Senyuman Nabi dan Unta yang Tak Pernah Lari', 100], ['Hamparan Selendang Cinta Sang Nabi', 116],
  ['Jejak yang Hilang di Sudut Masjid', 131], ['Unais, Anak Kecil yang Tak Pernah Dimarahi', 145],
  ['Nenek Tua Pembersih Masjid Kesayangan Nabi', 159], ['Langkah Lembut Nabi Bahagiakan Hati yang Malu', 172],
  ['Sungguh Aku Kehilangan Julaibib!', 186], ['Cara Anggun Sang Nabi Menolong Sahabatnya', 201],
  ['Hadiah Tersembunyi untuk Sahabat yang Terlambat', 219]
];
const chEnd = i => (chapters[i + 1] ? chapters[i + 1][1] - 1 : TOTAL);
const chapterOf = p => { let k = -1; chapters.forEach((c, i) => { if (p >= c[1]) k = i; }); return k; };
const chapterTitle = p => { const k = chapterOf(p); return k < 0 ? 'Kata Pengantar' : `${k + 1}. ${chapters[k][0]}`; };

const $ = id => document.getElementById(id);
const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d); };

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { saved = {}; }
saved.bookmarks = Array.isArray(saved.bookmarks) ? saved.bookmarks : (saved.bookmark ? [saved.bookmark] : []);
if (saved.v !== 2) { saved.page = FIRST; saved.maxPage = 0; saved.bookmarks = []; saved.v = 2; } // PDF preview lama diganti buku lengkap
saved.maxPage = Number(saved.maxPage || 0);
saved.streak = Number(saved.streak || 0);
delete saved.bookmark;

let pdf = null, docs = [], page = clampPage(saved.page), zoom = 1, currentText = '', task = null, seq = 0, view = 'home';
function clampPage(n) { return Math.min(TOTAL, Math.max(2, Number(n) || FIRST)); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...saved, page })); } catch {} };
const dailyDone = () => saved.doneDate === dayStr();

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- navigasi ---------- */
function setView(name) {
  if (view === 'reader' && name !== 'reader') stopSpeak();
  view = name;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `${name}View`));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('selected', b.dataset.view === name));
  window.scrollTo(0, 0);
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
CapApp.addListener?.('backButton', () => {
  if (view === 'reader') setView('library');
  else if (view !== 'home') setView('home');
  else CapApp.exitApp();
}).catch?.(() => {});

/* ---------- beranda ---------- */
function updateProgress() {
  const pct = Math.min(100, Math.round((Math.max(0, saved.maxPage - FIRST + 1) / (TOTAL - FIRST + 1)) * 100));
  $('progressLabel').textContent = `${pct}%`;
  $('progressBar').style.width = `${pct}%`;
  $('pageLabel').textContent = saved.maxPage ? `Terakhir dibaca: halaman ${page}` : 'Siap memulai kisah pertama';
  $('streakText').textContent = dailyDone() ? `Target hari ini tercapai${saved.streak > 1 ? ` · ${saved.streak} hari beruntun` : ''}`
    : saved.streak && saved.lastDone === yesterday() ? `${saved.streak} hari beruntun, lanjutkan!` : 'Mulai hari ini';
  $('dailyDone').checked = dailyDone();
  const box = $('bookmarkList'), wrap = $('bookmarkSection');
  wrap.hidden = !saved.bookmarks.length;
  box.innerHTML = '';
  [...saved.bookmarks].sort((a, b) => a - b).forEach(p => {
    const b = document.createElement('button');
    b.className = 'chip'; b.textContent = `★ Halaman ${p}`;
    b.onclick = () => openReader(p);
    box.append(b);
  });
}
$('dailyDone').onchange = e => {
  if (e.target.checked && !dailyDone()) {
    saved.prev = { streak: saved.streak, lastDone: saved.lastDone, doneDate: saved.doneDate };
    saved.streak = saved.lastDone === yesterday() ? saved.streak + 1 : 1;
    saved.lastDone = saved.doneDate = dayStr();
  } else if (!e.target.checked && dailyDone() && saved.prev) {
    Object.assign(saved, saved.prev); delete saved.prev;
  }
  save(); updateProgress();
};

/* ---------- daftar kisah ---------- */
function renderChapters(filter = '') {
  const list = $('chapterList'); list.innerHTML = '';
  const q = filter.trim().toLowerCase();
  chapters.forEach((c, i) => {
    if (!c[0].toLowerCase().includes(q)) return;
    const item = document.createElement('button'); item.className = 'chapter-item';
    const done = saved.maxPage >= chEnd(i);
    const num = document.createElement('span'); num.className = 'chapter-num'; num.textContent = String(i + 1).padStart(2, '0');
    const copy = document.createElement('span'); copy.className = 'chapter-copy';
    const b = document.createElement('b'); b.textContent = c[0];
    const s = document.createElement('small'); s.textContent = `Halaman ${c[1]}–${chEnd(i)}${done ? ' · selesai dibaca' : ''}`;
    copy.append(b, s);
    const arrow = document.createElement('span'); arrow.className = 'chapter-arrow'; arrow.textContent = done ? '✓' : '→';
    item.append(num, copy, arrow);
    item.onclick = () => openReader(c[1]);
    list.append(item);
  });
  if (!list.children.length) list.innerHTML = '<p class="empty">Kisah tidak ditemukan.</p>';
}
$('searchInput').oninput = e => renderChapters(e.target.value);

/* ---------- pembaca PDF ---------- */
// Buku dipecah jadi 2 berkas agar bisa diunggah ke GitHub (batas 25 MB per file)
const PARTS = [{ url: '/buku-1.pdf', from: 1, to: 118 }, { url: '/buku-2.pdf', from: 119, to: 237 }];
async function loadPdf() {
  if (pdf) return pdf;
  try {
    docs = await Promise.all(PARTS.map(p => pdfjsLib.getDocument({ url: p.url, disableAutoFetch: true }).promise));
    pdf = { numPages: TOTAL, getPage: n => { const k = PARTS.findIndex(p => n <= p.to); return docs[k].getPage(n - PARTS[k].from + 1); } };
    return pdf;
  } catch (e) { $('pdfLoading').style.display = 'block'; $('pdfLoading').textContent = 'PDF belum dapat dibuka. Pastikan buku-1.pdf dan buku-2.pdf ada di folder www.'; throw e; }
}
function updateBookmarkBtn() {
  const on = saved.bookmarks.includes(page);
  $('bookmarkBtn').textContent = on ? '★' : '☆';
  $('bookmarkBtn').setAttribute('aria-pressed', on);
}
async function renderPage() {
  if (!pdf) return;
  const mine = ++seq; task?.cancel(); if (!auto) stopSpeak();
  $('pageCounter').textContent = `Halaman ${page} / ${pdf.numPages}`;
  $('prevPage').disabled = page <= 2; $('nextPage').disabled = page >= pdf.numPages;
  $('readerTitle').textContent = chapterTitle(page);
  updateBookmarkBtn();
  const p = await pdf.getPage(page);
  if (mine !== seq) return;
  const base = p.getViewport({ scale: 1 }), dpr = window.devicePixelRatio || 1;
  const fit = Math.min((Math.min(window.innerWidth, 760) - 28) / base.width, 1.6);
  const vp = p.getViewport({ scale: fit * zoom });
  const canvas = $('pdfCanvas'), ctx = canvas.getContext('2d');
  canvas.width = vp.width * dpr; canvas.height = vp.height * dpr;
  canvas.style.width = `${vp.width}px`; canvas.style.height = `${vp.height}px`;
  task = p.render({ canvasContext: ctx, viewport: p.getViewport({ scale: fit * zoom * dpr }) });
  try { await task.promise; } catch (e) { if (e?.name === 'RenderingCancelledException') return; throw e; }
  if (mine !== seq) return;
  $('pdfLoading').style.display = 'none';
  $('paperWrap').classList.toggle('zoomed', zoom > 1);
  const tc = await p.getTextContent();
  if (mine !== seq) return;
  const lines = []; let cur = '';
  tc.items.forEach(x => { cur += x.str; if (x.hasEOL) { lines.push(cur.trim()); cur = ''; } });
  if (cur.trim()) lines.push(cur.trim());
  currentText = lines.filter(l => l && !/^(\d+|[ivxlc]+)$/i.test(l)).join(' ');
  saved.maxPage = Math.max(saved.maxPage, page);
  save(); updateProgress(); renderChapters($('searchInput').value);
}
async function openReader(start = FIRST) {
  page = clampPage(start); setView('reader');
    $('pdfLoading').style.display = 'block'; $('pdfLoading').textContent = 'Menyiapkan halaman bacaan…';
  try { await loadPdf(); await renderPage(); } catch (e) { console.error(e); }
}
const go = async d => { const n = page + d; if (n < 2 || n > (pdf?.numPages || TOTAL)) return; page = n; await renderPage(); window.scrollTo(0, 0); };
$('prevPage').onclick = () => go(-1); $('nextPage').onclick = () => go(1);
$('backLibrary').onclick = () => setView('library');
$('continueBtn').onclick = () => openReader(page);
$('readFeature').onclick = () => openReader(FIRST);
$('bookmarkBtn').onclick = () => {
  const i = saved.bookmarks.indexOf(page);
  if (i >= 0) { saved.bookmarks.splice(i, 1); toast('Penanda dihapus'); } else { saved.bookmarks.push(page); toast(`Halaman ${page} ditandai`); }
  save(); updateBookmarkBtn(); updateProgress();
};
$('zoomBtn').onclick = async () => { zoom = zoom >= 2 ? 1 : zoom + .5; $('zoomBtn').textContent = zoom >= 2 ? 'Perkecil' : 'Perbesar'; await renderPage(); };
let tx = 0, ty = 0;
$('paperWrap').addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
$('paperWrap').addEventListener('touchend', e => {
  if (zoom > 1) return;
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.abs(dx) > 60 && Math.abs(dy) < 50) go(dx < 0 ? 1 : -1);
}, { passive: true });
addEventListener('keydown', e => { if (view !== 'reader') return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => view === 'reader' && renderPage(), 250); });

/* ---------- suara pencerita ---------- */
const RATES = [0.75, 0.85, 0.95];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let voices = [];
async function loadVoices() {
  if (voices.length) return;
  try {
    const { voices: v } = await TextToSpeech.getSupportedVoices();
    const good = n => /network|neural|wavenet|studio/i.test(n) ? 1 : 0;
    voices = v.map((x, i) => ({ i, name: x.name || x.voiceURI || `Suara ${i}`, lang: x.lang || '' })).filter(x => /^id/i.test(x.lang)).sort((a, b) => good(b.name) - good(a.name));
  } catch { voices = []; }
}
const curVoice = () => voices.find(v => v.name === saved.voice) || voices[0];
const speakChunk = text => TextToSpeech.speak({ text, lang: 'id-ID', rate: rateOf(), pitch: 0.92, volume: 1, category: 'playback', ...(curVoice() ? { voice: curVoice().i } : {}) });
let narrating = false, auto = false, narId = 0;
const say = t => t.replace(/[\u202A-\u202E]/g, '').replace(/([?.!,]?)\s*ﷺ/g, ' shallallahu alaihi wasallam$1').replace(/\s+/g, ' ');
const rateOf = () => RATES.includes(saved.rate) ? saved.rate : 0.85;
function speakLabel() {
  $('speakBtn').textContent = narrating ? '⏹ Hentikan cerita' : '🔊 Bacakan kisah';
  $('rateBtn').textContent = `Kecepatan ${rateOf().toFixed(2)}×`;
  $('voiceBtn').textContent = voices.length ? `Suara ${voices.indexOf(curVoice()) + 1}/${voices.length}` : 'Pilih suara';
}
function stopSpeak() { narrating = false; narId++; auto = false; TextToSpeech.stop().catch(() => {}); speakLabel(); }
async function narrate() {
  const id = ++narId; narrating = true; speakLabel();
  try {
    while (narrating && id === narId) {
      await loadVoices();
      // dibacakan kalimat demi kalimat dengan jeda napas, agar terasa seperti bercerita
      const chunks = say(currentText).match(/[^.!?…]+[.!?…]*[”"’']*/g) || [];
      for (const c of chunks) {
        if (!narrating || id !== narId) return;
        const t = c.trim(); if (!t) continue;
        await speakChunk(t);
        await sleep(/[?!]["”’']*$/.test(t) ? 600 : /[.…]["”’']*$/.test(t) ? 480 : 220);
      }
      if (!narrating || id !== narId) return;
      const k = chapterOf(page), end = k < 0 ? FIRST - 1 : chEnd(k);
      if (page >= end) { toast('Alhamdulillah, kisah selesai dibacakan 🤍'); break; }
      await sleep(900); if (!narrating || id !== narId) return;
      auto = true; page++; await renderPage(); auto = false;
    }
  } catch (e) {
    if (id === narId) { console.error(e); toast('Suara belum bisa diputar. Pastikan mesin suara Bahasa Indonesia terpasang di HP.'); }
  } finally { if (id === narId) { narrating = false; auto = false; speakLabel(); } }
}
$('speakBtn').onclick = () => { if (narrating) return stopSpeak(); if (!currentText.trim()) return toast('Halaman ini tidak memiliki teks untuk dibacakan.'); narrate(); };
$('rateBtn').onclick = () => { saved.rate = RATES[(RATES.indexOf(rateOf()) + 1) % RATES.length]; save(); speakLabel(); };
$('voiceBtn').onclick = async () => {
  await loadVoices();
  if (!voices.length) return toast('Suara Indonesia belum terpasang. Unduh di Pengaturan > Text-to-speech.');
  stopSpeak();
  saved.voice = voices[(voices.indexOf(curVoice()) + 1) % voices.length].name; save(); speakLabel();
  try { await speakChunk('Assalamu’alaikum, mari kita mulai ceritanya.'); } catch {}
};
speakLabel();

/* ---------- tema ---------- */
function applyTheme(dark) {
  document.body.classList.toggle('dark', dark);
  $('themeBtn').textContent = dark ? '☀' : '☾';
  document.querySelector('meta[name=theme-color]').content = dark ? '#122a27' : '#0c776b';
}
const stored = localStorage.getItem('sahabatDark');
applyTheme(stored === null ? matchMedia('(prefers-color-scheme: dark)').matches : stored === 'true');
$('themeBtn').onclick = () => { const d = !document.body.classList.contains('dark'); applyTheme(d); localStorage.setItem('sahabatDark', d); };

renderChapters(); updateProgress();
