import { encryptParams, decryptParams } from './crypto.js';

const ENCRYPTION_KEY_BASE64 = (typeof ENCRYPTION_KEY !== 'undefined' ? ENCRYPTION_KEY : '').trim();

const $ = (id) => document.getElementById(id);

const page = $('page');
const hero = $('hero');
const heroSub = $('heroSub');
const aboveHint = $('aboveHint');
const belowHint = $('belowHint');
const mailStage = $('mailStage');
const mailEnvelope = $('mailEnvelope');
const mailLetter = $('mailLetter');
const letterForm = $('letterForm');
const letterRead = $('letterRead');
const readLines = $('readLines');
const tapHint = $('tapHint');
const form = $('msgForm');
const buatBtn = $('buatBtn');
const result = $('result');
const generatedUrl = $('generatedUrl');
const copyBtn = $('copyBtn');

const params = new URLSearchParams(window.location.search);
const hasData = ['from', 'for', 'content'].some((k) => params.has(k));

// Subtitle: split into words for staggered blur-in
function animateSubtitle() {
  const text = heroSub.textContent.trim();
  heroSub.textContent = '';
  text.split(/\s+/).forEach((word, i) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.textContent = word;
    span.style.setProperty('--i', i);
    heroSub.appendChild(span);
    if (i < text.split(/\s+/).length - 1) heroSub.appendChild(document.createTextNode(' '));
  });
}

// Envelope open (shared)
let opened = false;
let onOpened = null;
function openEnvelope() {
  if (opened) return;
  opened = true;
  mailStage.classList.add('is-open');
  page.classList.add('is-open');
  mailEnvelope.setAttribute('aria-expanded', 'true');
  mailLetter.setAttribute('aria-hidden', 'false');
  aboveHint.hidden = true;
  belowHint.hidden = true;
  if (onOpened) onOpened();
}

mailEnvelope.addEventListener('click', openEnvelope);
mailEnvelope.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openEnvelope();
  }
});

// ===== FORM MODE =====
function initForm() {
  hero.hidden = false;
  aboveHint.hidden = true;
  belowHint.hidden = false;
  letterForm.hidden = false;
  letterRead.hidden = true;
  animateSubtitle();

  const inputs = [$('from'), $('for'), $('content')];
  const refresh = () => {
    buatBtn.disabled = !inputs.every((el) => el.value.trim().length > 0);
  };
  inputs.forEach((el) => el.addEventListener('input', refresh));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (buatBtn.disabled) return;
    if (!ENCRYPTION_KEY_BASE64) {
      alert('Encryption key belum diset.');
      return;
    }
    const data = {};
    inputs.forEach((el) => {
      if (el.value.trim()) data[el.name] = el.value.trim();
    });
    try {
      const enc = await encryptParams(data, ENCRYPTION_KEY_BASE64);
      const urlParams = new URLSearchParams(enc);
      generatedUrl.textContent = `${window.location.origin}${window.location.pathname}?${urlParams.toString()}`;
      result.hidden = false;
      copyBtn.textContent = 'Salin';
      copyBtn.classList.remove('copied');
      result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      alert('Enkripsi gagal: ' + err.message);
    }
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(generatedUrl.textContent);
      copyBtn.textContent = 'Tersalin!';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = 'Salin';
        copyBtn.classList.remove('copied');
      }, 2000);
    } catch {
      copyBtn.textContent = 'Gagal';
      setTimeout(() => { copyBtn.textContent = 'Salin'; }, 1500);
    }
  });
}

// ===== DISPLAY MODE =====
async function initDisplay() {
  hero.hidden = true;
  aboveHint.hidden = false;
  belowHint.hidden = true;
  letterForm.hidden = true;
  letterRead.hidden = false;

  let fromVal = '';
  let forVal = '';
  let content = '';
  try {
    const dec = await decryptParams(params, ENCRYPTION_KEY_BASE64);
    fromVal = dec.from || '';
    forVal = dec.for || '';
    content = dec.content || '';
  } catch {
    content = 'Gagal mendekripsi pesan.';
  }

  const steps = [];
  if (fromVal || forVal) {
    steps.push(`Sebuah surat untuk ${forVal || '—'}, dari ${fromVal || '—'}.`);
  }
  const sentences = content
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length) steps.push(...sentences);
  else if (content.trim()) steps.push(content.trim());

  let step = 0;
  let canAdvance = false;

  function showNext() {
    if (step >= steps.length) return;
    const p = document.createElement('p');
    p.className = 'read-line';
    p.textContent = steps[step];
    readLines.appendChild(p);
    requestAnimationFrame(() => p.classList.add('in'));
    step += 1;
    if (step < steps.length) {
      tapHint.hidden = false;
    } else {
      tapHint.hidden = true;
    }
  }

  onOpened = () => {
    setTimeout(() => {
      showNext();
      canAdvance = true;
    }, 700);
  };
  if (opened) onOpened();

  const advance = () => {
    if (!canAdvance || step >= steps.length) return;
    showNext();
  };
  document.addEventListener('click', advance);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') advance();
  });
}

if (hasData) initDisplay();
else initForm();