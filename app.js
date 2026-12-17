(() => {
  'use strict';

  const STORE = 'kalori.v2';
  const KEYS = ['kcal', 'protein', 'fat', 'carbs', 'fiber'];
  const ACT = [
    { v: 1.2, l: 'Jarang bergerak (kerja duduk)' },
    { v: 1.375, l: 'Ringan (olahraga 1–3x/minggu)' },
    { v: 1.55, l: 'Sedang (olahraga 3–5x/minggu)' },
    { v: 1.725, l: 'Berat (olahraga 6–7x/minggu)' },
  ];
  const GOALS = [
    { v: 0, l: 'Pertahankan berat' },
    { v: 250, l: 'Turun pelan (−250 kkal/hari)' },
    { v: 500, l: 'Turun sedang (−500 kkal/hari)' },
    { v: 750, l: 'Turun cepat (−750 kkal/hari)' },
  ];
  const PROVIDERS = {
    gemini: { label: 'Google Gemini', model: 'gemini-flash-latest' },
    anthropic: { label: 'Anthropic Claude', model: 'claude-haiku-5-5' },
  };
  const PROMPT =
    'Kamu ahli gizi. Identifikasi setiap makanan dan minuman pada foto, lalu perkirakan porsi yang terlihat secara wajar. ' +
    'Balas HANYA dengan JSON valid tanpa teks lain, format: ' +
    '{"items":[{"name":"nama makanan dalam Bahasa Indonesia","kcal":0,"protein":0,"fat":0,"carbs":0,"fiber":0}]} ' +
    'kcal dalam kkal; protein, fat (lemak), carbs (karbohidrat) dan fiber (serat) dalam gram; semua untuk total porsi yang terlihat. ' +
    'Jika tidak ada makanan, balas {"items":[]}.';

  // [nama, kkal, protein, lemak, karbo, serat per 100 g, porsi, gram per porsi]
  const FOOD_DB = [
    ['Nasi putih', 175, 2.7, 0.3, 40, 0.2, '1 piring', 200],
    ['Nasi goreng', 185, 4.5, 6, 29, 1, '1 piring', 250],
    ['Mie goreng', 190, 5, 7, 27, 1.5, '1 piring', 200],
    ['Bubur ayam', 90, 4.4, 2.5, 12, 0.5, '1 mangkuk', 300],
    ['Bakso dengan mi', 130, 8, 5, 14, 1, '1 mangkuk', 300],
    ['Soto ayam', 70, 5, 3, 5, 0.5, '1 mangkuk', 350],
    ['Gado-gado', 120, 5, 7, 10, 2.5, '1 piring', 300],
    ['Sate ayam dengan bumbu kacang', 200, 18, 11, 8, 1, '1 porsi (5 tusuk)', 150],
    ['Rendang daging', 195, 22, 10, 4, 0.8, '1 potong', 100],
    ['Ayam goreng paha dengan kulit', 245, 22, 17, 6, 0, '1 potong', 100],
    ['Ayam goreng tepung', 260, 18, 16, 12, 0.6, '1 potong', 100],
    ['Ayam bakar tanpa kulit', 165, 31, 3.6, 0, 0, '1 potong', 100],
    ['Ayam dada rebus', 165, 31, 3.6, 0, 0, '1 potong', 100],
    ['Ayam dada bakar tanpa kulit', 170, 30, 3.8, 1.2, 0, '1 potong', 100],
    ['Ayam dada goreng', 237, 27, 14, 0.6, 0, '1 potong', 100],
    ['Telur goreng', 196, 13.6, 15.3, 0.8, 0, '1 butir', 50],
    ['Telur rebus', 155, 12.6, 10.6, 1.1, 0, '1 butir', 50],
    ['Tempe goreng', 200, 19, 12, 10, 1.5, '1 potong', 25],
    ['Oseng tempe', 200, 15.4, 13, 7.2, 2.5, '1 porsi', 100],
    ['Tahu goreng', 180, 12, 12, 6, 0.5, '1 potong', 50],
    ['Ikan lele goreng', 200, 19, 11, 5, 0, '1 ekor', 100],
    ['Sayur bayam rebus', 23, 2.9, 0.4, 3.6, 2.2, '1 mangkuk', 100],
    ['Tumis kangkung', 75, 3, 4.5, 6, 2.2, '1 mangkuk', 100],
    ['Kentang goreng', 312, 3.4, 15, 41, 3.8, '1 porsi', 100],
    ['Roti tawar', 265, 9, 3.2, 49, 2.7, '1 lembar', 30],
    ['Donat gula', 400, 5, 21, 48, 1.5, '1 buah', 60],
    ['Mi instan goreng', 450, 9, 17, 63, 2, '1 bungkus', 85],
    ['Kacang tanah goreng', 567, 25.8, 49, 16, 8.5, '1 genggam', 30],
    ['Pisang', 89, 1.1, 0.3, 23, 2.6, '1 buah sedang', 100],
    ['Apel', 52, 0.3, 0.2, 14, 2.4, '1 buah', 150],
    ['Jeruk', 47, 0.9, 0.1, 12, 2.4, '1 buah', 130],
    ['Pepaya', 43, 0.5, 0.3, 11, 1.7, '1 potong', 150],
    ['Alpukat', 160, 2, 15, 9, 7, '1/2 buah', 100],
    ['Yogurt plain', 61, 3.5, 3.3, 4.7, 0, '1 cup', 150],
    ['Susu sapi full cream', 61, 3.2, 3.3, 4.8, 0, '1 gelas', 200],
    ['Teh manis', 35, 0, 0, 9, 0, '1 gelas', 200],
    ['Es teh manis', 25, 0, 0, 6, 0, '1 gelas', 250],
    ['Kopi susu gula', 60, 1, 2, 9, 0, '1 gelas', 200],
    ['Jus jeruk tanpa gula', 45, 0.7, 0.2, 10, 0.2, '1 gelas', 200],
    ['Burger daging', 250, 13, 12, 25, 1.5, '1 buah', 200],
    ['Burger daging dengan roti dan isian 70 g (tanpa sayur)', 269, 16.9, 11.5, 23, 1.2, '1 burger (±130 g)', 130],
    ['Pizza keju', 266, 11, 10, 33, 2.3, '1 slice', 107],
    ['Cendol', 150, 1.5, 7, 20, 0.5, '1 mangkuk', 300],
    ['Kopi susu caramel macchiato', 75, 2.5, 3, 10, 0, '1 gelas', 350],
    ['Mie ayam', 130, 7, 4.5, 17, 1, '1 porsi', 350],
    ['Bakso sapi', 200, 14, 11, 9, 0.5, '5 butir', 100],
    ['Bakwan sayur goreng', 300, 5, 18, 30, 3, '1 buah', 40],
    ['Bakwan kawi', 300, 5, 18, 30, 3, '1 porsi', 60],
    ['Air putih', 0, 0, 0, 0, 0, '1 gelas', 250],
    ['Teh tanpa gula', 1, 0, 0, 0.2, 0, '1 gelas', 200],
    ['Kopi tanpa gula', 2, 0.1, 0, 0, 0, '1 gelas', 200],
    ['Americano', 2, 0.1, 0, 0.3, 0, '1 gelas', 240],
    ['Long black', 2, 0.1, 0, 0.2, 0, '1 gelas', 180],
    ['Dimsum ayam kukus', 210, 12, 11, 16, 1, '1 pcs (50 g)', 50],
    ['Hakau udang', 190, 10, 8, 20, 1, '1 pcs (40 g)', 40],
    ['Chick roll keju lumer', 280, 20, 16, 14, 0.5, '1 roll (150 g)', 150],
    ['Seblak', 190, 6, 8, 25, 1, '1 porsi', 250],
    ['Bubur kacang hijau es sirup', 140, 4, 4, 22, 2, '1 mangkuk', 250],
    ['Roti tawar gandum', 247, 13, 4, 41, 6, '1 lembar', 30],
    ['Roti tawar panggang mentega', 310, 8, 9, 48, 2.5, '1 lembar', 35],
    ['Kebab daging', 230, 14, 10, 24, 2, '1 kebab (200 g)', 200],
    ['Bakpao isi ayam', 240, 6, 5, 42, 1.5, '1 pcs (90 g)', 90],
    ['Siomay', 160, 8, 7, 16, 1.5, '1 porsi (5 pcs)', 250],
    ['Batagor', 220, 8, 12, 20, 1, '1 porsi (5 pcs)', 200],
    ['Es krim', 207, 3.5, 11, 24, 0.7, '1 scoop (60 g)', 60],
    ['Es krim Mixue', 190, 3, 8, 26, 0, '1 cone (150 g)', 150],
    ['Soto daging sapi', 85, 7, 5, 4, 0.5, '1 mangkuk (350 g)', 350],
    ['Bakso urat', 210, 13, 12, 10, 0.5, '1 porsi (5 butir)', 125],
    ['Nasi berkat (nasi rames)', 170, 8, 6, 22, 2, '1 bungkus (250 g)', 250],
    ['Penyetan lele', 170, 8, 8, 19, 2, '1 porsi (350 g)', 350],
    ['Penyetan ayam', 195, 11, 9, 19, 2, '1 porsi (350 g)', 350],
    ['Nasi bakar isi ayam', 180, 9, 6, 24, 1.5, '1 porsi (300 g)', 300],
    ['Nasi bakar isi daging', 190, 9, 7, 24, 1.5, '1 porsi (300 g)', 300],
    ['Nasi bakar isi cumi', 175, 10, 5, 24, 1.5, '1 porsi (300 g)', 300],
    ['Selai kacang Del Monte', 598, 22, 50, 20, 6, '1 sendok makan (16 g)', 16],
    ['Selai coklat Del Monte', 541, 5, 30, 57, 1, '1 sendok makan (20 g)', 20],
    ['Selai keju Puck', 314, 18, 26, 2, 0, '1 sendok makan (20 g)', 20],
    ['Seleis keju (cream cheese)', 350, 6, 34, 4, 0, '1 sendok makan (15 g)', 15],
    ['Meses coklat', 520, 7, 30, 60, 3, '1 sendok makan (10 g)', 10],
    ['Selai strawberry', 272, 0.5, 0.3, 66, 1, '1 sendok makan (20 g)', 20],
    ['Selai blueberry', 250, 0.4, 0.2, 62, 2, '1 sendok makan (20 g)', 20],
    ['Mentega', 717, 0.9, 81, 0.1, 0, '1 sendok makan (14 g)', 14],
    ['Margarin', 717, 0.5, 81, 0.1, 0, '1 sendok makan (14 g)', 14],
    ['Mayones', 680, 1, 75, 1, 0, '1 sendok makan (15 g)', 15],
    ['Saus tomat', 102, 1, 0.5, 24, 1, '1 sendok makan (15 g)', 15],
    ['Saus sambal', 110, 1, 0.2, 27, 1, '1 sendok makan (15 g)', 15],
    ['Kental manis', 321, 5.5, 7, 54, 0, '1 sendok makan (15 g)', 15],
    ['Coklat batang', 546, 5, 31, 61, 7, '1 kotak (25 g)', 25],
    ['Madu', 304, 0.3, 0, 82, 0, '1 sendok makan (21 g)', 21],
    ['Gula pasir', 387, 0, 0, 100, 0, '1 sendok makan (6 g)', 6],
  ];

  // Data dari ringkasan TKPI / Panganku / FatSecret / PantauKalori.
  // Nama yang sudah ada diganti dengan data ini; nama baru ditambahkan.
  const MD_FOODS = [
    ['Nasi padang paha ayam balado', 330, 22, 16, 28, 1.5, '1 piring (350 g)', 350],
    ['Nasi padang telur', 290, 12, 14, 28, 1, '1 piring (300 g)', 300],
    ['Nasi padang ayam goreng', 360, 22, 18, 28, 1, '1 piring (350 g)', 350],
    ['Nasi padang pop (ayam pop)', 330, 20, 14, 30, 1, '1 piring (350 g)', 350],
    ['Nasi padang polosan', 230, 5, 4, 44, 1, '1 piring (250 g)', 250],
    ['Nasi padang kikil', 300, 14, 12, 34, 1, '1 piring (300 g)', 300],
    ['Nasi padang dada ayam goreng', 340, 24, 17, 22, 1, '1 piring (350 g)', 350],
    ['Nasi padang dada ayam bakar', 290, 24, 12, 22, 1, '1 piring (350 g)', 350],
    ['Nasi padang dada ayam balado', 310, 24, 14, 24, 1.5, '1 piring (350 g)', 350],
    ['Nasi padang lele', 300, 16, 12, 32, 1, '1 piring (350 g)', 350],
    ['Lele penyet', 180, 16, 9, 9, 1, '1 porsi (200 g)', 200],
    ['Ayam penyet paha', 240, 20, 14, 10, 1, '1 porsi (250 g)', 250],
    ['Ayam penyet dada', 200, 22, 8, 10, 1, '1 porsi (250 g)', 250],
    ['Tempe penyet', 200, 12, 12, 12, 2, '1 porsi (100 g)', 100],
    ['Terong goreng', 190, 2, 14, 13, 3, '1 potong (80 g)', 80],
    ['Jukut goreng', 180, 4, 12, 15, 2, '1 mangkuk (150 g)', 150],
    ['Nasi putih', 175, 2.7, 0.3, 40, 0.2, '1 centong (100 g)', 100],
    ['Nasi merah', 110, 2.6, 0.9, 23, 1.8, '1 centong (100 g)', 100],
    ['Nasi goreng', 264, 5, 8, 41, 1, '1 piring (190 g)', 190],
    ['Nasi uduk', 253, 4, 7, 42, 1, '1 porsi (200 g)', 200],
    ['Nasi padang (rendang)', 152, 7, 7, 16, 1.5, '1 piring lengkap (400 g)', 400],
    ['Nasi rames', 133, 6, 5, 18, 1.5, '1 porsi (350 g)', 350],
    ['Nasi liwet', 120, 3, 3, 21, 0.5, '1 porsi (180 g)', 180],
    ['Bubur ayam', 105, 4.5, 2.5, 16, 0.8, '1 mangkuk (350 g)', 350],
    ['Lontong', 19, 0.4, 0.1, 4.2, 0.1, '1 buah (200 g)', 200],
    ['Ketupat', 20, 0.5, 0.1, 4.5, 0.1, '1 buah (160 g)', 160],
    ['Mie goreng', 212, 5.5, 8, 29, 1, '1 porsi (200 g)', 200],
    ['Mie ayam', 117, 7, 4, 13, 0.8, '1 mangkuk (350 g)', 350],
    ['Bihun goreng', 212, 5, 8, 29, 1, '1 porsi (175 g)', 175],
    ['Kwetiau goreng', 180, 5, 7, 25, 1, '1 porsi (200 g)', 200],
    ['Singkong rebus', 153, 1.2, 0.3, 36, 1.8, '100 g', 100],
    ['Ubi cilembu', 124, 1.6, 0.2, 30, 3, '1 potong (150 g)', 150],
    ['Jagung rebus', 36, 1.4, 0.5, 8, 1, '1 tongkol (250 g)', 250],
    ['Ayam goreng kalasan (paha)', 220, 22, 13, 4, 0, '1 potong paha (100 g)', 100],
    ['Ayam goreng tepung (paha)', 350, 20, 21, 20, 0.5, '1 potong paha (100 g)', 100],
    ['Ayam bakar / panggang', 157, 28, 4, 1, 0, '1 potong (100 g)', 100],
    ['Ayam pop', 132, 25, 3, 1, 0, '1 potong (200 g)', 200],
    ['Opor ayam', 302, 14, 24, 6, 0.5, '1 potong + kuah (150 g)', 150],
    ['Rendang sapi', 226, 16, 16, 4, 0.5, '1 potong (50 g)', 50],
    ['Empal daging', 147, 20, 6, 3, 0, '1 potong (100 g)', 100],
    ['Semur daging sapi', 164, 18, 7, 6, 0.3, '1 potong (80 g)', 80],
    ['Ikan lele goreng', 135, 15, 7, 2, 0, '1 ekor sedang (60 g)', 60],
    ['Ikan bandeng goreng', 113, 14, 6, 0, 0, '1 potong (160 g)', 160],
    ['Ikan mas pepes', 104, 14, 4, 2, 0, '1 ekor sedang (200 g)', 200],
    ['Telur dadar', 213, 12, 17, 1, 0, '1 butir (60 g)', 60],
    ['Telur rebus', 174, 13, 11, 1, 0, '1 butir (50 g)', 50],
    ['Telur asin rebus', 184, 13, 13, 1, 0, '1 butir (75 g)', 75],
    ['Tempe goreng', 420, 19, 30, 12, 1.5, '1 potong (25 g)', 25],
    ['Tempe mendoan', 315, 15, 20, 18, 1.5, '1 potong (40 g)', 40],
    ['Orek tempe kecap', 190, 10, 10, 12, 1, '1 sdm (20 g)', 20],
    ['Tahu goreng', 115, 8, 7, 3, 0.3, '1 buah (40 g)', 40],
    ['Tahu bacem', 222, 10, 12, 16, 0.5, '1 buah (60 g)', 60],
    ['Perkedel kentang', 135, 3, 7, 15, 1.2, '1 buah (75 g)', 75],
    ['Bakso sapi (kuah)', 104, 5.6, 4.8, 9.6, 0.2, '1 mangkuk (250 g)', 250],
    ['Mie bakso', 130, 7, 4, 16, 0.5, '1 mangkuk (350 g)', 350],
    ['Soto betawi', 116, 6, 7, 6, 0.5, '1 mangkuk (350 g)', 350],
    ['Soto padang', 109, 7, 5, 8, 0.5, '1 mangkuk (350 g)', 350],
    ['Soto banjar', 94, 6, 4, 8, 0.5, '1 mangkuk (350 g)', 350],
    ['Soto pekalongan', 81, 6, 3, 6, 0.4, '1 mangkuk (350 g)', 350],
    ['Soto madura', 51, 4, 2, 4, 0.3, '1 mangkuk (350 g)', 350],
    ['Soto bandung', 36, 3, 1.5, 3, 0.3, '1 mangkuk (350 g)', 350],
    ['Soto kudus', 33, 2.6, 1.2, 3, 0.2, '1 mangkuk (350 g)', 350],
    ['Rawon', 51, 4, 3, 2, 0.3, '1 mangkuk (350 g)', 350],
    ['Gulai kambing', 76, 6, 5, 2, 0.2, '1 porsi (250 g)', 250],
    ['Gudeg', 88, 2, 5, 8, 1.5, '1 porsi (150 g)', 150],
    ['Ketoprak', 153, 6, 5, 20, 1.5, '1 porsi (300 g)', 300],
    ['Siomay Bandung', 148, 8, 5, 16, 1, '1 porsi lengkap (300 g)', 300],
    ['Pempek kapal selam', 203, 9, 6, 26, 0.5, '1 buah (150 g)', 150],
    ['Pempek lenjer', 174, 10, 1, 30, 0.3, '1 potong (50 g)', 50],
    ['Pempek adaan', 194, 8, 6, 25, 0.5, '1 buah (50 g)', 50],
    ['Sayur asem', 88, 2, 4, 10, 2, '1 mangkuk (100 g)', 100],
    ['Sayur lodeh', 61, 2, 4, 5, 1.5, '1 mangkuk (100 g)', 100],
    ['Sayur bening bayam', 36, 2, 0.3, 5, 2, '1 mangkuk (50 g)', 50],
    ['Capcay ayam', 92, 7, 4, 6, 2, '1 porsi (200 g)', 200],
    ['Tumis kangkung', 182, 3, 13, 8, 2.5, '1 porsi (85 g)', 85],
    ['Tumis daun singkong', 126, 3, 9, 8, 2.5, '1 porsi (120 g)', 120],
    ['Tumis buncis', 52, 2, 3, 5, 2, '1 porsi (100 g)', 100],
    ['Bakwan sayur', 280, 5, 18, 24, 1.5, '1 buah (40 g)', 40],
    ['Tahu isi sayur', 270, 8, 16, 22, 1, '1 buah (50 g)', 50],
    ['Pisang goreng tepung', 304, 3, 13, 44, 1.5, '1 buah (50 g)', 50],
    ['Pastel', 308, 5, 17, 34, 1.2, '1 buah (50 g)', 50],
    ['Martabak manis', 340, 5, 12, 52, 1, '1 potong (85 g)', 85],
    ['Martabak telur / mesir', 222, 7, 14, 16, 0.5, '1 potong (50 g)', 50],
    ['Onde-onde', 336, 4, 14, 50, 1.5, '1 porsi 2–3 buah (100 g)', 100],
    ['Klepon', 215, 3, 6, 38, 1.5, '1 porsi (100 g)', 100],
    ['Lapis legit', 389, 5, 20, 48, 0.5, '1 potong (100 g)', 100],
    ['Bubur kacang hijau', 88, 2.4, 1.6, 16, 1.2, '1 sendok sayur (50 g)', 50],
    ['Bubur sumsum', 178, 2, 6, 29, 0.5, '1 sendok (50 g)', 50],
    ['Kerupuk udang goreng', 480, 3, 24, 60, 0.5, '1 buah (5 g)', 5],
    ['Emping melinjo', 560, 4, 38, 50, 1, '1 keping (5 g)', 5],
    ['Rempeyek kacang tanah', 510, 12, 30, 45, 2, '1 keping (10 g)', 10],
    // Jajanan kekinian
    ['Seblak polos', 103, 4, 3, 16, 1, '1 porsi (350 g)', 350],
    ['Seblak komplit', 138, 6, 5, 19, 1, '1 mangkuk besar (500 g)', 500],
    ['Seblak instan', 615, 8, 17, 88, 2, '1 bungkus (65 g)', 65],
    ['Maklor (makaroni telur)', 285, 9, 16, 26, 1, '1 cup (100 g)', 100],
    ['Cilor (aci telur)', 240, 7, 12, 27, 1, '1 porsi (100 g)', 100],
    ['Cilok bumbu kacang', 250, 8, 10, 32, 1.5, '1 porsi (100 g)', 100],
    ['Cimol goreng bumbu', 278, 4, 14, 35, 1, '1 porsi (90 g)', 90],
    ['Cilung', 250, 6, 12, 30, 1, '1 tusuk (30 g)', 30],
    ['Telur gulung', 163, 7, 11, 8, 0, '1 tusuk (40 g)', 40],
    ['Batagor Bandung', 200, 8, 11, 20, 1, '1 porsi lengkap (250 g)', 250],
    ['Cireng isi', 338, 6, 16, 42, 1, '1 buah (40 g)', 40],
    ['Basreng (bakso goreng)', 500, 10, 30, 45, 2, '1 bungkus kecil (50 g)', 50],
    ['Croffle', 364, 6, 20, 38, 1, '1 buah (70 g)', 70],
    ['Corndog sosis mozzarella', 333, 12, 18, 32, 1, '1 tusuk (120 g)', 120],
    ['Takoyaki', 263, 10, 12, 28, 1, '1 porsi 4–5 buah (120 g)', 120],
    // Mixue dan minuman boba
    ['Mixue Ice Cream Cone', 250, 4, 12, 30, 0, '1 cone (100 g)', 100],
    ['Mixue Boba Sundae', 145, 2.5, 5, 22, 0, '1 cup (200 g)', 200],
    ['Mixue Mi-Sundae', 134, 2.5, 5, 20, 0, '1 cup (250 g)', 250],
    ['Mixue Pearl Milk Tea', 99, 1, 3, 17, 0, '1 cup medium (400 ml)', 400],
    ['Mixue Supreme Mixed Milk Tea', 100, 1.2, 3.5, 17, 0, '1 cup large (600 ml)', 600],
    ['Mixue Coconut Jelly Milk Tea', 70, 0.8, 2.5, 12, 0, '1 cup (500 ml)', 500],
    ['Mixue Mango Smoothies', 70, 1, 1.5, 15, 0.3, '1 cup (500 ml)', 500],
    ['Mixue Fresh Squeezed Lemonade', 58, 0.2, 0, 14.5, 0.1, '1 cup (500 ml)', 500],
    ['Mixue Peach Earl Grey / Lemon Jasmine', 15, 0, 0, 3.8, 0, '1 cup less sugar (500 ml)', 500],
    ['Mixue Americano', 12, 0.3, 0, 2.5, 0, '1 cup (250 ml)', 250],
    ['Brown sugar boba fresh milk', 83, 1, 3, 13, 0, '1 cup (500 ml)', 500],
    ['Thai tea original', 81, 1, 3, 12.5, 0, '1 cup (350 ml)', 350],
    // Kopi kekinian
    ['Es Kopi Kenangan Mantan', 80, 1, 3.2, 11.5, 0, '1 cup (250 ml)', 250],
    ['Light Kopi Kenangan Mantan', 64, 1.2, 2, 9, 0, '1 cup (250 ml)', 250],
    ['Kenangan Blended Mocha / Caramel', 115, 1.5, 5, 15, 0, '1 cup large (400 ml)', 400],
    ['Americano tanpa gula', 4, 0.2, 0, 0.5, 0, '1 cup (250 ml)', 250],
    ['Fore Aren Latte', 70, 1, 3, 9, 0, '1 cup (300 ml)', 300],
    ['Fore Butterscotch Sea Salt Latte', 95, 1.2, 3.5, 13, 0, '1 cup (300 ml)', 300],
    ['Janji Jiwa Es Kopi Susu', 84, 1, 3.5, 11.5, 0, '1 cup (250 ml)', 250],
    ['Janji Jiwa Soy Matcha Latte', 92, 1.5, 3, 14, 0.3, '1 cup (250 ml)', 250],
    ['Point Coffee Iced Cafe Dolce', 50, 1, 2, 7, 0, '1 cup (300 ml)', 300],
    ['Point Coffee Palm Sugar Latte', 73, 1, 2.5, 11, 0, '1 cup (300 ml)', 300],
    ['Point Coffee Caramel Macchiato Frappe', 128, 1.5, 5, 18, 0, '1 cup (300 ml)', 300],
    // Whey protein
    ['L-Men Platinum Choco Latte', 377, 65, 5, 22, 2, '1 sachet (38,5 g)', 38.5],
    ['L-Men Whey Daily Dark Chocolate', 375, 30, 6, 43, 3, '1 sachet (40 g)', 40],
    ['L-Men 2Go', 75, 6, 2, 9, 0, '1 kotak (200 ml)', 200],
    ['Evolene Whey Protein', 368, 63, 5, 14, 1, '1 scoop (38 g)', 38],
    ['Evolene Isolene', 424, 82, 2, 8, 0, '1 scoop (33 g)', 33],
    ['Rimbalife Rimbawhey', 383, 64, 5, 17, 1, '1 scoop (36 g)', 36],
    ['Rimbalife Rimba Wheygan', 386, 63, 5, 18, 2, '1 scoop (35 g)', 35],
    ['Provus Whey Isolate Matrix', 382, 79, 2, 8, 0, '1 scoop (34 g)', 34],
    ['Vectorlabs Master Whey', 400, 71, 5, 12, 1, '1 scoop (35 g)', 35],
    ['ON Gold Standard Whey', 395, 79, 4, 10, 1, '1 scoop (30,4 g)', 30.4],
    ['Muscle First Pro Isolate', 400, 77, 2, 8, 0, '1 scoop (35 g)', 35],
    ['Fitlife Truiso Whey Isolate', 394, 82, 1.5, 6, 0, '1 scoop (33 g)', 33],
    // Makanan minimarket
    ['Onigiri (tuna / chicken teriyaki)', 190, 5, 3, 36, 1, '1 buah (105 g)', 105],
    ['Sari Roti Sandwich', 316, 8, 10, 48, 2, '1 bungkus (49 g)', 49],
    ['Sari Roti Sobek Cokelat Keju', 321, 7, 10, 50, 2, '1 porsi (70 g)', 70],
    ['Sari Roti Tawar Kupas', 250, 8, 3, 48, 2, '2 lembar (60 g)', 60],
    ['Say Bread / Mr Bread roti manis', 346, 6, 10, 56, 2, '1 bungkus (65 g)', 65],
    ['Sosis siap makan', 254, 12, 20, 6, 0, '1 buah (65 g)', 65],
    ['Chitato sapi panggang', 529, 6, 33, 51, 3, '1 bungkus kecil (35 g)', 35],
    ['Chitato Lite rumput laut', 543, 6, 34, 53, 3, '1 bungkus kecil (35 g)', 35],
    ['Qtela keripik singkong', 525, 4, 30, 60, 3, '1 bungkus kecil (60 g)', 60],
    ['Kusuka keripik singkong', 517, 4, 29, 60, 3, '1 bungkus (60 g)', 60],
    ['Pringles', 512, 5, 32, 50, 2, '1 kaleng kecil (42 g)', 42],
    ['Fitbar', 435, 8, 17, 60, 4, '1 bar (23 g)', 23],
    ['Soyjoy', 483, 9, 22, 58, 4, '1 bar (30 g)', 30],
    ['Oat Choco', 500, 8, 25, 60, 4, '1 bungkus kecil (10 g)', 10],
    ['Roma Sari Gandum', 487, 7, 20, 66, 3, '1 bungkus kecil (39 g)', 39],
    ['Nabati Richeese / Richoco', 510, 6, 26, 62, 2, '1 bungkus kecil (50 g)', 50],
    ['Beng-Beng', 480, 5, 24, 60, 2, '1 bungkus (25 g)', 25],
    ['SilverQueen', 558, 6, 34, 57, 2, '1 batang (60 g)', 60],
    ['Pocky', 500, 7, 22, 65, 2, '1 kotak (47 g)', 47],
    ['Oreo Original', 491, 5, 20, 71, 2, '1 bungkus kecil (28,5 g)', 28.5],
    ['Tao Kae Noi rumput laut', 622, 30, 40, 40, 2, '1 bungkus kecil (4,5 g)', 4.5],
    ['Indomie goreng original', 447, 9, 17, 66, 2, '1 bungkus (85 g)', 85],
    ['Pop Mie ayam / baso', 453, 9, 18, 62, 2, '1 cup (75 g)', 75],
    // Minuman kemasan minimarket
    ['Ultra Milk Full Cream', 60, 3.2, 3.3, 4.8, 0, '1 kotak (250 ml)', 250],
    ['Ultra Milk Low Fat', 46, 3.2, 1.5, 4.8, 0, '1 kotak (250 ml)', 250],
    ['Ultra Milk Cokelat / Stroberi', 66, 3, 2.5, 8.5, 0, '1 kotak (250 ml)', 250],
    ['Bear Brand', 63, 3, 3.5, 5, 0, '1 kaleng (189 ml)', 189],
    ['Cimory Yogurt Drink', 68, 2.5, 1.5, 11, 0, '1 botol (250 ml)', 250],
    ['Cimory Squeeze', 100, 3, 2, 18, 0, '1 pouch (120 g)', 120],
    ['Yakult', 77, 1, 0.1, 18, 0, '1 botol (65 ml)', 65],
    ['Teh Pucuk Harum', 31, 0, 0, 8, 0, '1 botol (350 ml)', 350],
    ['Teh Botol Sosro', 35, 0, 0, 8.8, 0, '1 kemasan (300 ml)', 300],
    ['Ichitan Thai Milk Tea', 63, 1, 1.5, 11, 0, '1 botol (310 ml)', 310],
    ['Good Day Cappuccino botol', 64, 1, 1.5, 11, 0, '1 botol (250 ml)', 250],
    ['Nescafe Can Latte / Mocha', 54, 1.5, 2, 8, 0, '1 kaleng (230 ml)', 230],
    ['Golda Coffee Dolce Latte', 60, 1, 2, 9, 0, '1 botol (200 ml)', 200],
    ['Pocari Sweat', 26, 0, 0, 6.5, 0, '1 botol (350 ml)', 350],
    ['Mizone', 19, 0, 0, 4.8, 0, '1 botol (500 ml)', 500],
    ['You C1000', 64, 0, 0, 16, 0, '1 botol (140 ml)', 140],
    ['Hydro Coco', 24, 0.2, 0.2, 5.5, 0.5, '1 kotak (250 ml)', 250],
    ['Floridina', 36, 0, 0, 9, 0, '1 botol (350 ml)', 350],
    ['Larutan Cap Kaki Tiga', 38, 0, 0, 9.5, 0, '1 kaleng (320 ml)', 320],
    ['Coca-Cola / Sprite / Fanta', 45, 0, 0, 11.3, 0, '1 kaleng (330 ml)', 330],
    ['Coca-Cola Zero / Sprite Zero', 0, 0, 0, 0, 0, '1 kaleng (330 ml)', 330],
    ['Kopi Montblanc', 90, 1.2, 3.5, 12, 0, '1 cup (250 ml)', 250],
    ['Dirty latte', 70, 2, 3.3, 8, 0, '1 cup (300 ml)', 300],
    ['Mocktail kopi', 40, 0.3, 0.2, 9.5, 0, '1 gelas (350 ml)', 350],
    ['Softdough cranberry cheese', 280, 8, 10, 40, 2, '1 potong (100 g)', 100],
    ['Roti sourdough', 250, 9, 2, 50, 2.5, '1 potong (60 g)', 60],
    ['Roti sourdough gandum utuh', 230, 10, 1.8, 44, 4, '1 potong (60 g)', 60],
    ['Roti sourdough biji-bijian', 265, 10, 5, 45, 3.5, '1 potong (60 g)', 60],
    ['Cookies cream', 480, 5, 22, 63, 1.5, '1 buah (15 g)', 15],
    // Biskuit dan crackers
    ['Biskuit crackers', 500, 12, 25, 50, 1.5, '1 keping (8 g)', 8],
    ['Biskuit crackers (1 bungkus)', 500, 12, 25, 50, 1.5, '1 bungkus isi 12 keping (96 g)', 96],
    ['Crackers asin (soda)', 480, 10, 22, 50, 1, '1 keping (5 g)', 5],
    ['Crackers asin (1 wadah)', 480, 10, 22, 50, 1, '1 wadah isi 20 keping (100 g)', 100],
    ['Biskuit gandum utuh', 460, 15, 22, 42, 3, '1 keping (8 g)', 8],
    ['Biskuit Marie', 440, 12.5, 15, 45, 0.8, '1 keping (8 g)', 8],
    ['Biskuit Marie (1 bungkus)', 440, 12.5, 15, 45, 0.8, '1 bungkus isi 12 keping (96 g)', 96],
    ['Biskuit Roma Kelapa', 500, 8, 24, 47, 1.5, '1 keping (10 g)', 10],
    ['Biskuit Roma Kelapa (1 bungkus)', 500, 8, 24, 47, 1.5, '1 bungkus isi 10 keping (100 g)', 100],
    ['Biskuit Khong Guan', 480, 9, 22, 50, 1, '1 keping (10 g)', 10],
    // Roti gandum dan roti bakery
    ['Roti gandum utuh (bakery)', 250, 12, 4, 41, 6, '1 lembar (30 g)', 30],
    ['Roti gandum hitam (rye)', 233, 8, 3, 43, 6, '1 lembar (30 g)', 30],
    ['Roti manis bakery', 333, 6, 8, 57, 1.5, '1 buah (60 g)', 60],
    ['Roti sobek', 325, 6, 8, 52, 1.5, '1 potong (40 g)', 40],
    ['Roti bluder', 330, 6, 10, 50, 1, '1 potong (50 g)', 50],
    ['Roti sisir', 350, 5, 10, 55, 1, '1 potong (30 g)', 30],
    ['Roti bakar', 320, 6, 12, 46, 1, '1 porsi (100 g)', 100],
    ['Roti bagelen', 400, 9, 12, 60, 2, '1 keping (25 g)', 25],
    ['Sosis goreng', 300, 12, 25, 5, 0, '1 buah (50 g)', 50],
    ['Sayur sop ceker', 65, 4, 3, 5, 1.2, '1 mangkuk (300 g)', 300],
    ['Sayur sop ayam', 55, 4, 2, 5, 1.2, '1 mangkuk (300 g)', 300],
    ['Sayur sop daging', 70, 5, 3.5, 5, 1.2, '1 mangkuk (300 g)', 300],
    ['Tahu crispy', 250, 12, 14, 20, 0.8, '1 porsi (100 g)', 100],
    // Kripik dan olahan tradisional
    ['Kripik tales', 500, 3, 28, 55, 3, '1 bungkus kecil (30 g)', 30],
    ['Kripik tempe', 480, 12, 26, 48, 2, '1 bungkus kecil (50 g)', 50],
    ['Kripik pisang', 480, 3, 24, 60, 2, '1 bungkus kecil (30 g)', 30],
    ['Kripik ubi', 470, 3, 23, 60, 3, '1 bungkus kecil (30 g)', 30],
    ['Gendar / puli', 180, 3, 0.5, 40, 0.5, '1 potong (50 g)', 50],
    ['Pecel', 130, 4, 8, 11, 2, '1 porsi (250 g)', 250],
    ['Kupat tahu', 140, 5, 6, 17, 1.5, '1 porsi (250 g)', 250],
    ['Tahu tek', 160, 7, 9, 15, 1.5, '1 porsi (250 g)', 250],
    ['Ayam olive', 250, 20, 16, 8, 0.5, '1 potong (100 g)', 100],
    // Ayam KFC per bagian
    ['Ayam KFC dada', 270, 25, 17, 6, 0, '1 potong (100 g)', 100],
    ['Ayam KFC paha', 275, 22, 19, 6, 0, '1 potong (80 g)', 80],
    ['Ayam KFC sayap', 320, 22, 24, 6, 0, '1 potong (40 g)', 40],
    ['Ayam KFC kepala', 280, 20, 21, 5, 0, '1 potong (30 g)', 30],
    ['Ayam KFC leher', 250, 18, 19, 4, 0, '1 potong (40 g)', 40],
    ['Bakwan kawi', 500, 8, 30, 50, 2, '1 porsi (60 g)', 60],
    ['Bakso bakar', 180, 10, 9, 10, 0.5, '1 tusuk (50 g)', 50],
    ['Bakwan kawi bakso urat', 104, 5, 5, 9, 1, '1 porsi (500 g)', 500],
    ['Nasi bungkus kucingan', 167, 6, 5, 25, 1, '1 bungkus (150 g)', 150],
    ['Nasi kucing', 158, 5, 4, 25, 1, '1 bungkus (120 g)', 120],
    ['Telur asin', 184, 13, 13, 1, 0, '1 butir (75 g)', 75],
    ['Lotek', 120, 4, 6, 14, 2, '1 porsi (250 g)', 250],
    ['Kerupuk putih mentah (kanji)', 350, 0.5, 1, 84, 0.5, '1 bungkus (50 g)', 50],
    ['Kerupuk putih goreng (kanji)', 480, 1, 24, 66, 0.5, '1 bungkus (50 g)', 50],
    ['Kerupuk merah mentah (kanji)', 345, 0.5, 1, 83, 0.5, '1 bungkus (50 g)', 50],
    ['Kerupuk merah goreng (kanji)', 470, 1, 23, 65, 0.5, '1 bungkus (50 g)', 50],
    ['Pempek kapal selam', 203, 9, 6, 26, 0.5, '1 buah (150 g)', 150],
    ['Pempek lenjer', 174, 10, 1, 30, 0.3, '1 potong (50 g)', 50],
    ['Pempek kulit', 290, 12, 20, 20, 0.5, '1 potong (50 g)', 50],
    ['Cuko pempek', 130, 1, 0.2, 30, 0.3, '1 sendok (30 g)', 30],
    ['Klepon', 215, 3, 6, 38, 1.5, '1 porsi (100 g)', 100],
    ['Lumpia', 200, 6, 9, 26, 1.2, '1 buah (60 g)', 60],
    ['Molen kecil', 320, 4, 14, 48, 1.2, '1 buah (20 g)', 20],
    // Minuman sachet dan kemasan lokal
    ['Good Day Cappuccino', 440, 4, 12, 92, 0, '1 sachet (25 g)', 25],
    ['Good Day Mocacinno', 480, 4, 14, 96, 0, '1 sachet (25 g)', 25],
    ['Good Day Coolin / Freeze', 400, 0, 0, 100, 0, '1 sachet (20 g)', 20],
    ['Torabika Cappuccino', 440, 4, 12, 92, 0, '1 sachet (25 g)', 25],
    ['Torabika Susu', 440, 6, 12, 86, 0, '1 sachet (23 g)', 23],
    ['Jahe Wangi', 400, 0.5, 0.5, 98, 0, '1 sachet (20 g)', 20],
    ['Jahe Susu', 409, 9, 9, 82, 0, '1 sachet (22 g)', 22],
    ['Nutrisari', 400, 1.3, 0, 99, 0, '1 sachet (15 g)', 15],
    ['Nutrisari Zero Sugar', 60, 1, 0, 14, 0, '1 sachet (12 g)', 12],
    ['Diamond Cranberry Juice', 60, 0, 0, 15, 0, '1 kotak (250 ml)', 250],
    ['Kapal Api 3 in 1', 450, 3, 15, 70, 0, '1 sachet (20 g)', 20],
    ['Nescafe Ice Roast', 460, 4, 16, 72, 0, '1 sachet (25 g)', 25],
    ['Nescafe Classic', 280, 10, 1, 60, 0, '1 sachet (1,8 g)', 1.8],
    ['Energen', 407, 4, 8, 81, 0, '1 sachet (27 g)', 27],
    ['Teh tawar', 1, 0, 0, 0.2, 0, '1 gelas (250 ml)', 250],
    ['Wedang uwuh', 24, 0.2, 0.2, 5.5, 0, '1 gelas (250 ml)', 250],
    ['Wedang bajigur', 60, 1, 3.5, 8, 0.2, '1 gelas (250 ml)', 250],
    ['Sate kambing', 160, 18, 9, 3, 0, '1 porsi 10 tusuk (250 g)', 250],
    ['Tengkleng kambing', 67, 6, 4, 3, 0.3, '1 mangkuk (300 g)', 300],
    ['Sate sapi', 168, 20, 9, 4, 0, '1 porsi 10 tusuk (250 g)', 250],
    ['Tongseng kambing', 127, 12, 8, 5, 0.5, '1 porsi (300 g)', 300],
    ['Nasi goreng kambing', 233, 12, 10, 26, 1, '1 piring (300 g)', 300],
    ['Nasi goreng sapi', 227, 12, 9, 27, 1, '1 piring (300 g)', 300],
    ['Es jeruk', 36, 0.3, 0.1, 9, 0.1, '1 gelas (250 ml)', 250],
    ['Ayam telur asin', 180, 18, 11, 6, 0.5, '1 porsi (150 g)', 150],
    ['Ayam lada hitam', 165, 20, 7, 5, 0.5, '1 porsi (150 g)', 150],
    ['Nasi goreng Hongkong', 207, 10, 8, 26, 1, '1 piring (300 g)', 300],
    ['Nasi goreng vegetarian', 160, 7, 6, 23, 2.5, '1 piring (250 g)', 250],
    ['Tahu bakso besar', 220, 13, 14, 8, 0.5, '1 buah (70 g)', 70],
    ['Tahu bakso kecil', 215, 12, 13, 8, 0.5, '1 buah (35 g)', 35],
    ['Pai kacang', 450, 8, 24, 52, 2.5, '1 potong (60 g)', 60],
    ['Pai buah', 320, 3, 14, 46, 1.5, '1 potong (70 g)', 70],
    ['Nastar', 500, 5, 24, 65, 1, '1 biji (8 g)', 8],
    ['Putri salju', 450, 4, 22, 60, 1, '1 kue (10 g)', 10],
    ['Lidah kucing', 500, 4, 24, 68, 0.8, '1 kue (5 g)', 5],
  ];

  // Nama lama yang digantikan data MD di atas.
  const MD_SKIP = new Set([
    'nasi berkat (nasi rames)', 'bakso dengan mi', 'bakwan sayur goreng', 'bakwan kawi',
    'rendang daging', 'ayam goreng paha dengan kulit', 'ayam bakar tanpa kulit', 'telur goreng',
    'siomay', 'sayur bayam rebus', 'ayam goreng tepung',
    'mi instan goreng', 'es krim mixue', 'batagor',
  ]);

  // Makro dirapikan agar cocok dengan kalori: 4×protein + 9×lemak + 4×karbo ≈ kkal.
  const fixMacros = r => {
    const calc = 4 * r[2] + 9 * r[3] + 4 * r[4];
    if (r[1] > 20 && calc > 0 && Math.abs(calc - r[1]) / r[1] > 0.12) {
      const k = r[1] / calc;
      return [r[0], r[1], +(r[2] * k).toFixed(1), +(r[3] * k).toFixed(1), +(r[4] * k).toFixed(1), r[5], r[6], r[7]];
    }
    return r;
  };

  (() => {
    for (let i = FOOD_DB.length - 1; i >= 0; i--) {
      if (MD_SKIP.has(FOOD_DB[i][0].toLowerCase())) FOOD_DB.splice(i, 1);
    }
    for (const row of MD_FOODS) {
      const i = FOOD_DB.findIndex(f => f[0].toLowerCase() === row[0].toLowerCase());
      if (i >= 0) FOOD_DB[i] = row;
      else FOOD_DB.push(row);
    }
    for (let i = 0; i < FOOD_DB.length; i++) FOOD_DB[i] = fixMacros(FOOD_DB[i]);
  })();

  const CATS = [
    ['Nasi', 'nasi', '🍚'], ['Mie', 'mie', '🍜'], ['Ayam', 'ayam', '🍗'], ['Burger', 'burger', '🍔'],
    ['Pizza', 'pizza', '🍕'], ['Bakso', 'bakso', '🍲'], ['Minuman', 'teh', '🥤'], ['Buah', 'pisang', '🍌'],
    ['Kue', 'donat', '🍩'], ['Sayur', 'sayur', '🥬'], ['Dimsum', 'dimsum', '🥟'], ['Jajanan', 'seblak', '🌶️'],
  ];

  const SLOTS = [['Sarapan', '🍳'], ['Makan Siang', '🍛'], ['Makan Malam', '🥗'], ['Camilan', '🍎']];
  const slotIcon = name => (SLOTS.find(s => s[0] === name) || SLOTS[3])[1];

  // Nilai MET dari Compendium of Physical Activities (pacompendium.com, 2024 Adult Compendium).
  // Kalori = MET × 3,5 × berat (kg) ÷ 200 × menit.
  const SPORTS = [
    ['Badminton kompetisi', 7.0],
    ['Badminton kompetisi (pertandingan)', 9.0],
    ['Badminton sosial', 5.5],
    ['Basket (pertandingan)', 8.0],
    ['Basket (umum)', 7.5],
    ['Basket (latihan drill)', 9.3],
    ['Basket (tembak keranjang)', 5.0],
    ['Lari 8 km/jam (7,5 menit/km)', 12.0],
    ['Lari 6 km/jam (10 menit/km)', 9.3],
    ['Lari 7 km/jam (8,5 menit/km)', 11.0],
    ['Lari 9 km/jam (6,5 menit/km)', 13.0],
    ['Lari 10 km/jam (6 menit/km)', 14.8],
    ['Lari lintas alam', 9.3],
    ['Lari maraton', 13.3],
    ['Lari tangga naik', 15.0],
    ['Lari santai (jogging)', 7.5],
    ['Jalan kaki santai', 3.3],
    ['Padel kompetitif', 8.0],
    ['Padel santai', 6.0],
    ['Futsal', 7.8],
    ['Sepak bola kompetisi', 9.5],
    ['Sepak bola santai', 7.0],
    ['Renang santai', 6.0],
    ['Bersepeda santai', 6.8],
    ['Skipping (lompat tali)', 11.8],
    ['Tenis (ganda)', 6.0],
    ['Tenis (tunggal)', 8.0],
    ['Voli (kompetisi)', 6.0],
    ['Yoga', 2.5],
    ['Angkat beban (sedang)', 3.5],
  ];

  function exerciseKcal(met, minutes) {
    const w = db.profile ? db.profile.weight : 70;
    return Math.round(met * 3.5 * w / 200 * minutes);
  }

  // Latihan tambahan hari ini. Kalorinya menambah target harian, bukan mengurangi kalori makan.
  function dayExercise(d) {
    return db.exercise[d] || [];
  }

  function exerciseKcalOf(d) {
    return dayExercise(d).reduce((t, e) => t + e.kcal, 0);
  }

  function exerciseCard() {
    const list = dayExercise(day);
    const total = exerciseKcalOf(day);
    const rows = list.map((e, i) => `
      <div class="wrow">
        <span>${esc(e.name)} · ${e.min} menit</span>
        <b>+${fmt(e.kcal)} kkal</b>
        <button class="ghost danger" data-act="delEx" data-i="${i}">Hapus</button>
      </div>`).join('');
    return `<section class="card">
      <div class="whead">
        <div><h3>Olahraga tambahan</h3><p class="muted">Kalori yang terbakar menambah target harian · +${fmt(total)} kkal</p></div>
      </div>
      <form id="exForm" class="exform">
        <label>Olahraga<select name="ex">${SPORTS.map((e, i) => `<option value="${i}">${esc(e[0])} (MET ${e[1]})</option>`).join('')}</select></label>
        <label>Durasi (menit)<input name="min" inputmode="numeric" value="40"></label>
        <button class="btn full" type="submit">Tambah olahraga</button>
      </form>
      ${rows || '<p class="muted">Belum ada olahraga tercatat hari ini.</p>'}
    </section>`;
  }

  function addExercise(f) {
    const d = new FormData(f);
    const e = SPORTS[Number(d.get('ex'))];
    const min = num(d.get('min'));
    if (!e || !min) return toast('Isi durasi dulu');
    (db.exercise[day] ||= []).push({ name: e[0], met: e[1], min, kcal: exerciseKcal(e[1], min) });
    save();
    render();
    toast('Olahraga ditambahkan');
  }

  function delExercise(i) {
    const list = db.exercise[day] || [];
    list.splice(Number(i), 1);
    if (!list.length) delete db.exercise[day];
    save();
    render();
  }

  const slotOf = m => {
    if (m.slot) return m.slot;
    const h = parseInt(m.time, 10);
    return h < 10 ? 'Sarapan' : h < 15 ? 'Makan Siang' : h < 18 ? 'Camilan' : 'Makan Malam';
  };
  const slotNow = () => slotOf({ time: nowTime() });

  const IF_DEFAULT = { on: false, plan: '16:8', start: '20:00', recap: '', done: '' };

  const base = () => ({
    profile: null,
    days: {},
    weights: [],
    water: {},
    exercise: {},
    if: { ...IF_DEFAULT },
    gym: { freq: 3 },
    sched: {},
    ai: { provider: 'gemini', model: PROVIDERS.gemini.model, key: '' },
  });

  function load() {
    try {
      return { ...base(), ...JSON.parse(localStorage.getItem(STORE)) };
    } catch (e) {
      return base();
    }
  }

  function save() {
    localStorage.setItem(STORE, JSON.stringify(db));
  }

  let db = load();
  let tab = db.profile ? 'today' : 'profile';
  let day;
  let sh = null; // state of the open add/edit sheet
  let foodList = [];
  let foodTimer;
  let foodSeq = 0;

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => {
    const n = parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  };
  const r1 = n => Math.round(n * 10) / 10;
  const fmt = n => Math.round(n).toLocaleString('id-ID');
  const ymd = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  day = ymd(new Date());
  const parseYmd = s => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const shiftDay = (s, n) => {
    const d = parseYmd(s);
    d.setDate(d.getDate() + n);
    return ymd(d);
  };
  const dayLabel = s => parseYmd(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = s => parseYmd(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const nowTime = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const sumItems = items => items.reduce((t, i) => {
    for (const k of KEYS) t[k] += i[k] || 0;
    return t;
  }, { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 });

  function calc(p) {
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'L' ? 5 : -161);
    const tdee = bmr * p.activity;
    const floor = p.sex === 'L' ? 1500 : 1200;
    const raw = Math.round(tdee - p.goal);
    const kcal = Math.max(floor, raw);
    const protein = Math.round(1.6 * p.weight);
    const fat = Math.round(kcal * 0.25 / 9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    const fiber = Math.round(14 * kcal / 1000);
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, fat, carbs, fiber, floored: kcal !== raw ? floor : 0 };
  }

  function findMeal(id) {
    for (const s in db.days) {
      const meal = db.days[s].find(m => m.id === id);
      if (meal) return { day: s, meal };
    }
    return null;
  }

  function upsertWeight(date, kg) {
    db.weights = db.weights.filter(w => w.date !== date).concat({ date, kg }).sort((a, b) => a.date.localeCompare(b.date));
  }

  // ---------- AI analysis ----------

  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const big = Math.max(img.width, img.height);
        const draw = (max, q) => {
          const k = Math.min(1, max / big);
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k);
          c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          return c.toDataURL('image/jpeg', q);
        };
        resolve({ b64: draw(1024, 0.85).split(',')[1], thumb: draw(200, 0.7) });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Foto tidak bisa dibuka'));
      };
      img.src = url;
    });
  }

  async function analyze(b64, hint) {
    const ai = db.ai;
    if (!ai.key) throw new Error('API key belum diisi. Buka Profil > Pengaturan AI.');
    const text = PROMPT + (hint ? `\nKeterangan dari pengguna: ${hint}` : '');
    let raw = '';
    if (ai.provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': ai.key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: ai.model,
          max_tokens: 1024,
          messages: [{
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } },
              { type: 'text', text },
            ],
          }],
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Gagal menghubungi Anthropic');
      raw = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ai.model)}:generateContent`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': ai.key },
        body: JSON.stringify({
          contents: [{ parts: [{ text }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Gagal menghubungi Gemini');
      raw = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    }
    const s = raw.indexOf('{');
    const e = raw.lastIndexOf('}');
    if (s < 0 || e < 0) throw new Error('Balasan AI tidak bisa dibaca. Coba foto lain.');
    const data = JSON.parse(raw.slice(s, e + 1));
    return (data.items || []).map(i => ({
      name: String(i.name || 'Makanan'),
      kcal: num(i.kcal),
      protein: num(i.protein),
      fat: num(i.fat),
      carbs: num(i.carbs),
      fiber: num(i.fiber),
    }));
  }

  // ---------- Food search (local list + Open Food Facts) ----------

  const STOP = new Set(['dan', 'dengan', 'yang', 'sama', 'isian', 'isi', 'gram', 'porsi', 'satu', 'buah', 'untuk', 'dari', 'makan', 'tadi', 'saya', 'aku', 'ada', 'tidak', 'pakai', 'sekitar', 'kira', 'kurang', 'lebih']);

  function searchWords(q) {
    return q.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w.length >= 3 && !STOP.has(w));
  }

  function searchLocal(q) {
    const ws = searchWords(q);
    return FOOD_DB
      .map(f => ({ f, hit: ws.filter(w => f[0].toLowerCase().includes(w)).length }))
      .filter(x => x.hit > 0)
      .sort((a, b) => b.hit - a.hit)
      .slice(0, 8)
      .map(({ f }) => ({
        name: f[0], kcal: f[1], protein: f[2], fat: f[3], carbs: f[4], fiber: f[5], portion: f[6], grams: f[7], src: 'Lokal',
      }));
  }

  async function searchOff(q) {
    const terms = searchWords(q).join(' ');
    if (!terms) return [];
    const url = 'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=8&search_terms=' + encodeURIComponent(terms);
    const r = await fetch(url);
    if (!r.ok) throw new Error('Pencarian internet gagal');
    const j = await r.json();
    return (j.products || [])
      .filter(p => p.product_name && p.nutriments && p.nutriments['energy-kcal_100g'] != null)
      .map(p => {
        const n = p.nutriments;
        const g = parseFloat(String(p.serving_size || '').match(/(\d+(?:[.,]\d+)?)\s*g\b/)?.[1]?.replace(',', '.'));
        return {
          name: p.product_name + (p.brands ? ` (${p.brands.split(',')[0]})` : ''),
          kcal: num(n['energy-kcal_100g']),
          protein: num(n['proteins_100g']),
          fat: num(n['fat_100g']),
          carbs: num(n['carbohydrates_100g']),
          fiber: num(n['fiber_100g']),
          portion: p.serving_size || '',
          grams: g || 0,
          src: 'Internet',
        };
      });
  }

  // Warna makanan: merah = tinggi kalori, kuning = masih aman, hijau = bagus untuk diet.
  // Minuman manis (gula/karbohidrat tinggi) tidak otomatis hijau walaupun kalorinya kecil.
  function levelOf(it) {
    const t = db.profile ? calc(db.profile).kcal : 2000;
    const kcal = it.kcal || 0;
    const protein = it.protein || 0;
    const fat = it.fat || 0;
    const sugar = (it.carbs || 0) - (it.fiber || 0);
    if (kcal >= Math.max(500, t * 0.28)) return ['high', 'Tinggi kalori'];
    if (kcal <= 60 && sugar < 2) return ['good', 'Bagus diet'];
    if (kcal <= Math.max(150, t * 0.2) && (protein >= 7 || (fat <= 5 && (it.fiber || 0) >= 2))) return ['good', 'Bagus diet'];
    if (sugar >= 10 && protein < 5 && fat < 7) return ['safe', 'Karbo tinggi'];
    return ['safe', 'Masih aman'];
  }

  const LIGHT_KEYS = ['sate ayam', 'dimsum', 'siomay', 'capcay', 'sayur sop', 'nasi kucing', 'nasi bungkus kucingan', 'ayam bakar', 'ikan pepes', 'tempe', 'tahu'];
  function lighterOptions(kcal) {
    const cap = Math.max(250, Math.min(450, kcal * 0.55));
    const out = [];
    for (const k of LIGHT_KEYS) {
      const f = FOOD_DB.find(x => x[0].toLowerCase().includes(k));
      if (!f) continue;
      const p = perPortion({ grams: f[7], kcal: f[1], protein: f[2], fat: f[3], carbs: f[4], fiber: f[5] });
      out.push({ name: f[0], kcal: Math.round(p.kcal), protein: r1(p.protein), fat: r1(p.fat), carbs: r1(p.carbs), fiber: r1(p.fiber) });
    }
    return out.slice(0, 5);
  }

  let tipState = null;

  function confirmHigh(item, commit) {
    const lvl = levelOf(item);
    if (lvl[0] !== 'high' || !db.profile) return commit(item);
    const opts = lighterOptions(item.kcal);
    const t = calc(db.profile).kcal;
    tipState = { item, commit, opts };
    $('#tipCard').innerHTML = `
      <div class="tip-head"><span class="lvl high">Tinggi kalori</span><button class="ghost" data-act="tipClose">Tutup</button></div>
      <h3>${esc(item.name)}</h3>
      <p class="muted">${fmt(item.kcal)} kkal, sekitar ${Math.round(item.kcal / t * 100)}% dari target harianmu. Mau ganti yang lebih ringan?</p>
      <div class="tip-opts">${opts.map((o, i) => `<button class="tip-opt" data-act="tipPick" data-i="${i}"><b>${esc(o.name)}</b><small>${fmt(o.kcal)} kkal · P ${r1(o.protein)} g</small></button>`).join('')}</div>
      <button class="btn full" data-act="tipKeep">Tetap tambahkan</button>
      <p class="muted">Merah = tinggi kalori, kuning = masih aman, hijau = bagus untuk diet.</p>`;
    $('#tip').classList.remove('hidden');
  }

  function closeTip() {
    $('#tip').classList.add('hidden');
    tipState = null;
  }

  function tipKeep() {
    const s = tipState;
    closeTip();
    if (s) s.commit(s.item);
  }

  function tipPick(i) {
    const s = tipState;
    const o = s && s.opts[Number(i)];
    closeTip();
    if (!s || !o) return;
    s.commit({ name: o.name, kcal: o.kcal, protein: o.protein, fat: o.fat, carbs: o.carbs, fiber: o.fiber });
  }

  function adviceCard() {
    if (!db.profile) return '';
    const d = ymd(new Date());
    const t = calc(db.profile);
    const s = sumItems((db.days[d] || []).flatMap(m => m.items));
    const left = t.kcal + exerciseKcalOf(d) - s.kcal;
    const h = new Date().getHours();
    const tips = [];
    if (h < 15 && s.protein < t.protein * 0.6) tips.push(['good', 'Hijau', 'Tambahkan protein siang ini', 'Ayam, ikan, telur, tempe atau yogurt, supaya malam tidak perlu makan berat.']);
    if (left < t.kcal * 0.3) tips.push(['high', 'Merah', `Sisa ${fmt(Math.max(0, left))} kkal`, 'Pilih makan malam ringan: sayur sop, capcay, dimsum, siomay atau nasi kucingan.']);
    if (s.fiber < t.fiber * 0.5) tips.push(['safe', 'Kuning', 'Serat masih kurang', 'Tambah sayur atau buah segar hari ini.']);
    if (!tips.length) tips.push(['good', 'Hijau', 'Pola makanmu sudah baik', 'Jaga porsi dan tambah protein di tiap waktu makan.']);
    return `<section class="card advice">
      <h3>Edukasi hari ini</h3>
      ${tips.slice(0, 2).map(([, label, title, body]) => `<div class="advice-row"><span class="lvl ${label.toLowerCase() === 'merah' ? 'high' : label.toLowerCase() === 'kuning' ? 'safe' : 'good'}">${label}</span><div><b>${title}</b><small>${body}</small></div></div>`).join('')}
      <p class="muted">Warna makanan: merah = tinggi kalori, kuning = masih aman, hijau = bagus untuk diet.</p>
    </section>`;
  }

  function paintFood(list, note) {
    foodList = list;
    const rows = list.map((f, i) => {
      const per = perPortion(f);
      const lvl = levelOf(per);
      return `
      <div class="item">
        <b><i class="dot ${lvl[0]}"></i>${esc(f.name)}</b> <span class="muted">· ${f.src}</span>
        <div class="muted">per 100 g: ${fmt(f.kcal)} kkal · P ${r1(f.protein)} · L ${r1(f.fat)} · K ${r1(f.carbs)} g · <span class="lvltxt ${lvl[0]}">${lvl[1]}</span></div>
        <div class="row" style="margin-top:8px">
          <input id="fg${i}" inputmode="decimal" value="${f.grams || 100}" style="flex:none;width:90px">
          <span class="muted">g${f.portion ? ` (${esc(f.portion)})` : ''}</span>
        </div>
        <div class="row" style="margin-top:6px">
          <button class="ghost" data-act="frac" data-i="${i}" data-f="0.25">¼</button>
          <button class="ghost" data-act="frac" data-i="${i}" data-f="0.5">½</button>
          <button class="ghost" data-act="frac" data-i="${i}" data-f="1">1</button>
          <button class="ghost" data-act="addFood" data-i="${i}">+ Tambah</button>
        </div>
      </div>`;
    }).join('');
    $('#foodRes').innerHTML = rows + (note ? `<p class="muted">${note}</p>` : '');
  }

  // Kolom pencarian dikosongkan sendiri supaya tidak perlu menghapus teks lama.
  const SEARCH_IDLE_MS = 12000;
  const searchIdle = new Map();
  function clearSearchLater(id, reset) {
    clearTimeout(searchIdle.get(id));
    searchIdle.set(id, setTimeout(() => {
      const input = document.getElementById(id);
      if (!input) return;
      if (input.value !== '') {
        input.value = '';
        reset('');
      }
    }, SEARCH_IDLE_MS));
  }

  function onFoodQuery(text) {
    const q = text.trim();
    const seq = ++foodSeq;
    clearTimeout(foodTimer);
    if (!q) return paintFood([], '');
    const local = searchLocal(q);
    paintFood(local, '');
    if (q.length < 3) return;
    foodTimer = setTimeout(async () => {
      try {
        const all = local.concat(await searchOff(q));
        if (seq === foodSeq) paintFood(all, all.length ? '' : 'Makanan tidak ditemukan. Tambah manual di bawah.');
      } catch (e) {
        if (seq === foodSeq) paintFood(local, 'Pencarian internet tidak tersedia. Hasil lokal tetap bisa dipakai.');
      }
    }, 500);
    clearSearchLater('foodQ', q2 => onFoodQuery(q2));
  }

  function addFood(i) {
    const f = foodList[i];
    const g = num(document.getElementById('fg' + i).value);
    if (!f || !g) return toast('Isi jumlah gram dulu');
    const k = g / 100;
    const item = {
      name: `${f.name} (${Math.round(g)} g)`,
      kcal: Math.round(f.kcal * k),
      protein: r1(f.protein * k),
      fat: r1(f.fat * k),
      carbs: r1(f.carbs * k),
      fiber: r1(f.fiber * k),
    };
    confirmHigh(item, it => {
      if (!sh.items.length && SNACK_RE.test(f.name)) {
        sh.slot = 'Camilan';
        const sel = document.getElementById('slotSel');
        if (sel) sel.value = 'Camilan';
      }
      sh.items.push(it);
      foodList = [];
      renderSheet();
      toast('Ditambahkan ke rincian');
    });
  }

  // ---------- Views ----------

  const EMO = [
    [/montblanc|dirty latte|mocktail/i, '🥤'], [/good day|torabika|kapal api|nescafe|energen|nutrisari/i, '☕'],
    [/jahe|wedang/i, '🫖'], [/bajigur|bandrek/i, '🥥'], [/sate/i, '🍢'], [/tengkleng|tongseng|gulai/i, '🍲'], [/softdough|cranberry|sourdough/i, '🍞'], [/cookies/i, '🍪'],
    [/pai/i, '🥧'], [/nastar|putri salju|lidah kucing/i, '🍪'], [/kue/i, '🍩'],
    [/tahu bakso/i, '🍢'], [/sosis/i, '🌭'], [/sop/i, '🥣'], [/tahu crispy/i, '🍢'], [/kripik|keripik/i, '🍟'],
    [/gendar|puli/i, '🍙'], [/pecel|kupat tahu|tahu tek/i, '🥗'],
    [/crackers|biskuit/i, '🍘'], [/roti|bagelen|bluder|sisir/i, '🍞'],
    [/kebab/i, '🥙'], [/molen/i, '🍌'], [/bakpao/i, '🥟'], [/siomay|batagor/i, '🥟'], [/es krim|mixue|boba|milk tea|thai tea/i, '🧋'],
    [/whey|isolate|isolene|l-men|evolene|rimbalife|provus|vectorlabs|gold standard|muscle first|truiso/i, '🥛'],
    [/chitato|qtela|kusuka|pringles|keripik/i, '🍟'],
    [/nabati|beng-beng|silverqueen|pocky|oreo|sari roti|sobek|onigiri|sosis|fitbar|soyjoy|oat choco/i, '🍫'],
    [/pempek|bandeng|pepes/i, '🐟'], [/martabak|klepon|onde|lapis legit/i, '🥞'],
    [/lontong|ketupat/i, '🍙'], [/kerupuk|emping|rempeyek/i, '🍘'], [/singkong|ubi|jagung/i, '🍠'],
    [/gudeg|rawon|gulai|semur|empal|opor|rendang/i, '🍛'],
    [/nasi bakar|berkat|penyetan/i, '🍛'], [/maklor|cilor|cilok|cimol|cilung|cireng|basreng|corndog|takoyaki|croffle/i, '🍢'],
    [/dimsum|hakau|lumpia/i, '🥟'], [/seblak/i, '🌶️'], [/chick roll|katsu/i, '🍔'],
    [/nasi/i, '🍚'], [/mie|mi /i, '🍜'], [/ayam/i, '🍗'], [/burger/i, '🍔'], [/pizza/i, '🍕'],
    [/bakso|soto|bubur/i, '🍲'], [/kopi|teh|jus|cendol|susu|es /i, '🥤'], [/pisang|apel|jeruk|pepaya|alpukat/i, '🍎'],
    [/sayur|kangkung|bayam|gado|capcay|buncis/i, '🥬'], [/roti|donat|kue|bakwan|pastel/i, '🍞'],
  ];
  const mealEmoji = items => {
    const names = items.map(i => i.name).join(' ');
    const hit = EMO.find(([re]) => re.test(names));
    return hit ? hit[1] : '🍽️';
  };

  function mealCard(m) {
    const t = sumItems(m.items);
    const kcal = t.kcal;
    const lvl = levelOf(t);
    const names = m.items.map(i => esc(i.name)).join(', ');
    const slot = slotOf(m);
    return `<article class="meal">
      ${m.thumb ? `<img src="${m.thumb}" alt="">` : `<div class="thumb">${mealEmoji(m.items)}</div>`}
      <div class="meal-body">
        <b>${names}</b>
        <div class="mrow2"><span class="badge">${slotIcon(slot)} ${slot}</span><span class="lvl ${lvl[0]}">${lvl[1]}</span><span class="muted">${m.time} · ${fmt(kcal)} kkal</span></div>
        <div class="actions">
          <button class="ghost" data-act="editMeal" data-id="${m.id}">Ubah</button>
          <button class="ghost danger" data-act="delMeal" data-id="${m.id}">Hapus</button>
        </div>
      </div>
    </article>`;
  }

  function viewToday() {
    if (!db.profile) {
      return `<section class="card"><p>Isi profil dulu untuk menghitung target kalori harianmu.</p>
        <button class="btn full" data-go="profile">Buka Profil</button></section>`;
    }
    const t = calc(db.profile);
    const exKcal = exerciseKcalOf(day);
    const meals = db.days[day] || [];
    const s = sumItems(meals.flatMap(m => m.items));
    const target = t.kcal + exKcal;
    const left = target - s.kcal;
    const pct = Math.min(100, s.kcal / target * 100);
    const isToday = day === ymd(new Date());
    return `
      <div class="athletic-headline">YOUR NUTRITION JOURNEY<br><em>STARTS NOW.</em></div>
      <div class="hello">
        <div><p class="muted">Halo, Ardian</p><b>${isToday ? 'Hari ini' : 'Riwayat'}</b></div>
        <span class="streak">${streak()} hari konsisten</span>
      </div>
      <div class="dnav">
        <button class="roundbtn" data-day="-1">‹</button>
        <span>${dayLabel(day)}</span>
        <button class="roundbtn" data-day="1" ${isToday ? 'disabled' : ''}>›</button>
      </div>
      <button class="search" data-go="katalog">🔍 <span>Cari makanan...</span></button>
      <section class="hero nutrition-hero">
        <div class="nutrition-heading"><div><span class="nutrition-kicker">RINGKASAN HARIAN</span><h3>Nutrisi hari ini</h3></div><button class="link" data-go="stats">Detail ↗</button></div>
        <div class="nutrition-donut" aria-label="Kalori ${fmt(s.kcal)} kkal; protein ${fmt(s.protein)} gram; karbohidrat ${fmt(s.carbs)} gram; lemak ${fmt(s.fat)} gram">
          <div class="donut-cell donut-cal"><small>Kalori</small><b>${fmt(s.kcal)}</b><span>kkal</span></div>
          <div class="donut-cell donut-pro"><small>Protein</small><b>${fmt(s.protein)}</b><span>gram</span></div>
          <div class="donut-cell donut-carb"><small>Karbo</small><b>${fmt(s.carbs)}</b><span>gram</span></div>
          <div class="donut-cell donut-fat"><small>Lemak</small><b>${fmt(s.fat)}</b><span>gram</span></div>
          <div class="donut-center"><strong>${Math.round(pct)}%</strong><small>target</small></div>
        </div>
        <div class="nutrition-footer"><span>${left >= 0 ? 'Sisa' : 'Lebih'} <b>${fmt(Math.abs(left))} kkal</b></span><span>Target ${fmt(target)} kkal</span></div>
        <div class="macro-targets"><span>Protein ${fmt(s.protein)}/${fmt(t.protein)} g</span><span>Karbo ${fmt(s.carbs)}/${fmt(t.carbs)} g</span><span>Lemak ${fmt(s.fat)}/${fmt(t.fat)} g</span></div>
      </section>
      <div class="quick-actions"><button data-act="add"><span>＋</span>Catat makanan</button><button data-act="water" data-ml="250" data-n="Air putih"><span>◉</span>Air +250 ml</button><button data-go="stats"><span>◷</span>Makro</button></div>
      ${camCard()}
      ${adviceCard()}
      ${exerciseCard()}
      ${dayRecap()}
      ${ifDone()}
      ${ifCard()}
      ${schedCard()}
      ${waterCard()}
      <h3>Waktu makan</h3>
      <div class="slots">${SLOTS.map(([n, e]) => `<button class="slot" data-act="slot" data-s="${n}"><span class="sicon">${e}</span><small>${n}</small></button>`).join('')}</div>
      <div class="sec"><h3>Jurnal Makanan Hari Ini</h3><button class="link" data-go="journal">Lihat Semua</button></div>
      ${meals.length ? meals.map(mealCard).join('') : '<section class="card empty"><div class="emo">🍳</div><p><b>Yuk, catat sarapan pertamamu!</b></p><button class="btn full" data-act="slot" data-s="Sarapan">Catat Sarapan</button></section>'}`;
  }

  // Pedoman: 30–35 ml per kg berat badan per hari (Halodoc, mediaperawat 30 cc/kgBB),
  // ditambah 300–500 ml bila berolahraga. Teh dan kopi tanpa gula ikut dihitung sebagai cairan (Mayo Clinic).
  const WATER_DRINKS = [
    ['Air putih', 250, '💧'],
    ['Teh tanpa gula', 200, '🍵'],
    ['Kopi tanpa gula', 200, '☕'],
    ['Americano', 240, '☕'],
    ['Long black', 180, '☕'],
  ];

  function waterTarget(p) {
    const bmi = p.weight / Math.pow(p.height / 100, 2);
    // Pada berat berlebih, dipakai berat badan disesuaikan (berat target + 25% kelebihan).
    const bw = bmi >= 25 && p.target && p.target < p.weight ? p.target + 0.25 * (p.weight - p.target) : p.weight;
    let ml = bw * 33;
    if (p.activity >= 1.725) ml += 500;
    else if (p.activity >= 1.55) ml += 400;
    else if (p.activity >= 1.375) ml += 300;
    return Math.min(4000, Math.max(1500, Math.round(ml / 50) * 50));
  }

  function waterOf(d) {
    return (db.water[d] || []).reduce((t, w) => t + w.ml, 0);
  }

  function waterCard() {
    const t = waterTarget(db.profile);
    const logs = db.water[day] || [];
    const ml = waterOf(day);
    const pct = Math.min(100, ml / t * 100);
    return `<section class="card">
      <div class="whead">
        <div><h3>Air minum</h3><p class="muted">${fmt(ml)} / ${fmt(t)} ml · ${r1(ml / 250)} gelas</p></div>
        <b class="wpct">${Math.round(pct)}%</b>
      </div>
      <div class="bar"><i style="width:${pct.toFixed(1)}%;background:#38BDF8"></i></div>
      <div class="row" style="margin-top:10px">
        <button class="ghost" data-act="water" data-ml="250" data-n="Air putih">+250 ml</button>
        <button class="ghost" data-act="water" data-ml="500" data-n="Air putih">+500 ml</button>
        ${logs.length ? '<button class="ghost danger" data-act="delWater">Batalkan</button>' : ''}
      </div>
      <p class="muted">Minuman tanpa kalori juga dihitung sebagai cairan:</p>
      <div class="pills wrap">${WATER_DRINKS.map(([n, g, e]) => `<button class="pill" data-act="water" data-ml="${g}" data-n="${n}">${e} ${n}</button>`).join('')}</div>
      <p class="muted">Target ${fmt(t)} ml dihitung ${db.profile.target ? 'dari berat badan disesuaikan' : 'dari berat badan'} × 33 ml/kg, ditambah bonus aktivitas. Pedoman 30–35 ml/kg, teh dan kopi tanpa gula tetap dihitung.</p>
    </section>`;
  }

  function addWater(ml, name) {
    (db.water[day] ||= []).push({ id: uid(), name, ml, time: nowTime() });
    save();
    render();
    toast(`${name} +${fmt(ml)} ml`);
  }

  function delWater() {
    const logs = db.water[day] || [];
    const last = logs.pop();
    if (!db.water[day].length) delete db.water[day];
    save();
    render();
    toast(last ? `${last.name} ${fmt(last.ml)} ml dibatalkan` : 'Tidak ada catatan air');
  }

  // ---------- Intermittent fasting ----------
  // Fase puasa dirangkum dari Healthline (3–18 jam), Acetrack (autofagi 16–18 jam)
  // dan Dr. Alexis Shields (pembakaran lemak dan autofagi 16–24 jam).
  const IF_PLANS = [
    ['16:8', 16, '16 jam puasa, 8 jam jendela makan'],
    ['18:6', 18, '18 jam puasa, 6 jam jendela makan'],
    ['20:4', 20, '20 jam puasa, 4 jam jendela makan'],
    ['14:10', 14, '14 jam puasa, 10 jam jendela makan'],
  ];
  const IF_PHASES = [
    [0, 'Kenyang', '🍽️', 'Tubuh memakai energi dari makanan, insulin masih tinggi.'],
    [4, 'Pasca-absorpsi', '🫀', 'Gula darah turun, tubuh memakai cadangan glikogen.'],
    [12, 'Bakar lemak', '🔥', 'Glikogen menipis, tubuh mulai membakar lemak.'],
    [16, 'Ketosis', '⚡', 'Keton naik dan lemak jadi bahan bakar; lapar biasanya mereda.'],
    [18, 'Autofagi', '✨', 'Sel mendaur ulang bagian yang rusak, meningkat setelah 18–24 jam.'],
  ];
  const IF_CHEER = [
    'Tarik napas pelan, tubuh sedang berbenah 🌱',
    'Sedikit lapar itu biasa, kamu sedang melatih disiplin 💪',
    'Air putih dulu, lalu lanjutkan harimu 💧',
    'Kamu lebih kuat dari godaan sore ini 🌤️',
    'Satu jam lagi, tetap tenang ya 🌙',
    'Tubuhmu berterima kasih untuk istirahat ini ✨',
  ];
  const IF_QUOTES = [
    ['Puasa adalah cara paling sederhana dan paling pasti untuk memaksa tubuh membakar gula.', 'Jason Fung, The Diabetes Code'],
    ['Puasa adalah cara tercepat dan paling efisien untuk menurunkan insulin.', 'Jason Fung'],
    ['Stay hard!', 'David Goggins'],
    ["Delay, don't deny.", 'Gin Stephens, Delay, Don’t Deny'],
    ['Motivasi datang dan pergi, disiplin yang tinggal. Pilih disiplin.', 'semangat ala David Goggins'],
  ];

  function ifCfg() {
    return { ...IF_DEFAULT, ...(db.if || {}) };
  }

  function ifPlanOf(key) {
    return IF_PLANS.find(p => p[0] === key) || IF_PLANS[0];
  }

  const hhmm = d => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  const dur = ms => {
    const t = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
  };

  function ifPhaseOf(hours) {
    let ph = IF_PHASES[0];
    for (const p of IF_PHASES) if (hours >= p[0]) ph = p;
    return ph;
  }

  const IF_EAT_PHASE = [0, 'Jendela makan', '🍽️', 'Insulin naik, tubuh memakai energi dari makanan dan menyimpan cadangan.'];
  const ifNowPhase = st => (st.fasting ? ifPhaseOf(st.fastHours) : IF_EAT_PHASE);
  const ifNowLabel = st => `${ifNowPhase(st)[1]} · jam ${Math.floor(st.fasting ? st.fastHours : st.eatHours)}`;

  function ifState(now = new Date()) {
    const s = ifCfg();
    const plan = ifPlanOf(s.plan);
    const [h, m] = s.start.split(':').map(Number);
    const anchor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h || 20, m || 0, 0, 0);
    const start = now < anchor ? new Date(anchor.getTime() - 864e5) : anchor;
    const fastEnd = new Date(start.getTime() + plan[1] * 36e5);
    const eatEnd = new Date(start.getTime() + 864e5);
    const fasting = now < fastEnd;
    return {
      fasting, plan, start, fastEnd, eatEnd,
      left: fasting ? fastEnd - now : eatEnd - now,
      pct: fasting ? (now - start) / (fastEnd - start) : (now - fastEnd) / (eatEnd - fastEnd),
      fastHours: (now - start) / 36e5,
      eatHours: Math.max(0, (now - fastEnd) / 36e5),
    };
  }

  function ifCheer() {
    return IF_CHEER[(parseYmd(ymd(new Date())).getDate() + new Date().getHours()) % IF_CHEER.length];
  }

  function ifCard() {
    const s = ifCfg();
    if (!s.on) {
      return `<section class="card">
        <div class="whead"><div><h3>Puasa IF 🌙</h3><p class="muted">Timer puasa, jendela makan, dan fase pembakaran lemak.</p></div></div>
        <button class="btn full" data-act="if">Atur timer puasa</button>
      </section>`;
    }
    const st = ifState();
    const ph = ifNowPhase(st);
    const C = 2 * Math.PI * 40;
    const cheer = st.fasting ? ifCheer() : 'Jendela makan dibuka, selamat makan! 🎉';
    return `<section class="ifcard ${st.fasting ? 'fast' : 'eat'}" id="ifCard">
      <div class="ifhead">
        <div><p>${st.fasting ? 'Sedang puasa' : 'Jendela makan'}</p><b>${st.plan[0]} · ${st.plan[2]}</b></div>
        <span class="ifpill">${st.fasting ? '🌙 Puasa' : '🍽️ Makan'}</span>
      </div>
      <div class="ifmain">
        <div>
          <b id="ifTimer">${dur(st.left)}</b>
          <small id="ifSub">${st.fasting ? 'Sisa waktu puasa' : 'Sisa jendela makan'}</small>
          <small id="ifWin">${st.fasting ? `Jendela makan ${hhmm(st.fastEnd)}–${hhmm(st.eatEnd)}` : `Puasa berikutnya ${hhmm(st.eatEnd)}`}</small>
        </div>
        <div class="ifring">
          <svg viewBox="0 0 100 100"><circle class="rtrack" cx="50" cy="50" r="40"/><circle class="rfill" id="ifRing" cx="50" cy="50" r="40" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - st.pct)).toFixed(1)}" transform="rotate(-90 50 50)"/></svg>
          <b id="ifPct">${Math.round(st.pct * 100)}%</b>
        </div>
      </div>
      <div class="ifphase"><span id="ifIcon">${ph[2]}</span><div><b id="ifPhase">${ifNowLabel(st)}</b><small id="ifDesc">${ph[3]}</small></div></div>
      <p class="ifcheer" id="ifCheer">${cheer}</p>
      <div class="ifacts">
        <button class="ghost" data-act="if">Lihat fase & atur</button>
        <button class="ghost danger" data-act="ifOff">Batalkan</button>
      </div>
    </section>`;
  }

  function ifDone() {
    const s = ifCfg();
    if (!s.on) return '';
    const st = ifState();
    if (st.fasting || s.done === ymd(st.start)) return '';
    db.if = { ...s, done: ymd(st.start) };
    save();
    return `<section class="card recap ok"><h3>🎉 Selamat, puasa selesai!</h3>
      <p class="muted">Kamu berhasil puasa ${st.plan[0].split(':')[0]} jam. Jendela makan dibuka ${hhmm(st.fastEnd)}–${hhmm(st.eatEnd)}.</p>
      <p class="quote">“Stay hard!”</p><p class="muted">— David Goggins</p></section>`;
  }

  function dayRecap() {
    const s = ifCfg();
    const prev = shiftDay(ymd(new Date()), -1);
    if (!db.profile || s.recap === prev) return '';
    const k = sumItems((db.days[prev] || []).flatMap(m => m.items)).kcal;
    if (!k) return '';
    db.if = { ...s, recap: prev };
    save();
    const t = calc(db.profile).kcal;
    const ok = k <= t;
    const [q, who] = IF_QUOTES[(parseYmd(prev).getDate()) % IF_QUOTES.length];
    return `<section class="card recap ${ok ? 'ok' : ''}">
      <h3>${ok ? '🎉 Kalori kemarin tepat!' : '💪 Kemarin sedikit lebih'}</h3>
      <p class="muted">${shortDate(prev)}: ${fmt(k)} kkal dari target ${fmt(t)} kkal${ok ? ', sesuai target' : ', mulai lagi hari ini'}.</p>
      <p class="quote">“${q}”</p><p class="muted">— ${who}</p>
    </section>`;
  }

  function renderIfSheet() {
    const s = ifCfg();
    const st = ifState();
    const rows = IF_PHASES.map(([h, name, icon, desc]) => {
      const at = new Date(st.start.getTime() + h * 36e5);
      const done = st.fastHours >= h;
      return `<div class="phase ${done ? 'on' : ''}"><span>${hhmm(at)}</span><b>${icon} ${name} · jam ${h}</b><p class="muted">${desc}</p></div>`;
    }).join('');
    $('#sheetBody').innerHTML = `
      <form id="ifForm">
        <label class="switch"><span>Aktifkan timer puasa IF</span><input type="checkbox" name="on" ${s.on ? 'checked' : ''}></label>
        <label>Pola<select name="plan">${IF_PLANS.map(p => `<option value="${p[0]}" ${p[0] === s.plan ? 'selected' : ''}>${p[0]} — ${p[2]}</option>`).join('')}</select></label>
        <label>Jam mulai puasa<input type="time" name="start" value="${s.start}"></label>
        <button class="btn full" type="submit">Simpan timer</button>
      </form>
      ${s.on ? '<button class="ghost danger full" data-act="ifOff">Batalkan program IF</button>' : ''}
      <h3>Fase puasa</h3>
      ${rows}
      <p class="muted">Fase dirangkum dari Healthline (3–18 jam), Acetrack (autofagi 16–18 jam) dan Dr. Alexis Shields (pembakaran lemak dan autofagi 16–24 jam). Bukan saran medis; hentikan puasa bila lemas atau pusing.</p>`;
  }

  function ifOff() {
    if (!ifCfg().on) return;
    if (!confirm('Batalkan program puasa IF? Polanya disimpan, jadi nanti bisa diaktifkan lagi.')) return;
    db.if = { ...ifCfg(), on: false, recap: '', done: '' };
    save();
    closeSheet();
    render();
    toast('Program IF dibatalkan');
  }

  function saveIf(f) {
    const d = new FormData(f);
    db.if = { ...ifCfg(), on: d.get('on') === 'on', plan: d.get('plan'), start: d.get('start') || '20:00', done: '' };
    save();
    closeSheet();
    render();
    toast(db.if.on ? 'Timer puasa IF aktif' : 'Timer puasa IF dimatikan');
  }

  let ifTicker = null;
  let ifLastFast = null;

  function stopIfTick() {
    if (ifTicker) clearInterval(ifTicker);
    ifTicker = null;
  }

  function paintIf(st) {
    const t = $('#ifTimer');
    if (!t) return stopIfTick();
    const ph = ifNowPhase(st);
    t.textContent = dur(st.left);
    const C = 2 * Math.PI * 40;
    const ring = $('#ifRing');
    if (ring) ring.setAttribute('stroke-dashoffset', (C * (1 - st.pct)).toFixed(1));
    const pct = $('#ifPct');
    if (pct) pct.textContent = `${Math.round(st.pct * 100)}%`;
    const phEl = $('#ifPhase');
    if (phEl) phEl.textContent = ifNowLabel(st);
    const ico = $('#ifIcon');
    if (ico) ico.textContent = ph[2];
    const desc = $('#ifDesc');
    if (desc) desc.textContent = ph[3];
    const win = $('#ifWin');
    if (win) win.textContent = st.fasting ? `Jendela makan ${hhmm(st.fastEnd)}–${hhmm(st.eatEnd)}` : `Puasa berikutnya ${hhmm(st.eatEnd)}`;
    const sub = $('#ifSub');
    if (sub) sub.textContent = st.fasting ? 'Sisa waktu puasa' : 'Sisa jendela makan';
  }

  function startIfTick() {
    stopIfTick();
    ifLastFast = ifState().fasting;
    ifTicker = setInterval(() => {
      const st = ifState();
      if (st.fasting !== ifLastFast) {
        ifLastFast = st.fasting;
        if (!st.fasting) toast('🎉 Selamat! Jendela puasa selesai. Selamat makan!');
        return render();
      }
      paintIf(st);
    }, 1000);
    paintIf(ifState());
  }

  // ---------- Jadwal harian & program gym ----------
  // Hari kerja (Senin–Jumat), tanpa agenda gym karena gym ditambahkan sesuai program.
  const DAY_MAIN = [
    ['0430', '04.30', 'Bangun & minum 500 ml air', '🌅'],
    ['0500', '05.00–05.40', 'Jalan cepat 30–40 menit', '🚶', 'Bila hujan: kopi hitam tanpa gula, 2 telur rebus/dadar, stretching 10–15 menit.'],
    ['0540', '05.40–05.50', 'Pendinginan & stretching', '🧘'],
    ['0600', '06.00', 'Mandi', '🚿'],
    ['0630', '06.30', 'Antar anak & absen', '🚗'],
    ['0715', '07.15–08.00', 'Pulang, santai atau power nap maks 20 menit', '🏠', 'Hindari tidur lama di pagi hari.'],
    ['0815', '08.15', 'Berangkat kerja', '🏢'],
    ['1000', '10.00–10.30', 'Pulang kerja & snack pagi', '🍎', 'Apel/pir + telur rebus, Greek yogurt tanpa gula, atau pisang + segenggam kacang. Hindari gorengan dan makanan manis.'],
    ['1200', '12.00', 'Jemput anak', '🚗'],
    ['1215', '12.15', 'Makan siang', '🍚', 'Nasi 100–150 g, ayam/ikan, tempe/tahu, sayur banyak.'],
    ['1315', '13.15', 'Berangkat ke kantor', '🏢'],
    ['1345', '13.45–14.00', 'Pulang', '🏠'],
    ['1400', '14.00', 'Bila lapar: whey protein, 2 telur, atau dada ayam', '🥚'],
  ];
  // Sabtu: tidak antar/jemput anak, jadi waktu pagi lebih longgar.
  const SAT_PLAN = DAY_MAIN.filter(p => !['0630', '0715', '1200'].includes(p[0]));
  // Minggu: libur kerja, tidak antar/jemput anak, khusus rekreasi dan rest day.
  const SUN_PLAN = [
    ['0430', '04.30', 'Bangun & minum 500 ml air', '🌅'],
    ['0530', '05.30–06.30', 'Jalan pagi santai', '🚶', 'Nikmati pagi tanpa terburu-buru.'],
    ['0700', '07.00', 'Sarapan santai bersama keluarga', '🍳'],
    ['0900', '09.00–11.30', 'Rekreasi keluarga', '🎡', 'Taman, mall, atau jalan-jalan. Tidak ada kerja, antar anak, atau jemput anak.'],
    ['1200', '12.00', 'Makan siang', '🍚'],
    ['1400', '14.00–15.30', 'Rest day / power nap', '😴', 'Tidur cukup, badan dipakai untuk pemulihan.'],
    ['1600', '16.00', 'Makan sore', '🍽️'],
    ['1830', '18.30', 'Waktu keluarga di rumah', '🏠'],
    ['2030', '20.30', 'Stop scrolling HP & siapkan tidur', '📵'],
    ['2100', '21.00', 'Tidur (target 7,5 jam)', '😴'],
  ];
  const DAY_TAIL = [
    ['1600', '16.00', 'Makan sore', '🍽️', 'Protein, sayur, nasi secukupnya.'],
    ['1830', '18.30–19.00', 'Bila masih lapar: telur, tempe, tahu, yogurt, buah', '🌙'],
    ['2030', '20.30', 'Stop scrolling HP & siapkan tidur', '📵'],
    ['2100', '21.00', 'Tidur (target 7,5 jam)', '😴'],
  ];

  function dayPlan(d) {
    const wd = parseYmd(d).getDay();
    if (wd === 0) return SUN_PLAN;
    const g = sessionFor(d);
    const gym = g === SESSIONS.rest
      ? ['1500', '15.00', 'Istirahat, jalan santai', '🌤️', 'Hari tanpa gym, cukup jalan santai dan tidur cukup.']
      : ['1500', '15.00–15.45', `Gym · ${g.n}`, '🏋️', 'RPE 7–8, jangan sampai gagal di setiap set.'];
    if (wd === 6) return SAT_PLAN.concat([gym], DAY_TAIL);
    return DAY_MAIN.concat([gym], DAY_TAIL);
  }

  // [nama, set×repetisi, otot, gambar, cara]
  const EXERCISES = {
    bench: ['Bench Press', '3×8–10', 'Dada, trisep, bahu depan', 'pushH', 'Turunkan bar ke dada dengan siku 45°, dorong sampai lurus tanpa mengunci siku keras.'],
    dbBench: ['DB Bench Press', '3×8–10', 'Dada, trisep', 'pushH', 'Dumbbell di samping dada, dorong ke atas sampai hampir bertemu.'],
    inclineDb: ['Incline DB Press', '3×10–12', 'Dada atas, bahu depan', 'pushH', 'Bangku 30–45°, tekan dumbbell ke atas, jangan saling membentur.'],
    chestPress: ['Chest Press Machine', '3×10', 'Dada, trisep', 'pushH', 'Gagang sejajar dada, dorong penuh lalu turun perlahan.'],
    inclineChest: ['Incline Chest Press', '2×12', 'Dada atas', 'pushH', 'Punggung menempel, dorong ke depan atas tanpa mengangkat bahu.'],
    shoulderPress: ['Shoulder Press', '2×10–12', 'Bahu, trisep', 'pushV', 'Perut kencang, dorong sampai lurus, jangan menekuk punggung.'],
    latRaise: ['Lateral Raise', '3×15', 'Bahu samping', 'raise', 'Angkat dengan siku sedikit bengkok, berhenti sejajar bahu.'],
    latPulldown: ['Lat Pulldown', '3×10–12', 'Punggung, bisep', 'pullV', 'Tarik bar ke dada atas, dada naik, jangan mengayun badan.'],
    pullUp: ['Assisted Pull Up', '3×10', 'Punggung, bisep', 'pullV', 'Tarik dada ke arah bar, turun perlahan sampai lengan lurus.'],
    row: ['Seated Cable Row', '3×10–12', 'Punggung, bisep', 'pullH', 'Tarik ke perut, siku rapat, punggung tetap tegak.'],
    seatedRow: ['Seated Row', '3×10', 'Punggung tengah', 'pullH', 'Dada terbuka, tarik gagang ke arah perut.'],
    facePull: ['Face Pull', '2×15', 'Punggung atas, bahu belakang', 'pullH', 'Tarik tali ke arah dahi dengan siku tinggi.'],
    triPush: ['Triceps Pushdown', '2×12–15', 'Trisep', 'arm', 'Siku menempel di sisi tubuh, dorong sampai lurus.'],
    overheadTri: ['Overhead Triceps Extension', '2×12', 'Trisep', 'arm', 'Siku dekat telinga, turun perlahan di belakang kepala.'],
    curl: ['Dumbbell Curl', '2×12–15', 'Bisep', 'arm', 'Siku diam di sisi, angkat tanpa mengayun badan.'],
    hammer: ['Hammer Curl', '2×12', 'Bisep, lengan bawah', 'arm', 'Telapak menghadap satu sama lain, angkat dengan kontrol.'],
    squat: ['Barbell Squat', '3×8–10', 'Kuadrisep, glute, inti', 'lower', 'Bar di punggung, duduk ke belakang, lutut ke luar, dada tetap tegak.'],
    legPress: ['Leg Press', '3×10–12', 'Kuadrisep, glute', 'lower', 'Turun sampai lutut 90°, lutut mengikuti arah kaki.'],
    goblet: ['Goblet Squat', '3×10', 'Kuadrisep, glute, inti', 'lower', 'Dumbbell di dada, duduk ke belakang, lutut ke luar.'],
    rdl: ['Romanian Deadlift', '3×10', 'Hamstring, glute, punggung bawah', 'lower', 'Dorong pinggul ke belakang, bar dekat kaki, punggung lurus.'],
    legCurl: ['Leg Curl', '3×12', 'Hamstring', 'lower', 'Tarik tumit ke glute, jangan angkat pinggul.'],
    legExt: ['Leg Extension', '2×12', 'Kuadrisep', 'lower', 'Luruskan lutut perlahan, turun dengan kontrol.'],
    calf: ['Standing Calf Raise', '3×15', 'Betis', 'lower', 'Naik setinggi mungkin, turun perlahan sampai terasa regang.'],
    seatedCalf: ['Seated Calf Raise', '3×15', 'Betis', 'lower', 'Turunkan tumit dalam-dalam, lalu naik penuh.'],
    lunge: ['Walking Lunge / Split Squat', '2×10 per kaki', 'Kuadrisep, glute', 'lower', 'Langkah jauh, lutut belakang mendekati lantai.'],
    hipThrust: ['Hip Thrust', '3×12', 'Glute, hamstring', 'lower', 'Punggung atas di bangku, dorong pinggul sampai badan lurus.'],
    plank: ['Plank', '3×30–45 detik', 'Inti tubuh', 'plank', 'Siku di bawah bahu, badan lurus, jangan turunkan pinggul.'],
    kneeRaise: ['Hanging Leg Raises', '3×10', 'Perut bawah', 'plank', 'Bergantung, angkat kaki lurus tanpa mengayun badan.'],
    treadmill: ['Treadmill Walk', '3×3 menit', 'Kaki, jantung', 'walk', 'Mulai pelan, naikkan kecepatan sampai napas masih bisa dipakai bicara.'],
    straightArm: ['Straight-Arm Pulldown', '3×12', 'Punggung, trisep', 'arm', 'Lengan hampir lurus, tarik bar ke paha dengan otot punggung.'],
    reversePec: ['Reverse Pec Deck', '3×12', 'Bahu belakang', 'raise', 'Duduk menghadap mesin, buka lengan ke belakang dengan kontrol.'],
    backExt: ['Back Extension', '3×12', 'Punggung bawah, glute', 'lower', 'Turunkan badan perlahan, naik sampai badan lurus tanpa menghentak.'],
    concentration: ['Concentration Curl', '3×10', 'Bisep', 'arm', 'Duduk, siku menempel paha dalam, angkat dumbbell perlahan.'],
    reverseCurl: ['Reverse Curl', '3×12', 'Lengan bawah, bisep', 'arm', 'Pegangan telapak menghadap bawah, angkat bar ke arah dada.'],
    deadHang: ['Dead Hang', '3×20 detik', 'Punggung, lengan, cengkeraman', 'pullV', 'Bergantung dengan lengan lurus, bahu aktif, napas tetap tenang.'],
    walk: ['Jalan santai', '30 menit', 'Kaki, jantung', 'walk', 'Jalan santai, napas tetap nyaman.'],
    mobility: ['Mobilitas', '10 menit', 'Seluruh tubuh', 'stretch', 'Gerakkan sendi perlahan tanpa nyeri.'],
    family: ['Aktivitas bersama keluarga', 'santai', 'Seluruh tubuh', 'walk', 'Bergerak ringan sambil berkumpul.'],
    decline: ['Decline Bench Press', '3×10–12', 'Dada bawah, trisep', 'pushH', 'Bangku menurun, dorong bar dari dada bawah ke atas.'],    fly: ['Chest Fly', '3×12', 'Dada', 'pushH', 'Siku sedikit bengkok, buka lengan lebar lalu rapatkan seperti memeluk.'],
    crossover: ['Cable Crossover', '3×12', 'Dada', 'pushH', 'Tarik gagang dari atas ke bawah depan dada, siku tetap bengkok.'],
    pushUp: ['Push-Up', '3×10–15', 'Dada, trisep, inti', 'pushH', 'Badan lurus, siku menekuk ke belakang, dorong sampai lurus.'],
    deadlift: ['Barbell Deadlift', '3×6–8', 'Punggung, hamstring, glute', 'lower', 'Bar dekat tulang kering, punggung lurus, berdiri dengan pinggul dan lutut.'],
    tbar: ['T-Bar Row', '3×10', 'Punggung tengah', 'pullH', 'Dada tinggi, tarik gagang ke perut, siku dekat badan.'],
    dbRow: ['One-Arm Dumbbell Row', '3×10 per sisi', 'Punggung, bisep', 'pullH', 'Tangan bertumpu di bangku, tarik dumbbell ke pinggang.'],
    frontRaise: ['Front Raise', '3×12', 'Bahu depan', 'raise', 'Angkat lurus ke depan sampai setinggi bahu, turun perlahan.'],
    rearDelt: ['Rear Delt Fly', '3×15', 'Bahu belakang', 'raise', 'Bungkukkan badan, buka lengan ke samping, siku sedikit bengkok.'],
    shrug: ['Shrugs', '3×15', 'Trapezius', 'raise', 'Angkat bahu ke arah telinga, tahan sebentar lalu turun.'],
    bbCurl: ['Barbell Curl', '3×8–10', 'Bisep', 'arm', 'Siku diam di sisi badan, angkat bar tanpa mengayun punggung.'],
    preacher: ['Preacher Curl', '3×10–12', 'Bisep', 'arm', 'Lengan menempel di bantalan, angkat perlahan lalu turun penuh.'],
    cableCurl: ['Cable Curl', '3×12', 'Bisep', 'arm', 'Berdiri tegak, tarik gagang ke atas dengan siku diam.'],
    skull: ['Skull Crushers', '3×10–12', 'Trisep', 'arm', 'Berbaring, siku tetap di tempat, turunkan bar ke dahi lalu luruskan.'],
    dips: ['Dips', '3×8–12', 'Trisep, dada', 'arm', 'Turun sampai siku 90°, dorong ke atas tanpa mengayun.'],
    cgbp: ['Close Grip Bench Press', '3×8–10', 'Trisep, dada', 'pushH', 'Pegangan selebar bahu, siku rapat, dorong sampai lurus.'],
    crunch: ['Crunches', '3×15–20', 'Perut atas', 'plank', 'Punggung bawah menempel, angkat bahu sedikit, jangan menarik leher.'],
    legRaise: ['Leg Raises', '3×12', 'Perut bawah', 'plank', 'Berbaring, angkat kaki lurus sampai 90°, turun perlahan.'],
    hangingLegRaise: ['Hanging Leg Raises', '3×10', 'Perut bawah', 'plank', 'Bergantung, angkat kaki lurus tanpa mengayun badan.'],
    russianTwist: ['Russian Twist', '3×20', 'Perut samping', 'plank', 'Duduk miring, putar badan ke kiri dan kanan dengan kontrol.'],
  };

  const SESSIONS = {
    pushA: { n: 'Push A', l: ['bench', 'inclineDb', 'shoulderPress', 'latRaise', 'triPush', 'overheadTri'] },
    pushB: { n: 'Push B', l: ['decline', 'fly', 'pushUp', 'frontRaise', 'skull', 'cgbp'] },
    pullA: { n: 'Pull A', l: ['latPulldown', 'row', 'shrug', 'curl', 'hammer'] },
    pullB: { n: 'Pull B', l: ['pullUp', 'deadlift', 'tbar', 'dbRow', 'bbCurl', 'cableCurl'] },
    legA: { n: 'Leg A', l: ['legPress', 'rdl', 'legCurl', 'legExt', 'calf', 'plank'] },
    legB: { n: 'Leg B', l: ['squat', 'lunge', 'legCurl', 'seatedCalf', 'kneeRaise', 'crunch'] },
    upper: { n: 'Upper campuran', l: ['bench', 'latPulldown', 'shoulderPress', 'row', 'curl', 'triPush'] },
    chest: { n: 'Chest', l: ['bench', 'inclineDb', 'decline', 'fly', 'crossover', 'pushUp'] },
    back: { n: 'Back', l: ['latPulldown', 'pullUp', 'deadlift', 'row', 'tbar', 'dbRow'] },
    shoulders: { n: 'Shoulders', l: ['shoulderPress', 'latRaise', 'frontRaise', 'rearDelt', 'shrug'] },
    legs: { n: 'Legs', l: ['squat', 'legPress', 'lunge', 'legExt', 'legCurl', 'calf'] },
    arms: { n: 'Biceps + Triceps', l: ['bbCurl', 'curl', 'hammer', 'preacher', 'cableCurl', 'triPush', 'skull', 'overheadTri', 'cgbp'] },
    abs: { n: 'Abs', l: ['crunch', 'legRaise', 'hangingLegRaise', 'plank', 'russianTwist'] },
    full7: { n: 'Full body · Day 7', l: ['treadmill', 'latPulldown', 'row', 'dbRow', 'pullUp', 'straightArm', 'facePull', 'rearDelt', 'reversePec', 'shrug', 'backExt', 'deadlift', 'bbCurl', 'hammer', 'preacher', 'cableCurl', 'concentration', 'reverseCurl', 'deadHang', 'plank'] },
    walk: { n: 'Jalan kaki + mobilitas', l: ['walk', 'mobility'] },
    family: { n: 'Aktivitas keluarga', l: ['family', 'mobility'] },
    rest: { n: 'Istirahat penuh', l: ['walk'] },
  };

  const WEEKS = {
    3: { 1: 'pushA', 2: 'rest', 3: 'pullA', 4: 'rest', 5: 'legA', 6: 'walk', 0: 'rest' },
    4: { 1: 'pushA', 2: 'pullA', 3: 'rest', 4: 'legA', 5: 'upper', 6: 'walk', 0: 'rest' },
    6: { 1: 'pushA', 2: 'pullA', 3: 'legA', 4: 'pushB', 5: 'pullB', 6: 'legB', 0: 'rest' },
    body: { 1: 'chest', 2: 'back', 3: 'shoulders', 4: 'legs', 5: 'arms', 6: 'abs', 0: 'rest' },
  };

  // Gambar dari poster "Full-Body Gym Workout for Men — Day 7" (img/exercise-fullbody.jpg, 1195×1600).
  // Poster berisi 20 kotak (5 kolom × 4 baris); setiap latihan memakai kotaknya sendiri.
  const FB_X = [27, 254, 484, 712, 943];
  const FB_Y = [232, 548, 903, 1253];
  const FB_W = 224;
  const FB_H = [300, 348, 342, 319];
  const FB_CELL = {
    treadmill: [0, 0], latPulldown: [0, 1], row: [0, 2], seatedRow: [0, 2], dbRow: [0, 3], pullUp: [0, 4],
    straightArm: [1, 0], facePull: [1, 1], rearDelt: [1, 2], reversePec: [1, 3], shrug: [1, 4],
    backExt: [2, 0], deadlift: [2, 1], bbCurl: [2, 2], hammer: [2, 3], preacher: [2, 4],
    cableCurl: [3, 0], curl: [3, 1], concentration: [3, 1], reverseCurl: [3, 2], deadHang: [3, 3], plank: [3, 4],
  };

  function shotStyle(id) {
    const at = FB_CELL[id];
    if (!at) return '';
    const W = 1195, H = 1600;
    const [r, c] = at;
    const x = FB_X[c], y = FB_Y[r], w = FB_W, h = FB_H[r];
    const bx = x / W * 100, by = y / H * 100, bw = w / W * 100, bh = h / H * 100;
    return `background-size:${(10000 / bw).toFixed(2)}% ${(10000 / bh).toFixed(2)}%;background-position:${(bx / (100 - bw) * 100).toFixed(2)}% ${(by / (100 - bh) * 100).toFixed(2)}%;aspect-ratio:${w} / ${h}`;
  }

  const GYM_ART = {
    pushH: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><rect x="10" y="46" width="76" height="6" rx="3" fill="#F97316" opacity=".35"/><circle cx="26" cy="40" r="5" fill="currentColor"/><path class="fig" d="M32 42h30"/><path class="fig" d="M38 42V26M54 42V26"/><path class="equip" d="M32 14h28"/><path class="fig" d="M62 42h18"/></svg>`,
    pushV: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="48" cy="14" r="5" fill="currentColor"/><path class="fig" d="M48 20v20"/><path class="fig" d="M42 36V18M54 36V18"/><path class="equip" d="M36 14h24"/><path class="fig" d="M44 40v18M52 40v18"/></svg>`,
    raise: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="48" cy="14" r="5" fill="currentColor"/><path class="fig" d="M48 20v20M44 40v18M52 40v18"/><path class="fig" d="M44 26h-16M52 26h16"/><circle cx="26" cy="26" r="3.5" fill="#F97316"/><circle cx="70" cy="26" r="3.5" fill="#F97316"/></svg>`,
    pullV: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><path class="equip" d="M20 10h56"/><path class="fig" d="M40 12v14M56 12v14"/><circle cx="48" cy="32" r="5" fill="currentColor"/><path class="fig" d="M48 38v14"/><path class="fig" d="M48 52h18"/><path class="fig" d="M40 24h16"/></svg>`,
    pullH: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="32" cy="26" r="5" fill="currentColor"/><path class="fig" d="M32 32v14"/><path class="fig" d="M32 46h22"/><path class="fig" d="M36 36l12-6"/><path class="equip" d="M10 30h14"/></svg>`,
    arm: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="46" cy="14" r="5" fill="currentColor"/><path class="fig" d="M46 20v20M42 40v18M50 40v18"/><path class="fig" d="M44 24v10"/><path class="fig" d="M44 34h9"/><circle cx="62" cy="34" r="4" fill="#F97316"/></svg>`,
    lower: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="48" cy="12" r="5" fill="currentColor"/><path class="fig" d="M48 18v18"/><path class="equip" d="M34 22h28"/><path class="fig" d="M44 28l-8-5M52 28l8-5"/><path class="fig" d="M44 36l-6 12 6 10M52 36l6 12-6 10"/></svg>`,
    plank: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="20" cy="30" r="5" fill="currentColor"/><path class="fig" d="M26 32h40"/><path class="fig" d="M40 32v14M62 32v14"/><path class="equip" d="M14 48h68"/></svg>`,
    walk: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="42" cy="14" r="5" fill="currentColor"/><path class="fig" d="M42 20v16"/><path class="fig" d="M42 26l-10 8M42 26l10 6"/><path class="fig" d="M42 36l-8 14M42 36l10 14"/><path class="equip" d="M74 20v20M68 34l6 6 6-6"/></svg>`,
    stretch: `<svg viewBox="0 0 96 64" class="art" aria-hidden="true"><circle cx="48" cy="14" r="5" fill="currentColor"/><path class="fig" d="M48 20v18"/><path class="fig" d="M48 26L36 18M48 26l12-8"/><path class="fig" d="M44 38v18M52 38v18"/></svg>`,
  };

  // [nama, kkal, protein, lemak, karbo, serat]
  const MENU = {
    Sarapan: [
      ['Oatmeal 60 g + susu 200 ml + pisang + 1 telur', 520, 26, 14, 72, 8],
      ['Nasi 100 g + telur dadar + tumis sayur', 480, 20, 18, 58, 4],
      ['Roti tawar 2 lembar + telur + alpukat', 430, 20, 20, 42, 7],
      ['Bubur ayam 1 mangkuk + telur rebus', 400, 22, 10, 52, 3],
      ['Greek yogurt 200 g + pisang + almond', 380, 24, 12, 42, 5],
    ],
    'Makan Siang': [
      ['Nasi 150 g + ayam bakar 120 g + sayur', 640, 40, 14, 82, 6],
      ['Nasi 120 g + ikan kembung + tempe + sayur', 600, 36, 18, 70, 6],
      ['Nasi 100 g + rendang 80 g + tumis kangkung', 610, 30, 26, 66, 4],
      ['Nasi 120 g + dada ayam goreng + sayur', 590, 42, 16, 66, 5],
      ['Mie ayam 1 porsi + telur rebus', 560, 30, 16, 70, 3],
    ],
    'Makan Malam': [
      ['Dada ayam bakar 150 g + sayur + nasi 80 g', 470, 42, 10, 44, 5],
      ['Ikan lele goreng 120 g + sayur + nasi 80 g', 520, 34, 20, 46, 4],
      ['Oseng tempe 100 g + sayur + nasi 80 g', 470, 24, 18, 46, 6],
      ['Telur 2 butir + tahu + sayur + nasi 80 g', 450, 26, 18, 42, 5],
      ['Ayam goreng 100 g + gado-gado', 520, 32, 22, 40, 6],
    ],
    Camilan: [
      ['Apel + telur rebus', 170, 8, 6, 22, 4],
      ['Yogurt tanpa gula 150 g', 110, 8, 5, 8, 0],
      ['Pisang + segenggam almond', 250, 8, 14, 30, 5],
      ['Pir + telur rebus', 180, 8, 6, 24, 5],
      ['Kacang rebus 50 g', 130, 6, 5, 12, 4],
    ],
  };
  const HEALTH_TIPS = [
    'Jalan kaki setiap pagi.',
    'Gym 3, 4 atau 6 kali seminggu sesuai pilihan.',
    'Protein di setiap waktu makan.',
    'Minum air putih minimal 2,5–3 liter per hari.',
    'Jangan langsung tidur setelah makan.',
    'Batasi kopi instan manis; pilih kopi hitam tanpa gula.',
    'Tidur 21.00–04.30, sekitar 7,5 jam.',
  ];

  const minsOf = k => Number(k.slice(0, 2)) * 60 + Number(k.slice(2));
  const nowMins = () => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  };

  function schedOf(d) {
    return (db.sched && db.sched[d]) || {};
  }

  function saveSched(d, chk) {
    db.sched ||= {};
    if (Object.keys(chk).length) db.sched[d] = chk;
    else delete db.sched[d];
    save();
  }

  function toggleSched(key, d) {
    const chk = { ...schedOf(d) };
    if (chk[key]) delete chk[key];
    else chk[key] = true;
    saveSched(d, chk);
    render();
  }

  function planStats(d) {
    const chk = schedOf(d);
    const list = dayPlan(d);
    const done = list.filter(p => chk[p[0]]).length;
    const next = list.find(p => !chk[p[0]]);
    return { chk, list, done, next, pct: Math.round(done / list.length * 100) };
  }

  // ---------- Program gym (push / pull / leg) ----------
  let exOpen = '';
  let sessOpen = '';
  let menuNow = [];

  function gymFreq() {
    const f = (db.gym || {}).freq;
    return f === 'body' || [3, 4, 6].includes(f) ? f : 3;
  }

  function sessionFor(d) {
    const wk = WEEKS[gymFreq()];
    return SESSIONS[wk[parseYmd(d).getDay()]] || SESSIONS.rest;
  }

  function exRow(id, d, chk) {
    const e = EXERCISES[id];
    if (!e) return '';
    const on = !!chk['x-' + id];
    const open = exOpen === id;
    return `<div class="exrow ${on ? 'done' : ''}">
        <button class="extick" data-act="xtick" data-x="${id}" data-d="${d}" aria-label="Tandai selesai"><span class="exbox ${on ? 'on' : ''}"></span></button>
        <div class="exmain" data-act="xopen" data-x="${id}">
          <b>${e[0]}</b><small>${e[1]} · ${e[2]}</small>
        </div>
        <span class="exchev">${open ? '▴' : '▾'}</span>
      </div>
      ${open ? `<div class="exdetail">${shotStyle(id) ? `<div class="shot" style="${shotStyle(id)}"></div>` : (GYM_ART[e[3]] || '')}<p class="muted">${e[4]}</p></div>` : ''}`;
  }

  function sessionRow(id, d) {
    const s = SESSIONS[id];
    if (!s) return '';
    const chk = schedOf(d);
    const done = s.l.filter(x => chk['x-' + x]).length;
    const open = sessOpen === id;
    return `<div class="exrow ${done === s.l.length ? 'done' : ''}">
        <div class="exmain" data-act="sexp" data-s="${id}"><b>${s.n}</b><small>${s.l.length} latihan · ${done} selesai</small></div>
        <span class="exchev">${open ? '▴' : '▾'}</span>
      </div>
      ${open ? s.l.map(x => exRow(x, d, chk)).join('') : ''}`;
  }

  function sessionList(d) {
    const wk = WEEKS[gymFreq()];
    const cur = sessionFor(d);
    const ids = [...new Set(Object.values(wk).concat('full7'))].filter(id => SESSIONS[id] && SESSIONS[id] !== cur && id !== 'rest');
    return ids.map(id => sessionRow(id, d)).join('');
  }

  function gymCard(d) {
    const s = sessionFor(d);
    const chk = schedOf(d);
    const done = s.l.filter(id => chk['x-' + id]).length;
    const freq = gymFreq();
    return `<section class="card">
      <div class="whead"><div><h3>Program gym · ${s.n}</h3><p class="muted">${done} dari ${s.l.length} latihan selesai</p></div><b class="wpct">${done}/${s.l.length}</b></div>
      <div class="freqpills">${[[3, '3×/minggu'], [4, '4×/minggu'], [6, '6×/minggu'], ['body', 'Per bagian']].map(([v, l]) => `<button class="pill ${freq === v ? 'on' : ''}" data-act="gfreq" data-f="${v}">${l}</button>`).join('')}</div>
      ${s.l.map(id => exRow(id, d, chk)).join('')}
      <p class="muted">${freq === 'body' ? 'Per bagian: Senin Chest, Selasa Back, Rabu Shoulders, Kamis Legs, Jumat Biceps + Triceps, Sabtu Abs, Minggu istirahat.' : 'Ketuk nama latihan untuk melihat gambar dari poster dan cara melakukannya.'}</p>
      <h3 style="margin-top:14px">Sesi lain</h3>
      <p class="muted">Pilih sesi untuk melihat gerakannya, termasuk Full body Day 7 (20 gerakan) yang bisa dilakukan kapan saja.</p>
      ${sessionList(d)}
    </section>`;
  }

  function setGymFreq(f) {
    db.gym = { ...(db.gym || {}), freq: f };
    save();
    render();
    toast(f === 'body' ? 'Program gym per bagian tubuh' : `Program gym ${f}× per minggu`);
  }

  function toggleEx(id, d) {
    toggleSched('x-' + id, d);
  }

  function toggleExOpen(id) {
    exOpen = exOpen === id ? '' : id;
    render();
  }

  // ---------- Saran menu yang mengikuti target kalori ----------
  function learnedWords() {
    const c = {};
    const from = shiftDay(ymd(new Date()), -14);
    for (const d in db.days) {
      if (d < from) continue;
      for (const m of db.days[d]) for (const i of m.items) {
        for (const w of String(i.name).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/)) {
          if (w.length >= 4 && !STOP.has(w)) c[w] = (c[w] || 0) + 1;
        }
      }
    }
    return Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 5);
  }

  function menuPlan() {
    if (!db.profile) return null;
    const d = ymd(new Date());
    const t = calc(db.profile).kcal;
    const meals = db.days[d] || [];
    const logged = sumItems(meals.flatMap(m => m.items)).kcal;
    const budget = Math.max(0, t - logged);
    const have = new Set(meals.map(slotOf));
    const slots = SLOTS.map(s => s[0]).filter(n => !have.has(n));
    if (!slots.length || budget < 250) return null;
    const words = learnedWords();
    const yday = new Set((db.days[shiftDay(d, -1)] || []).flatMap(m => m.items.map(i => String(i.name).toLowerCase())));
    const share = { Sarapan: 0.26, 'Makan Siang': 0.36, 'Makan Malam': 0.3, Camilan: 0.08 };
    const sumShare = slots.reduce((a, n) => a + (share[n] || 0.2), 0);
    const picks = slots.map((name, k) => {
      const aim = budget * (share[name] || 0.2) / sumShare;
      const list = (MENU[name] || []).map(o => {
        let s = Math.abs(o[1] - aim);
        if (words.some(w => o[0].toLowerCase().includes(w))) s -= 60;
        if (yday.has(o[0].toLowerCase())) s += 80;
        return { o, s };
      }).sort((a, b) => a.s - b.s);
      // Pilih bergantian di antara 3 pilihan terbaik agar menu tidak itu-itu saja.
      const top = list.slice(0, 3);
      const best = top.length ? top[(parseYmd(d).getDate() + k) % top.length] : list[0];
      if (!best) return null;
      const o = best.o;
      return { slot: name, name: o[0], kcal: o[1], protein: o[2], fat: o[3], carbs: o[4], fiber: o[5] };
    }).filter(Boolean);
    return { budget, picks };
  }

  function menuCard() {
    if (!db.profile || day !== ymd(new Date())) return '';
    const plan = menuPlan();
    if (!plan) return '';
    menuNow = plan.picks;
    return `<section class="card">
      <h3>Menu makan hari ini</h3>
      <p class="muted">Sisa ${fmt(plan.budget)} kkal dari target, dibagi untuk ${plan.picks.length} waktu makan yang belum dicatat.</p>
      ${plan.picks.map((p, i) => `<div class="menurow">
        <div class="menutext"><b>${p.slot} · ${fmt(p.kcal)} kkal</b><small>${p.name}</small><small class="muted">P ${r1(p.protein)} · L ${r1(p.fat)} · K ${r1(p.carbs)} g</small></div>
        <button class="addb" data-act="menuAdd" data-i="${i}" aria-label="Tambah ke jurnal">+</button>
      </div>`).join('')}
      <p class="muted">Menu dipilih dari makanan yang biasa kamu catat, dan porsinya disesuaikan agar total tetap di bawah target kalori.</p>
    </section>`;
  }

  function addMenu(i) {
    const p = menuNow[i];
    if (!p) return;
    const d = ymd(new Date());
    (db.days[d] ||= []).push({
      id: uid(), time: nowTime(), slot: p.slot, thumb: '',
      items: [{ name: p.name, kcal: p.kcal, protein: p.protein, fat: p.fat, carbs: p.carbs, fiber: p.fiber }],
    });
    save();
    render();
    toast(`${p.name} (+${fmt(p.kcal)} kkal) masuk ${p.slot}`);
  }

  function schedCard() {
    const d = ymd(new Date());
    const { list, done, next, pct } = planStats(d);
    const g = sessionFor(d);
    const extra = parseYmd(d).getDay() === 0 ? 'Rekreasi & rest day' : `Gym hari ini: ${g.n} · ${g.l.length} latihan`;
    return `<section class="card schedcard" data-tab="jadwal" role="button" tabindex="0">
      <div class="whead"><div><h3>Jadwal hari ini 📅</h3>
        <p class="muted">${next ? `Berikutnya ${next[1]} · ${next[2]}` : 'Semua agenda selesai, mantap! 🎉'}</p>
        <p class="muted">${extra}</p></div>
        <b class="wpct">${done}/${list.length}</b></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </section>`;
  }

  function viewJadwal() {
    const isToday = day === ymd(new Date());
    const { chk, list, done, pct } = planStats(day);
    const now = nowMins();
    const rows = list.map(([id, time, label, icon, tip], i) => {
      const on = !!chk[id];
      const from = minsOf(id);
      const to = i + 1 < list.length ? minsOf(list[i + 1][0]) : 24 * 60;
      const cur = isToday && !on && now >= from && now < to;
      return `<button class="planrow ${on ? 'done' : ''} ${cur ? 'now' : ''}" data-act="tick" data-k="${id}" data-d="${day}">
        <span class="pico">${on ? '✅' : icon}</span>
        <span class="ptext"><b>${label}</b><small>${time}${tip ? ` · ${tip}` : ''}</small></span>
      </button>`;
    }).join('');
    return `
      <div class="dnav">
        <button class="roundbtn" data-day="-1">‹</button>
        <span>${dayLabel(day)}</span>
        <button class="roundbtn" data-day="1" ${isToday ? 'disabled' : ''}>›</button>
      </div>
      <section class="card">
        <div class="whead"><div><h3>Jadwal harian</h3><p class="muted">${done} dari ${list.length} agenda selesai</p></div><b class="wpct">${pct}%</b></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        ${isToday ? '<p class="muted">Ketuk agenda yang sudah dilakukan untuk mencentangnya.</p>' : '<p class="muted">Ini jadwal hari yang dipilih, bisa dicentang juga.</p>'}
      </section>
      ${rows}
      ${gymCard(day)}
      ${menuCard()}
      <section class="card">
        <h3>Intensitas (RPE)</h3>
        <p class="muted">Target RPE 7–8. RPE 7 berarti setelah satu set masih bisa sekitar 3 repetisi lagi; RPE 8 berarti sekitar 2 repetisi lagi. Jangan latihan sampai gagal di setiap set, utamakan teknik dan kemajuan bertahap.</p>
      </section>
      <section class="card">
        <h3>Prinsip hidup sehat</h3>
        <ul class="tips">${HEALTH_TIPS.map(t => `<li>${t}</li>`).join('')}</ul>
        <p class="muted">Konsistensi mengalahkan kesempurnaan. Latihan 30–45 menit dengan disiplin lebih baik daripada berjam-jam tetapi sering terlewat.</p>
      </section>
      <section class="card">
        <h3>7 hari terakhir</h3>
        ${[6, 5, 4, 3, 2, 1, 0].map(n => {
          const s = shiftDay(ymd(new Date()), -n);
          const p = planStats(s);
          return `<div class="wrow"><span>${parseYmd(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}</span><b>${p.done}/${p.list.length}</b><div class="bar" style="width:70px;margin:0"><i style="width:${p.pct}%"></i></div></div>`;
        }).join('')}
      </section>`;
  }

  function chart(pts, tgt) {
    if (pts.length < 2) return '<p class="muted">Catat minimal 2 berat untuk melihat grafik.</p>';
    const W = 340, H = 160, P = 24;
    const vals = pts.map(x => x.kg).concat(tgt ? [tgt] : []);
    const min = Math.min(...vals) - 1, max = Math.max(...vals) + 1;
    const x = i => P + i * (W - 2 * P) / (pts.length - 1);
    const y = v => H - P - (v - min) / (max - min) * (H - 2 * P);
    const line = pts.map((q, i) => `${x(i).toFixed(1)},${y(q.kg).toFixed(1)}`).join(' ');
    const tline = tgt ? `<line class="tgt" x1="${P}" x2="${W - P}" y1="${y(tgt)}" y2="${y(tgt)}"/>` : '';
    const dots = pts.map((q, i) => `<circle cx="${x(i)}" cy="${y(q.kg)}" r="3"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}"><polyline points="${line}"/>${tline}${dots}</svg>`;
  }

  function weightBlock() {
    const w = db.weights;
    const p = db.profile;
    let progress = '';
    if (w.length && p && p.target) {
      const start = w[0].kg, cur = w[w.length - 1].kg, tgt = p.target;
      const pct = start === tgt ? 100 : Math.max(0, Math.min(100, (start - cur) / (start - tgt) * 100));
      const rest = cur === tgt ? 'Target tercapai!' : `Sisa ${Math.abs(cur - tgt).toFixed(1)} kg`;
      progress = `<section class="card"><h3>Progres ke target ${tgt} kg</h3>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <p class="muted">Awal ${start} kg, sekarang ${cur} kg. ${rest}.</p></section>`;
    } else if (w.length && p) {
      progress = '<section class="card"><p class="muted">Isi target berat di Profil untuk melihat progres.</p></section>';
    }
    const list = w.slice().reverse().map(x => `<div class="wrow">
        <span>${shortDate(x.date)}</span><b>${x.kg} kg</b>
        <button class="ghost danger" data-act="delWeight" data-id="${x.date}">Hapus</button>
      </div>`).join('');
    return `
      <section class="card">
        <h3>Catat berat badan</h3>
        <form id="weightForm" class="wform">
          <label>Berat (kg)<input name="kg" inputmode="decimal" placeholder="contoh: 65.5"></label>
          <label>Tanggal<input name="date" type="date" value="${ymd(new Date())}"></label>
          <button class="btn full" type="submit">Catat</button>
        </form>
      </section>
      ${progress}
      ${w.length ? `<section class="card"><h3>Grafik berat</h3>${chart(w.slice(-60), p?.target)}</section>` : ''}
      ${w.length ? `<section class="card"><h3>Riwayat</h3>${list}</section>` : ''}`;
  }

  function resultCard(t, p) {
    const note = t.floored ? `<p class="muted">Dibatasi minimal ${t.floored} kkal per hari.</p>` : '';
    return `<section class="card"><h3>Hasil perhitungan</h3>
      <div class="stat"><span>BMR (Mifflin-St Jeor)</span><b>${fmt(t.bmr)} kkal</b></div>
      <div class="stat"><span>TDEE</span><b>${fmt(t.tdee)} kkal</b></div>
      <div class="stat"><span>Target harian</span><b>${fmt(t.kcal)} kkal</b></div>
      <div class="stat"><span>Air minum</span><b>${fmt(waterTarget(p))} ml</b></div>
      ${note}
      <p class="muted">Protein ${t.protein} g · Lemak ${t.fat} g · Karbo ${t.carbs} g · Serat ${t.fiber} g</p></section>`;
  }

  function viewProfile() {
    const p = db.profile || { sex: 'L', age: '', height: '', weight: '', activity: 1.375, goal: 500, target: '' };
    const opts = (list, cur) => list.map(o => `<option value="${o.v}" ${String(o.v) === String(cur) ? 'selected' : ''}>${o.l}</option>`).join('');
    const sexes = [{ v: 'L', l: 'Pria' }, { v: 'P', l: 'Wanita' }];
    const provs = Object.keys(PROVIDERS).map(k => ({ v: k, l: PROVIDERS[k].label }));
    return `
      <section class="card">
        <h3>Profil & target</h3>
        <form id="profForm">
          <label>Jenis kelamin<select name="sex">${opts(sexes, p.sex)}</select></label>
          <div class="grid2">
            <label>Umur (tahun)<input name="age" inputmode="numeric" value="${p.age}"></label>
            <label>Tinggi (cm)<input name="height" inputmode="decimal" value="${p.height}"></label>
          </div>
          <div class="grid2">
            <label>Berat sekarang (kg)<input name="weight" inputmode="decimal" value="${p.weight}"></label>
            <label>Target berat (kg)<input name="target" inputmode="decimal" placeholder="opsional" value="${p.target ?? ''}"></label>
          </div>
          <label>Aktivitas<select name="activity">${opts(ACT, p.activity)}</select></label>
          <label>Tujuan<select name="goal">${opts(GOALS, p.goal)}</select></label>
          <button class="btn full" type="submit">Simpan profil</button>
        </form>
      </section>
      ${db.profile ? resultCard(calc(db.profile), db.profile) : ''}
      <section class="card">
        <h3>Pengaturan AI (analisis foto)</h3>
        <p class="muted">Foto dianalisis langsung dari perangkat ini memakai API key milikmu. Key hanya tersimpan di perangkat ini.</p>
        <form id="aiForm">
          <label>Penyedia<select name="provider">${opts(provs, db.ai.provider)}</select></label>
          <label>Model<input name="model" value="${esc(db.ai.model)}"></label>
          <label>API key<input name="key" type="password" autocomplete="off" placeholder="Tempel API key" value="${esc(db.ai.key)}"></label>
          <button class="btn full" type="submit">Simpan pengaturan AI</button>
        </form>
      </section>
      <section class="card">
        <button class="ghost danger full" data-act="reset">Hapus semua data</button>
      </section>`;
  }

  // ---------- Home, stats, catalog, journal ----------

  const FILTERS = [['all', 'Semua'], ['local', 'Makanan Lokal'], ['protein', 'Tinggi Protein'], ['low', 'Rendah Kalori']];
  let katFilter = 'all';
  let katQ = '';
  let katShown = [];
  let katQty = {};
  let katSeq = 0;
  let katTimer;

  function perPortion(f, qty = 1) {
    const k = (f.grams || 100) / 100 * qty;
    return { kcal: f.kcal * k, protein: f.protein * k, fat: f.fat * k, carbs: f.carbs * k, fiber: f.fiber * k };
  }

  // Tampilkan porsi pecahan: ¼, ½, ¾, 1¼, 1½, 2.
  const qtyLabel = q => {
    const whole = Math.floor(q + 1e-9);
    const frac = Math.round((q - whole) * 4) / 4;
    const mark = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[frac];
    if (!mark) return String(whole);
    return (whole ? String(whole) : '') + mark;
  };

  function passesFilter(f) {
    const p = perPortion(f);
    if (katFilter === 'protein') return p.protein >= 10;
    if (katFilter === 'low') return p.kcal <= 150;
    return true;
  }

  function katBase(q) {
    const all = q ? searchLocal(q) : FOOD_DB.map(f => ({ name: f[0], kcal: f[1], protein: f[2], fat: f[3], carbs: f[4], fiber: f[5], portion: f[6], grams: f[7], src: 'Lokal' }));
    return all.filter(passesFilter);
  }

  function paintKat(list) {
    const el = $('#katList');
    if (!el) return;
    katShown = list;
    el.innerHTML = list.length ? list.map((f, i) => {
      const qty = katQty[f.name] || 1;
      const p = perPortion(f, qty);
      const lvl = levelOf(p);
      return `<article class="fcard ${lvl[0]}">
        <div class="fthumb">${mealEmoji([{ name: f.name }])}</div>
        <div class="fbody">
          <b>${esc(f.name)}</b><span class="lvl ${lvl[0]}">${lvl[1]}</span>
          <div class="muted">${qty !== 1 ? `${qtyLabel(qty)} × ` : ''}${esc(f.portion || `${f.grams || 100} g`)} · ${fmt(p.kcal)} kkal</div>
          <div class="mbadges"><span class="mb pro">P ${r1(p.protein)} g</span><span class="mb carb">K ${r1(p.carbs)} g</span><span class="mb fat">L ${r1(p.fat)} g</span></div>
          <div class="fact">
            <div class="stepper"><button data-act="qty" data-i="${i}" data-d="-0.25">−</button><span>${qtyLabel(qty)}</span><button data-act="qty" data-i="${i}" data-d="0.25">+</button></div>
            <button class="addb" data-act="quick" data-i="${i}" aria-label="Tambah ke jurnal">+</button>
          </div>
        </div>
      </article>`;
    }).join('') : '<p class="muted">Makanan tidak ditemukan. Coba kata lain atau Input Manual.</p>';
  }

  function onKatQuery(text) {
    katQ = text.trim();
    const seq = ++katSeq;
    clearTimeout(katTimer);
    const local = katBase(katQ);
    paintKat(local);
    const note = $('#katNote');
    if (note) note.textContent = '';
    if (katQ.length < 3 || katFilter === 'local') return;
    katTimer = setTimeout(async () => {
      if (tab !== 'katalog') return;
      try {
        const net = (await searchOff(katQ)).filter(passesFilter);
        if (seq === katSeq) paintKat(local.concat(net));
      } catch (e) {
        if (seq === katSeq && $('#katNote')) $('#katNote').textContent = 'Pencarian internet tidak tersedia. Hasil lokal tetap bisa dipakai.';
      }
    }, 500);
    clearSearchLater('katQ', q2 => onKatQuery(q2));
  }

  // Camilan: kue, pai, biskuit, keripik dan jajanan sejenis dicatat di sesi Camilan.
  const SNACK_RE = /pai|nastar|putri salju|lidah kucing|kue|donat|cookies|kerupuk|kripik|keripik|cireng|basreng|molen|lumpia|klepon|onde|soyjoy|fitbar|beng-beng|oreo|pocky|silverqueen|nabati|biskuit|crackers|es krim|choco|coklat|seblak|cilok|cimol|maklor|cilor|takoyaki|corndog|croffle/i;

  function quickAdd(i) {
    const f = katShown[i];
    if (!f) return;
    const qty = katQty[f.name] || 1;
    const p = perPortion(f, qty);
    const item = {
      name: qty !== 1 ? `${f.name} (${qtyLabel(qty)} porsi)` : f.name,
      kcal: Math.round(p.kcal), protein: r1(p.protein), fat: r1(p.fat), carbs: r1(p.carbs), fiber: r1(p.fiber),
    };
    const slot = SNACK_RE.test(f.name) ? 'Camilan' : slotNow();
    confirmHigh(item, it => {
      (db.days[day] ||= []).push({ id: uid(), time: nowTime(), slot, thumb: '', items: [it] });
      save();
      render();
      toast(`${it.name} (+${fmt(it.kcal)} kkal) ditambahkan!`);
    });
  }

  function streak() {
    let d = ymd(new Date());
    if (!db.days[d]) d = shiftDay(d, -1);
    let n = 0;
    while (db.days[d]) {
      n++;
      d = shiftDay(d, -1);
    }
    return n;
  }

  function camCard() {
    return `<section class="camcard">
      <div class="camhead"><span class="camicon">📷</span><div><b>Foto makanan</b><small>Fitur utama: foto, kalori langsung terisi</small></div></div>
      <div class="camrow">
        <button class="cambtn" data-act="addCam">Ambil Foto</button>
        <button class="cambtn alt" data-act="addGal">Galeri</button>
      </div>
    </section>`;
  }

  function viewKatalog() {
    const pills = FILTERS.map(([k, l]) => `<button class="pill ${katFilter === k ? 'on' : ''}" data-act="kfilter" data-f="${k}">${l}</button>`).join('')
      + '<button class="pill" data-act="add">Input Manual</button>';
    return `
      <div class="camrow" style="margin-bottom:14px">
        <button class="cambtn" data-act="addCam">📷 Kamera</button>
        <button class="cambtn alt" data-act="addGal">🖼️ Galeri</button>
      </div>
      <input id="katQ" class="field" type="search" placeholder="Cari makanan, misal: nasi goreng" value="${esc(katQ)}">
      <div class="pills">${pills}</div>
      <p class="legend"><i class="dot high"></i>Tinggi kalori <i class="dot safe"></i>Masih aman <i class="dot good"></i>Bagus untuk diet</p>
      <p class="muted">Porsi bisa diatur: ketuk − untuk ¾, ½ atau ¼ porsi, lalu + untuk menambah.</p>
      <p id="katNote" class="muted"></p>
      <div id="katList"></div>`;
  }

  function macroCard() {
    if (!db.profile) return '';
    const t = calc(db.profile);
    const s = sumItems((db.days[ymd(new Date())] || []).flatMap(m => m.items));
    const rows = [
      ['Protein', s.protein, t.protein, '#3B82F6'],
      ['Karbohidrat', s.carbs, t.carbs, '#F59E0B'],
      ['Lemak', s.fat, t.fat, '#EC4899'],
      ['Serat', s.fiber, t.fiber, '#10B981'],
    ];
    return `<section class="card">
      <h3>Makro hari ini</h3>
      ${rows.map(([l, v, g, c]) => `<div class="mrow2"><span>${l}</span><span class="muted">${r1(v)} / ${fmt(g)} g</span></div>
        <div class="bar" style="margin:6px 0 10px"><i style="width:${Math.min(100, g ? v / g * 100 : 0).toFixed(1)}%;background:${c}"></i></div>`).join('')}
      <p class="muted">Target makro dari profil: protein 1,6 g per kg berat, lemak 25% kalori, karbohidrat dari sisa kalori, serat 14 g per 1.000 kkal.</p>
    </section>`;
  }

  function viewStats() {
    const today = ymd(new Date());
    const days = [6, 5, 4, 3, 2, 1, 0].map(n => shiftDay(today, -n));
    const kc = days.map(s => sumItems((db.days[s] || []).flatMap(m => m.items)).kcal);
    const logged = kc.filter(v => v > 0);
    const avg = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
    const target = db.profile ? calc(db.profile).kcal : 0;
    const max = Math.max(target, ...kc, 1) * 1.1;
    const W = 320, H = 170, B = 26, gap = (W - 7 * B) / 7;
    const y = v => H - 24 - v / max * (H - 30);
    const bars = kc.map((v, i) => {
      const x = gap / 2 + i * (B + gap);
      const ok = target && v > 0 && v <= target;
      return `<rect x="${x.toFixed(1)}" y="${y(v).toFixed(1)}" width="${B}" height="${(H - 24 - y(v)).toFixed(1)}" rx="8" fill="${ok ? '#F97316' : '#E7E5E4'}"/>
        <text x="${(x + B / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="axis">${parseYmd(days[i]).toLocaleDateString('id-ID', { weekday: 'short' })}</text>`;
    }).join('');
    const tline = target ? `<line class="tgt" x1="0" x2="${W}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}"/>` : '';
    return `
      <section class="card">
        <h3>Kalori 7 hari terakhir</h3>
        <p class="muted">${logged.length ? `Rata-rata ${fmt(avg)} kkal per hari (hari yang dicatat)` : 'Belum ada catatan minggu ini'}</p>
        <svg class="chart" viewBox="0 0 ${W} ${H}">${tline}${bars}</svg>
        ${db.profile ? '' : '<p class="muted">Isi profil untuk melihat garis target.</p>'}
      </section>
      ${macroCard()}
      ${weightBlock()}`;
  }

  function viewJournal() {
    const date = parseYmd(day);
    const first = shiftDay(day, -((date.getDay() + 6) % 7));
    const days = Array.from({ length: 7 }, (_, i) => shiftDay(first, i));
    const meals = db.days[day] || [];
    const recent = Object.keys(db.days).filter(d => (db.days[d] || []).length).sort().reverse().slice(0, 30);
    const total = sumItems(meals.flatMap(m => m.items)).kcal;
    return `<section class="calendar-head"><p class="eyebrow">RIWAYAT & PROGRES</p><h2>My Calendar</h2><label>Pilih tanggal<input type="date" id="calendarDate" value="${day}" max="${ymd(new Date())}"></label></section>
      <div class="calendar-week">${days.map(d => `<button data-calendar="${d}" class="${d === day ? 'selected' : ''}" ${d > ymd(new Date()) ? 'disabled' : ''}><small>${parseYmd(d).toLocaleDateString('id-ID', {weekday:'short'})}</small><b>${parseYmd(d).getDate()}</b><i class="${(db.days[d] || []).length ? 'logged' : ''}"></i></button>`).join('')}</div>
      <div class="sec"><h3>${dayLabel(day)}</h3><span class="muted">${fmt(total)} kkal</span></div>
      ${meals.length ? meals.map(mealCard).join('') : '<section class="card empty"><p><b>Belum ada catatan makanan pada tanggal ini</b></p><p class="muted">Pilih tanggal lain atau lihat riwayat di bawah.</p></section>'}
      <div class="sec"><h3>Riwayat tanggal tercatat</h3></div>
      ${recent.length ? `<div class="history-dates">${recent.map(d => `<button class="history-date" data-calendar="${d}"><span>${dayLabel(d)}</span><b>${fmt(sumItems(db.days[d].flatMap(m => m.items)).kcal)} kkal</b></button>`).join('')}</div>` : '<p class="muted">Belum ada riwayat makanan di penyimpanan perangkat ini.</p>'}`;
  }

  function render() {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('#subtitle').textContent = db.profile
      ? `Target ${fmt(calc(db.profile).kcal + exerciseKcalOf(ymd(new Date())))} kkal per hari`
      : 'Atur profil untuk mulai';
    const view = { today: viewToday, stats: viewStats, katalog: viewKatalog, jadwal: viewJadwal, journal: viewJournal, profile: viewProfile }[tab]();
    $('#view').innerHTML = view;
    if (tab === 'katalog') paintKat(katBase(katQ));
    stopIfTick();
    if (tab === 'today' && db.profile && ifCfg().on) startIfTick();
  }

  // ---------- Sheet (add / edit a meal) ----------

  function openSheet(title) {
    $('#sheetTitle').textContent = title;
    $('#sheet').classList.remove('hidden');
  }

  function closeSheet() {
    $('#sheet').classList.add('hidden');
    sh = null;
  }

  function openIf() {
    openSheet('Timer puasa IF');
    renderIfSheet();
  }

  function openAdd(slot, pick) {
    sh = { mode: 'new', id: uid(), day, time: nowTime(), slot: slot || slotNow(), thumb: '', b64: '', hint: '', items: [] };
    openSheet('Tambah makanan');
    renderSheet();
    if (pick) pickPhoto(pick);
  }

  function pickPhoto(which) {
    const el = document.getElementById(which === 'gal' ? 'photoGal' : 'photoCam');
    if (el) el.click();
  }

  function openEdit(id) {
    const f = findMeal(id);
    if (!f) return;
    sh = {
      mode: 'edit', id, day: f.day, time: f.meal.time, slot: slotOf(f.meal), thumb: f.meal.thumb || '', b64: '', hint: '',
      items: f.meal.items.map(i => ({ ...i })),
    };
    openSheet('Ubah makanan');
    renderSheet();
  }

  function totalsText() {
    const t = sumItems(sh.items);
    return `Total: ${fmt(t.kcal)} kkal · P ${r1(t.protein)} g · L ${r1(t.fat)} g · K ${r1(t.carbs)} g · S ${r1(t.fiber)} g`;
  }

  function renderSheet() {
    if (!sh) return;
    const items = sh.items.map((it, i) => `
      <div class="item">
        <div class="row">
          <input data-i="${i}" data-f="name" placeholder="Nama makanan" value="${esc(it.name)}">
          <button class="ghost danger" data-act="rmItem" data-i="${i}">✕</button>
        </div>
        <div class="grid5" style="margin-top:8px">
          <label>Kkal<input data-i="${i}" data-f="kcal" inputmode="decimal" value="${r1(it.kcal)}"></label>
          <label>Protein<input data-i="${i}" data-f="protein" inputmode="decimal" value="${r1(it.protein)}"></label>
          <label>Lemak<input data-i="${i}" data-f="fat" inputmode="decimal" value="${r1(it.fat)}"></label>
          <label>Karbo<input data-i="${i}" data-f="carbs" inputmode="decimal" value="${r1(it.carbs)}"></label>
          <label>Serat<input data-i="${i}" data-f="fiber" inputmode="decimal" value="${r1(it.fiber)}"></label>
        </div>
      </div>`).join('');
    $('#sheetBody').innerHTML = `
      <label>Sesi makan<select id="slotSel">${SLOTS.map(s => `<option ${s[0] === sh.slot ? 'selected' : ''}>${s[0]}</option>`).join('')}</select></label>
      ${sh.thumb ? `<img class="preview" src="${sh.thumb}" alt="">` : '<button class="btn full" data-act="pickCam">📷 Ambil foto makanan</button>'}
      <div class="camrow" style="margin-bottom:10px">
        <button class="cambtn" data-act="pickCam">📷 Kamera</button>
        <button class="cambtn alt" data-act="pickGal">🖼️ Galeri</button>
      </div>
      <input id="photoCam" type="file" accept="image/*" capture="environment" class="hidden">
      <input id="photoGal" type="file" accept="image/*" class="hidden">
      <label class="tight">Keterangan (opsional)<textarea id="hint" rows="1" placeholder="Contoh: nasi 1 piring, 2 telur">${esc(sh.hint)}</textarea></label>
      <button class="btn full" data-act="analyze" ${sh.b64 ? '' : 'disabled'}>Analisis foto dengan AI</button>
      <h3>Cari makanan</h3>
      <div class="chips">${CATS.map(c => `<button class="chip" data-act="cat" data-q="${c[1]}"><span>${c[2]}</span>${c[0]}</button>`).join('')}</div>
      <label>Ketik nama makanan<input id="foodQ" type="search" placeholder="Contoh: nasi putih, pisang, sate ayam"></label>
      <div id="foodRes"></div>
      <h3>Rincian makanan</h3>
      ${items || '<p class="muted">Belum ada item. Analisis foto atau tambah manual.</p>'}
      <button class="ghost full" data-act="addItem">+ Tambah item manual</button>
      <div class="totals" id="totals">${totalsText()}</div>
      <p class="muted">Hasil AI adalah perkiraan. Periksa dan ubah angkanya jika perlu.</p>
      <button class="btn full" data-act="saveMeal">Simpan</button>`;
  }

  async function doAnalyze(btn) {
    if (!sh.b64) return toast('Pilih foto dulu');
    btn.disabled = true;
    btn.textContent = 'Menganalisis…';
    try {
      const items = await analyze(sh.b64, sh.hint.trim());
      if (!items.length) toast('Makanan tidak terdeteksi. Coba foto lain atau tambah manual.');
      sh.items = items;
      renderSheet();
    } catch (err) {
      toast(err.message);
      btn.disabled = false;
      btn.textContent = 'Analisis foto dengan AI';
    }
  }

  function saveMeal() {
    const items = sh.items
      .filter(i => i.name.trim() || i.kcal > 0)
      .map(i => ({ name: i.name.trim() || 'Makanan', kcal: Math.round(i.kcal), protein: r1(i.protein), fat: r1(i.fat), carbs: r1(i.carbs), fiber: r1(i.fiber) }));
    if (!items.length) return toast('Tambah minimal satu item');
    const meal = { id: sh.id, time: sh.time, slot: sh.slot, thumb: sh.thumb, items };
    if (sh.mode === 'edit') {
      db.days[sh.day] = db.days[sh.day].map(m => (m.id === sh.id ? meal : m));
    } else {
      (db.days[sh.day] ||= []).push(meal);
    }
    save();
    closeSheet();
    render();
    toast('Tersimpan');
  }

  function delMeal(id) {
    const f = findMeal(id);
    if (!f || !confirm('Hapus catatan makanan ini?')) return;
    db.days[f.day] = db.days[f.day].filter(m => m.id !== id);
    if (!db.days[f.day].length) delete db.days[f.day];
    save();
    render();
  }

  // ---------- Toast ----------

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2400);
  }

  // ---------- Actions ----------

  function saveProfile(f) {
    const d = new FormData(f);
    const prof = {
      sex: d.get('sex'),
      age: num(d.get('age')),
      height: num(d.get('height')),
      weight: num(d.get('weight')),
      activity: num(d.get('activity')),
      goal: num(d.get('goal')),
      target: num(d.get('target')) || null,
    };
    if (!prof.age || !prof.height || !prof.weight) return toast('Umur, tinggi dan berat wajib diisi');
    db.profile = prof;
    upsertWeight(ymd(new Date()), prof.weight);
    save();
    render();
    toast('Profil disimpan');
  }

  function logWeight(f) {
    const d = new FormData(f);
    const kg = num(d.get('kg'));
    const date = d.get('date') || ymd(new Date());
    if (!kg) return toast('Isi berat badan');
    upsertWeight(date, kg);
    if (db.profile && date === ymd(new Date())) db.profile.weight = kg;
    save();
    render();
    toast('Berat dicatat');
  }

  function saveAi(f) {
    const d = new FormData(f);
    const provider = d.get('provider');
    db.ai = {
      provider,
      model: String(d.get('model')).trim() || PROVIDERS[provider].model,
      key: String(d.get('key')).trim(),
    };
    save();
    toast('Pengaturan AI disimpan');
  }

  function resetAll() {
    if (!confirm('Hapus semua data (profil, catatan makanan, berat, dan API key)?')) return;
    localStorage.removeItem(STORE);
    db = base();
    tab = 'profile';
    day = ymd(new Date());
    render();
  }

  // ---------- Events ----------

  document.addEventListener('click', e => {
    const calendarButton = e.target.closest('[data-calendar]');
    if (calendarButton) { day = calendarButton.dataset.calendar; render(); return; }
    if (e.target.id === 'sheet') return closeSheet();
    if (e.target.id === 'tip') return closeTip();
    const el = e.target.closest('[data-tab],[data-go],[data-day],[data-act]');
    if (!el) return;
    const d = el.dataset;
    if (d.tab || d.go) {
      tab = d.tab || d.go;
      window.scrollTo(0, 0);
      return render();
    }
    if (d.day) {
      const n = shiftDay(day, Number(d.day));
      if (n <= ymd(new Date())) day = n;
      return render();
    }
    switch (d.act) {
      case 'add': return openAdd();
      case 'addCam': return openAdd(null, 'cam');
      case 'addGal': return openAdd(null, 'gal');
      case 'pickCam': return pickPhoto('cam');
      case 'pickGal': return pickPhoto('gal');
      case 'slot': return openAdd(d.s);
      case 'quick': return quickAdd(Number(d.i));
      case 'qty': {
        const f = katShown[Number(d.i)];
        if (f) katQty[f.name] = Math.min(10, Math.max(0.25, Math.round(((katQty[f.name] || 1) + Number(d.d)) * 4) / 4));
        return paintKat(katShown);
      }
      case 'kfilter':
        katFilter = d.f;
        return render();
      case 'editMeal': return openEdit(d.id);
      case 'delMeal': return delMeal(d.id);
      case 'closeSheet': return closeSheet();
      case 'analyze': return doAnalyze(el);
      case 'addItem':
        sh.items.push({ name: '', kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 });
        return renderSheet();
      case 'rmItem':
        sh.items.splice(Number(d.i), 1);
        return renderSheet();
      case 'cat':
        document.getElementById('foodQ').value = d.q;
        return onFoodQuery(d.q);
      case 'addFood': return addFood(Number(d.i));
      case 'frac': {
        const f = foodList[Number(d.i)];
        const el = document.getElementById('fg' + d.i);
        if (f && el) el.value = Math.max(1, Math.round((f.grams || 100) * Number(d.f)));
        return;
      }
      case 'saveMeal': return saveMeal();
      case 'water': return addWater(Number(d.ml), d.n);
      case 'delWater': return delWater();
      case 'delEx': return delExercise(d.i);
      case 'if': return openIf();
      case 'ifOff': return ifOff();
      case 'tick': return toggleSched(d.k, d.d);
      case 'xopen': return toggleExOpen(d.x);
      case 'sexp':
        sessOpen = sessOpen === d.s ? '' : d.s;
        return render();
      case 'xtick': return toggleEx(d.x, d.d);
      case 'gfreq': return setGymFreq(d.f === 'body' ? 'body' : Number(d.f));
      case 'menuAdd': return addMenu(Number(d.i));
      case 'tipKeep': return tipKeep();
      case 'tipPick': return tipPick(d.i);
      case 'tipClose': return closeTip();
      case 'delWeight':
        db.weights = db.weights.filter(w => w.date !== d.id);
        save();
        return render();
      case 'reset': return resetAll();
    }
  });

  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'profForm') saveProfile(e.target);
    else if (e.target.id === 'exForm') addExercise(e.target);
    else if (e.target.id === 'weightForm') logWeight(e.target);
    else if (e.target.id === 'aiForm') saveAi(e.target);
    else if (e.target.id === 'ifForm') saveIf(e.target);
  });

  document.addEventListener('input', e => {
    if (e.target.id === 'katQ') onKatQuery(e.target.value);
  });

  document.addEventListener('change', e => {
    if (e.target.id === 'calendarDate' && e.target.value && e.target.value <= ymd(new Date())) { day = e.target.value; render(); }
    if (e.target.name === 'provider') e.target.form.model.value = PROVIDERS[e.target.value].model;
  });

  const body = $('#sheetBody');
  body.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'hint') {
      sh.hint = t.value;
    } else if (t.id === 'foodQ') {
      onFoodQuery(t.value);
    } else if (t.dataset.f) {
      const it = sh.items[Number(t.dataset.i)];
      it[t.dataset.f] = t.dataset.f === 'name' ? t.value : num(t.value);
      $('#totals').textContent = totalsText();
    }
  });
  body.addEventListener('change', async e => {
    if (e.target.id === 'slotSel') {
      sh.slot = e.target.value;
      return;
    }
    const f = e.target.files && e.target.files[0];
    if (!['photoIn', 'photoCam', 'photoGal'].includes(e.target.id) || !f) return;
    try {
      const c = await compress(f);
      sh.b64 = c.b64;
      sh.thumb = c.thumb;
      renderSheet();
      if (c.b64) doAnalyze($('[data-act=analyze]'));
    } catch (err) {
      toast(err.message);
    }
  });

  // Replace decorative emoji in generated views with matching monochrome vector marks.
  const pictographs = /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E|\u200D\p{Extended_Pictographic})*/gu;
  function vectorize(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      if (node.parentElement && node.parentElement.closest('.food-icon')) return;
      if (!pictographs.test(node.data)) { pictographs.lastIndex = 0; return; }
      pictographs.lastIndex = 0;
      const fragment = document.createDocumentFragment();
      let last = 0;
      for (const match of node.data.matchAll(pictographs)) {
        fragment.append(document.createTextNode(node.data.slice(last, match.index)));
        if (node.parentElement && node.parentElement.closest('.thumb, .fthumb, .sicon')) {
          const foodIcon = document.createElement('span');
          foodIcon.className = 'food-icon';
          foodIcon.textContent = match[0];
          fragment.append(foodIcon);
          last = match.index + match[0].length;
          continue;
        }
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('class', 'inline-icon');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', /💧|🥤|☕|🍵/.test(match[0]) ? 'M12 3C9 8 5 11 5 15a7 7 0 0 0 14 0c0-4-4-7-7-12Z' : /🔥|⚡/.test(match[0]) ? 'M13 2 5 14h6l-1 8 9-13h-6z' : 'M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4');
        svg.append(path); fragment.append(svg);
        last = match.index + match[0].length;
      }
      fragment.append(document.createTextNode(node.data.slice(last)));
      node.replaceWith(fragment);
    });
  }
  const iconObserver = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
    if (node.nodeType === Node.ELEMENT_NODE) vectorize(node);
  })));
  iconObserver.observe(document.getElementById('view'), { childList: true, subtree: true });
  iconObserver.observe(document.getElementById('sheetBody'), { childList: true, subtree: true });

  const splash = document.getElementById('splash');
  const slider = document.getElementById('slideStart');
  const idleLimit = 3 * 60 * 1000;
  let lastActivity = Number(sessionStorage.getItem('caltrek.lastActivity')) || 0;
  let idleTimer;
  let splashTransition;
  function showSplash() {
    clearTimeout(idleTimer);
    clearTimeout(splashTransition);
    sessionStorage.removeItem('caltrek.started');
    splash.classList.remove('leaving', 'hidden');
  }
  function recordActivity() {
    if (!sessionStorage.getItem('caltrek.started')) return;
    lastActivity = Date.now();
    sessionStorage.setItem('caltrek.lastActivity', String(lastActivity));
    clearTimeout(idleTimer);
    idleTimer = setTimeout(showSplash, idleLimit);
  }
  if (sessionStorage.getItem('caltrek.started') && Date.now() - lastActivity < idleLimit) {
    splash.classList.add('hidden');
    recordActivity();
  } else {
    showSplash();
  }
  const startApp = () => {
    sessionStorage.setItem('caltrek.started', '1');
    recordActivity();
    splash.classList.add('leaving');
    splashTransition = setTimeout(() => splash.classList.add('hidden'), 350);
  };
  ['pointerdown', 'keydown', 'input', 'scroll'].forEach(event => {
    document.addEventListener(event, recordActivity, { passive: true, capture: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !sessionStorage.getItem('caltrek.started')) return;
    if (Date.now() - lastActivity >= idleLimit) showSplash();
    else recordActivity();
  });
  let dragStart = null;
  slider.addEventListener('pointerdown', e => { dragStart = e.clientX; slider.setPointerCapture(e.pointerId); });
  slider.addEventListener('pointermove', e => {
    if (dragStart === null) return;
    const distance = Math.max(0, Math.min(slider.clientWidth - 52, e.clientX - dragStart));
    slider.querySelector('.slide-handle').style.transform = `translateX(${distance}px)`;
  });
  slider.addEventListener('pointerup', e => {
    if (dragStart === null) return;
    const distance = e.clientX - dragStart;
    dragStart = null;
    slider.querySelector('.slide-handle').style.transform = '';
    if (distance > slider.clientWidth * 0.7 || Math.abs(distance) < 8) startApp();
  });
  slider.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startApp(); } });

  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
