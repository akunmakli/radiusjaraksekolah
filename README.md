# Peta Sekolah Fallback Manual V12

Versi ini memperbaiki masalah `gagal memuat provinsi`.

## Perbaikan

- Provinsi tidak lagi diambil dari API.
- Daftar provinsi disimpan lokal di aplikasi.
- Kabupaten/kota dan kecamatan mencoba Netlify Function, Emsifa, dan Wilayah.id.
- Ada input kode kecamatan manual sebagai cadangan.

## Cara pakai

1. Deploy lewat GitHub ke Netlify.
2. Buka link Netlify.
3. Klik Gunakan Lokasi Saya.
4. Pilih provinsi.
5. Pilih kabupaten/kota dan kecamatan jika berhasil.
6. Jika gagal, isi kode kecamatan manual.
7. Pilih kategori dan radius.
8. Klik Ambil Data Sekolah.

## Catatan

Jika fungsi Netlify belum aktif, provinsi tetap muncul. Tetapi data sekolah bisa tetap gagal jika semua API luar tidak bisa diakses dari browser.
