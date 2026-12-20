# Kirim Surat ke Teman

Web statis (Vanilla JS) untuk mengirim pesan singkat lewat URL. Isi pesan dienkripsi AES-GCM 256-bit sebelum masuk ke URL, jadi hanya orang yang punya kunci yang bisa membacanya.

Contoh URL hasil:

```
https://namaweb.vercel.app/?from=<terenkripsi>&for=<terenkripsi>&content=<terenkripsi>
```

---

## 1. Tentang Proyek

Proyek ini adalah satu halaman web tanpa framework (HTML, CSS, JavaScript murni) yang bisa di-deploy ke Vercel. Tampilannya dibuat seperti mengirim surat: ada amplop yang diklik untuk dibuka, lalu kertas surat keluar berisi isian pesan.

Ada dua mode berdasarkan URL:

- **Tanpa parameter** — halaman untuk **membuat** surat. User mengisi `from`, `for`, dan `content`, lalu mendapat URL terenkripsi untuk dibagikan.
- **Dengan parameter** — halaman untuk **membaca** surat. Amplop dibuka, lalu isi surat ditampilkan bertahap (kalimat per kalimat) sambil menunggu user mengetuk layar.

Semua enkripsi/dekripsi memakai **Web Crypto API** bawaan browser, tanpa library kriptografi eksternal.

---

## 2. Tujuan Proyek

- Mengirim pesan pribadi lewat sebuah link tanpa perlu server atau database.
- Menyembunyikan isi pesan dari orang yang melihat URL: parameter `from`, `for`, dan `content` dienkripsi masing-masing dengan **AES-GCM 256-bit**, lalu di-encode base64 URL-safe agar aman ditaruh di address bar.
- Menghadirkan pengalaman yang hangat dan personal (amplop + kertas surat), bukan sekadar form biasa.

---

## 3. Fungsi Setiap File

| File / Folder | Fungsi |
|---|---|
| `index.html` | Struktur halaman: judul, subjudul, amplop, kertas surat (form & tampilan baca), kotak URL hasil. |
| `style.css` | Seluruh tampilan: font, tema kertas hangat, animasi blur judul/subjudul, animasi buka amplop, dan kotak URL yang bisa digeser. |
| `script.js` | Logika utama: membagi subjudul jadi per kata, membuka amplop, mengaktifkan tombol "Buat URL", enkripsi saat submit, menyalin URL, dan menampilkan surat bertahap di mode baca. |
| `crypto.js` | Fungsi enkripsi/dekripsi AES-GCM 256-bit (`encryptValue`, `decryptValue`, `encryptParams`, `decryptParams`, `generateKeyBase64`) memakai Web Crypto API. |
| `build.js` | Skrip build untuk Vercel: membaca `ENCRYPTION_KEY_BASE64` dari `.env`/environment lalu menyuntikkannya ke `script.js`. |
| `dev-server.js` | Server lokal untuk `npm run dev`: menyajikan file statis, membuang query string, dan menyuntikkan kunci dari `.env` saat file `script.js` diminta. |
| `package.json` | Metadata proyek dan daftar perintah (`dev`, `build`, `deploy`, `generate-key`). |
| `vercel.json` | Konfigurasi deploy Vercel (perintah build, direktori output, clean URLs). |
| `.env` | Menyimpan `ENCRYPTION_KEY_BASE64` (32 byte, base64). Tidak di-commit ke git. |
| `.gitignore` | Mengecualikan `.env` dari git. |
| `bentuk_amplop.svg` | Referensi bentuk amplop yang dipakai sebagai acuan desain amplop di halaman. |
| `fonts/Instrument_Serif/` | Font **Instrument Serif** (dipakai khusus untuk judul, versi *italic*). |
| `fonts/Inter/` | Font **Inter** (dipakai untuk semua teks selain judul). |

---

## 4. Cara Kerja Proyek

### a. Saat halaman dibuka tanpa parameter (membuat surat)

1. Judul "Kirim surat ke teman" muncul dengan animasi blur → jelas (0.5 detik).
2. Subjudul "Kirim kata yang tak sempat kamu ucapkan." muncul per kata, berurutan, masing-masing 0.2 detik.
3. Amplop tampil dalam keadaan tertutup. Saat diklik, tutup amplop terbuka dan kertas surat keluar berisi input `from`, `for`, `content`.
4. Tombol **"Buat URL"** baru aktif setelah ketiga field terisi.
5. Saat ditekan:
   - Tiap nilai dienkripsi **terpisah** dengan AES-GCM 256-bit (IV acak 12 byte per nilai).
   - Hasilnya (IV + ciphertext) di-encode base64 URL-safe.
   - URL dibentuk: `?from=...&for=...&content=...`.
   - URL ditampilkan dalam satu baris (bisa digeser) beserta tombol **Salin**.

### b. Saat halaman dibuka dengan parameter (membaca surat)

1. Muncul teks "klik surat untuk membuka".
2. Amplop dibuka → kertas surat keluar.
3. Isi ditampilkan bertahap:
   - Pertama: `Sebuah surat untuk <for>, dari <from>.`
   - Lalu isi `content`, dipecah per kalimat (berhenti di setiap `. `).
   - Setiap tahap menunggu user mengetuk layar; ada tulisan "ketuk untuk lanjut".
4. Setelah semua kalimat tampil, seluruh isi surat tetap terlihat.

### c. Alur enkripsi & dekripsi

```
Isi form
  → JSON nilai per field
  → AES-GCM 256-bit (kunci dari ENCRYPTION_KEY_BASE64, IV acak)
  → gabung IV + ciphertext
  → base64 URL-safe
  → URL ?from=...&for=...&content=...

Buka URL
  → ambil tiap parameter
  → base64 decode → pisah IV + ciphertext
  → AES-GCM decrypt
  → tampilkan teks
```

Kunci enkripsi tidak pernah ditulis ke URL. Di lokal, kunci dibaca dari `.env` saat deploy, kunci diambil dari Environment Variable Vercel lalu disuntikkan ke `script.js` oleh `build.js`.
