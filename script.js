import { encryptParams, decryptParams } from './crypto.js';

const ENCRYPTION_KEY_BASE64 = (typeof ENCRYPTION_KEY !== 'undefined' ? ENCRYPTION_KEY : '').trim();

const formView = document.getElementById('formView');
const displayView = document.getElementById('displayView');
const form = document.getElementById('msgForm');
const result = document.getElementById('result');
const generatedUrl = document.getElementById('generatedUrl');
const copyBtn = document.getElementById('copyBtn');

const displayFields = [
  { key: 'from', el: document.getElementById('fromVal') },
  { key: 'for', el: document.getElementById('forVal') },
  { key: 'content', el: document.getElementById('contentVal') }
];

const params = new URLSearchParams(window.location.search);
const hasEncryptedData = params.has('from') || params.has('for') || params.has('content');

async function init() {
  if (hasEncryptedData) {
    // Display mode: decrypt each param and show
    formView.hidden = true;
    displayView.hidden = false;
    try {
      const decrypted = await decryptParams(params, ENCRYPTION_KEY_BASE64);
      displayFields.forEach(({ key, el }) => {
        const val = decrypted[key];
        if (val) {
          el.textContent = val;
          el.classList.remove('empty');
        }
      });
    } catch (e) {
      console.error('Decryption failed:', e);
      displayFields.forEach(({ el }) => {
        el.textContent = '❌ Gagal mendekripsi';
        el.classList.remove('empty');
        el.style.color = '#dc2626';
      });
    }
  } else {
    // Form mode
    formView.hidden = false;
    displayView.hidden = true;

    if (!ENCRYPTION_KEY_BASE64 || ENCRYPTION_KEY_BASE64 === '') {
      showKeyWarning();
    }

    form.addEventListener('submit', handleSubmit);
    copyBtn.addEventListener('click', handleCopy);
  }
}

function showKeyWarning() {
  const warning = document.createElement('div');
  warning.className = 'key-warning';
  warning.innerHTML = `
    <strong>⚠️ Encryption key not set</strong><br>
    Set <code>ENCRYPTION_KEY_BASE64</code> in <code>.env</code> or Vercel Environment Variables.
    Generate one with: <code>npm run generate-key</code>
  `;
  formView.prepend(warning);
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!ENCRYPTION_KEY_BASE64 || ENCRYPTION_KEY_BASE64 === '') {
    alert('Encryption key not configured.');
    return;
  }
  const fd = new FormData(form);
  const paramsObj = {};
  fd.forEach((v, k) => { if (v.trim()) paramsObj[k] = v.trim(); });
  if (Object.keys(paramsObj).length === 0) {
    alert('Isi minimal satu field');
    return;
  }
  try {
    const encrypted = await encryptParams(paramsObj, ENCRYPTION_KEY_BASE64);
    const urlParams = new URLSearchParams(encrypted);
    const base = window.location.origin + window.location.pathname;
    const fullUrl = `${base}?${urlParams.toString()}`;
    generatedUrl.textContent = fullUrl;
    result.hidden = false;
    copyBtn.textContent = 'Salin';
    copyBtn.classList.remove('copied');
    generatedUrl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (err) {
    console.error('Encryption failed:', err);
    alert('Enkripsi gagal: ' + err.message);
  }
}

async function handleCopy() {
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
}

init();