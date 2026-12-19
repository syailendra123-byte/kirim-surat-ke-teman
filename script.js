(function () {
  const params = new URLSearchParams(window.location.search);
  const hasParams = params.has('from') || params.has('for') || params.has('content');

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

  if (hasParams) {
    // Display mode
    formView.hidden = true;
    displayView.hidden = false;
    displayFields.forEach(({ key, el }) => {
      const val = params.get(key);
      if (val) {
        el.textContent = val;
        el.classList.remove('empty');
      }
    });
  } else {
    // Form mode
    formView.hidden = false;
    displayView.hidden = true;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const urlParams = new URLSearchParams();
      fd.forEach((v, k) => { if (v.trim()) urlParams.set(k, v.trim()); });
      const base = window.location.origin + window.location.pathname;
      const fullUrl = urlParams.toString() ? `${base}?${urlParams.toString()}` : base;
      generatedUrl.textContent = fullUrl;
      result.hidden = false;
      copyBtn.textContent = 'Salin';
      copyBtn.classList.remove('copied');
      generatedUrl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
})();