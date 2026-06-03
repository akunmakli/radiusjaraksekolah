# Peta Sekolah Proxy V11

Versi ini dibuat untuk mengatasi error:

- Failed to fetch
- Sumber kosong
- Gagal memuat provinsi

## Penyebab

Browser sering memblokir permintaan langsung ke API wilayah/sekolah karena CORS atau jaringan. Karena itu versi ini memakai Netlify Function sebagai proxy.

## Penting

Jangan deploy versi ini dengan Netlify Drop biasa jika function tidak aktif.

Gunakan salah satu cara ini:

### Cara 1: Netlify CLI

```bash
npm install -g netlify-cli
cd peta-sekolah-proxy-v11
netlify login
netlify deploy --prod
```

Saat ditanya publish directory, isi:

```text
.
```

### Cara 2: GitHub

1. Upload folder ini ke repository GitHub.
2. Di Netlify, pilih Add new project.
3. Pilih Import from Git.
4. Pilih repository.
5. Deploy.

## File penting

```text
index.html
style.css
script.js
netlify.toml
netlify/functions/api.js
```

## Cara pakai aplikasi

1. Buka link Netlify.
2. Klik Gunakan Lokasi Saya.
3. Pilih provinsi.
4. Pilih kabupaten/kota.
5. Pilih kecamatan.
6. Pilih kategori sekolah.
7. Pilih radius.
8. Klik Ambil Data Sekolah.
9. Pilih sekolah.
10. Jarak akan tampil.

## Catatan

Data sekolah diambil dari API sekolah berbasis NPSN. Peta hanya dipakai untuk tampilan dan hitung jarak.
