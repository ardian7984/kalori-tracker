# Kalori Tracker

Pelacak kalori harian. Lampirkan foto makanan, AI memperkirakan kalori dan zat gizinya, lalu totalnya dihitung per hari.

## Fitur

- Profil dengan kalkulator BMR (Mifflin-St Jeor) dan TDEE, target kalori harian, serta target protein, lemak, karbohidrat dan serat
- Analisis foto makanan dengan AI (Google Gemini atau Anthropic Claude) sebagai fitur utama: tombol Kamera dan Galeri besar di Beranda dan di katalog, foto langsung dianalisis dan hasilnya bisa diedit sebelum disimpan
- Catatan makanan per hari, dengan navigasi tanggal
- Catatan air minum harian: target 33 ml per kg berat badan (pedoman 30–35 ml/kg) ditambah bonus aktivitas, dan minuman tanpa kalori seperti teh atau kopi tanpa gula, americano dan long black ikut dihitung
- Timer puasa IF (16:8, 18:6, 20:4, 14:10) dengan hitungan mundur, jendela makan, fase puasa (pasca-absorpsi, pembakaran lemak, ketosis, autofagi), ucapan selamat saat jendela makan dibuka, rangkuman kalori kemarin dengan kutipan penyemangat, dan tombol batalkan program
- Catatan berat badan, progres ke target berat, dan grafik
- Halaman Jadwal: agenda harian 04.30–21.00 dan program gym Push–Pull–Leg (3, 4 atau 6 kali seminggu) atau per bagian tubuh (Chest, Back, Shoulders, Legs, Biceps + Triceps, Abs); daftar "Sesi lain" selalu menampilkan gerakan tiap sesi termasuk Full body Day 7 (20 gerakan), dan gambar gerakan yang jelas muncul saat nama latihan diketuk
- Database makanan lokal dari ringkasan TKPI/Panganku/FatSecret/PantauKalori: nasi dan olahan karbohidrat, lauk hewani dan nabati, soto dan hidangan berkuah, sayur, gorengan serta jajanan pasar
- Database jajanan kekinian dan produk minimarket: seblak, cilok, cireng, batagor, corndog, takoyaki, menu Mixue dan kopi kekinian, whey protein, makanan ringan serta minuman kemasan Indomaret/Alfamart
- Porsi makanan bisa diatur pecahan (¼, ½, ¾, 1¼ dan seterusnya) di katalog dan di form tambah makanan, jadi tidak harus satu porsi penuh
- Edukasi warna makanan di katalog dan jurnal harian (merah = tinggi kalori, kuning = masih aman atau karbo tinggi, hijau = bagus untuk diet); minuman manis tidak diberi hijau karena gulanya, pop-up saran makanan lebih ringan saat menambah makanan tinggi kalori, dan kartu edukasi harian yang menyarankan protein di siang hari serta makan malam ringan
- Saran menu harian yang menyesuaikan sisa target kalori dan kebiasaan makanan yang sudah dicatat
- Bisa dipasang ke Layar Utama iPhone (PWA)

## Pasang di iPhone

1. Buka alamat GitHub Pages repo ini di Safari.
2. Ketuk Bagikan, lalu Tambah ke Layar Utama.
3. Buka Profil, isi data diri, lalu isi API key di Pengaturan AI.

## Mengaktifkan GitHub Pages

Settings > Pages > Source: Deploy from a branch, Branch: main, folder: / (root). Repo harus publik agar Pages gratis.

## Catatan

- Data disimpan di localStorage perangkat, belum sinkron antar perangkat.
- API key disimpan di perangkat saja. Jangan pernah memasukkan key ke file repo.
- Estimasi kalori dari foto bersifat perkiraan.
