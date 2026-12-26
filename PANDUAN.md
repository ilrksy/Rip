# Rip · Panduan Studio dan API

## Pratonton telefon

Buka **Cuba hiasan** dalam Studio atau pergi ke `/preview/rez`. Pelayan pratonton berasingan menggunakan `npm run preview:phone` pada port 3000, dengan `/rez` sebagai profil lalai. Pelayan ini hanya menyediakan aset tempatan dan contoh profil. Ia tidak menyambung ke pangkalan data. Mulakan semula arahan selepas perubahan kod. Untuk pratonton peribadi Cloud di telefon, pemilik perlu mengaktifkan port 3000 melalui **Edit Environment → HTTP Previews → Apply to this chat**.

- Dalam **Templat**, cari nama, tag atau pautan seperti `@rez`, `/rez` dan `halo.rip/rez`. Lima profil contoh dan 14 templat berpandukan bahan yang tersedia. 33 variasi Rip diasingkan di bawah **Remix Rip**. Butiran yang tiada dalam panduan menggunakan aset contoh.
- **Hiasan → Bingkai** membolehkan kau memilih bingkai dan menghidupkan kesan gerak Rip pada lapisan PNG statik. Butang **Padankan avatar** menggunakan animasi avatar yang dicadangkan untuk warna atau tema tersebut.
- **Hiasan** mengubah avatar, widget Discord, bingkai, animasi kad atau hiasan nama. Angka di sebelah tajuk ialah lebar dan tinggi kad dalam piksel CSS. Hiasan yang terkeluar dari tepi kad tidak termasuk dalam ukuran.
- **Kesan** membolehkan kau melaras kejelasan garis, jejari sudut, kelegapan kad serta kabur kad dan latar secara berasingan. Panel ini juga menyediakan gaya sempadan, ikon, penapis, intro, kursor, gerakan, zarah dan corak avatar. Sentuh kad untuk menguji kesan. **Intro** memulakan semula animasi masuk. **Sembunyi** menyembunyikan panel. Tekan ikon di sudut bawah kiri untuk kembali.
- **Banding** membuka video setempat di atas kad. Laraskan posisi, kelegapan dan zum. Video kekal pada telefon. **Buang video** menutup video.
- Jika dibenarkan pelayar, tetapan disimpan secara tempatan mengikut templat. Ikon anak panah bulat di sebelah saiz kad memulihkan gaya asal templat. Perubahan ini tidak diterbitkan ke profil sebenar.

Fail berasingan `Rip-Flow.html` boleh dibuka dalam pelayar yang menyokong JavaScript. Imej kecil, bingkai kad dan empat animasi avatar disertakan. Animasi tersebut ialah Cat Ears, Lunar Lanterns, Dark Roses (White) dan The Tune of Spring. Animasi lain memerlukan sambungan ke arkib GitHub semasa dipilih. Jika arkib tidak dapat dicapai, imej statik digunakan.

## Semakan templat

Dalam galeri, tekan gambar untuk membuka contoh, **Profil saya** untuk melihat kesan pada draf sendiri atau **Lihat asal** untuk membandingkan dengan draf semasa. **Guna templat** memindahkan tetapan visual ke Studio. Kandungan peribadi seperti nama, pautan, audio dan akaun Discord kekal milik draf sendiri.

`Rip-Flow.html` bermula pada Meee 2. `Rip-Flow-Semakan.html` menunjukkan tangkap layar bagi 52 pilihan, satu kad biasa dan satu kad berbingkai bagi setiap pilihan pada 390 × 844. Jadual di bawah gambar menunjukkan keputusan pada lima lebar skrin. Dalam pemain, ketik **Kesan → Lirik pada kad** untuk menunjukkan baris semasa jika lagu mempunyai lirik segerak. Memilih templat baharu semasa audio dimainkan memulakan lagu templat baharu pada kelantangan semasa. Jika audio dijeda, ia kekal senyap. Video Rip-Flow.mp4 menggunakan audio instrumental Rip.

### Ujian tempatan

Jalankan `npm run preview:phone` sebelum menjalankan skrip Python dengan Playwright dan Chromium.

- `python tests/template_matrix.py` menguji semua templat pada lima lebar dengan dan tanpa bingkai bergilir. Pembolehubah `RIP_SHOTS=1` menyimpan tangkap layar. Tetapkan folder dengan `RIP_REPORT`.
- `python tests/phone_audio.py` menguji kawalan, sambungan audio, lirik dan video galeri. Tetapkan `RIP_STANDALONE` kepada laluan HTML untuk menguji fail berasingan.
- `python tests/player_frames.py` menguji pertukaran trek, lirik segerak, tetapan kaca dan padanan bingkai.
- `python tests/profile_audio.py` menggunakan pelayan aplikasi tempatan dengan profil ujian. Ia menyemak sekatan autoplay, masa LRC dan senarai lagu.
- `python tests/phone_preview.py` menguji pemuatan animasi mengikut permintaan, 71 bingkai pada Mono Glow, carian dan navigasi.
- Jika fail lapisan berubah, `python scripts/measure-frames.py` boleh mengukur semula kawasan legap setiap lapisan atas dan bawah. Skrip menggunakan Pillow dan NumPy. Nilai yang dikira disimpan dalam `src/story/frame-bounds.json`.

## Mencuba profil

Laluan contoh ialah `/rez`, `/kuro`, `/777`, `/kev` dan `/fe4r`. Klik untuk masuk. Gunakan titik navigasi, butang bahagian atau skrol. Tekan ikon komen untuk membuka buku pelawat. Angka, aktiviti, pautan, pangkat permainan dan koleksi contoh tidak mewakili akaun sebenar. Contoh /777 menuju ke direktori Discord sehingga pemilik menetapkan jemputan sendiri.

Fail `Rip-Decor.html` boleh dibuka dalam pelayar. Versi ini memuatkan semua imej kecil dan lima animasi contoh. Animasi lain dimuatkan dari arkib GitHub apabila dipilih. Jika sambungan gagal, imej statik kekal tersedia. Untuk semua animasi tanpa internet, ekstrak keseluruhan `Rip-Offline.zip` dan buka `Rip-Full.html` di sebelah folder `assets`. Kedua-dua pratonton menggunakan salinan draf sementara. Menukar profil atau memuatkan semula halaman akan menetapkan semula draf. Video demo senyap. Audio asal Rip boleh dimainkan dalam pratonton selepas masuk.

## Hiasan dan kesan profil

Pilih **Studio → Assets → Discord Decorations**. Pilihan **Avatar** mengubah gambar utama dan **Discord** mengubah gambar dalam widget apabila widget diaktifkan. Kedua-duanya menggunakan koleksi 552 animasi yang sama. **Frame** menyediakan 71 bingkai yang digabungkan daripada 246 lapisan. **Card FX** menyediakan 284 animasi untuk kad dan **Name** menyediakan 209 hiasan nama. Gunakan carian atau pilih **Events** untuk melihat koleksi bermusim. Tekan **Remove** untuk mengosongkan satu pilihan.

Tema **Mono Glow** menggunakan kad kaca hitam, intro mata bercahaya dan animasi berturutan. **Milky Way** menggunakan potret bulat di medan bintang. Tatal ke bawah dalam **Assets** untuk menukar gaya sempadan, pergerakan kad, ikon, penapis, kursor, intro dan animasi masuk. Gunakan **Fullscreen** untuk menguji intro. Tetapan kurang gerakan pada peranti atau suis **Motion** menggantikan animasi hiasan dengan imej statik.

Hiasan digunakan pada halaman Rip sahaja. Ia tidak menukar akaun Discord, inventori atau langganan Nitro. Gambar profil demo `/rez` dan `/fe4r` diambil daripada dua rakaman yang dibekalkan. Ikon SOL, BTC, ETH dan LTC pada demo hanya memaparkan nama aset. Tukar bahan demo kepada bahan sendiri sebelum penerbitan.

## Menggunakan projek

1. Di `/studio`, semak nama samaran, lokasi dan status awam dahulu. Draf baharu bermula sebagai peribadi.
2. Di **Bahagian**, dayakan pembina dan pilih Normal, Compact atau Snap. Gunakan ikon mata untuk menyembunyikan bahagian serta anak panah untuk menukar urutan. Kad biasa kekal tersedia apabila pembina dimatikan.
3. Di **Aset**, pilih tema, latar, fon, hiasan avatar dan kesan. Pilihan bingkai Rip terdiri daripada lapan corak SVG, lapan tahap kepadatan dan sepuluh warna. Kesan zarah menggunakan lapan bentuk dan tujuh warna. Latar menerima satu URL HTTPS setiap baris. Pilih fail imej, MP4 atau WebM. Gunakan hanya aset yang dibenarkan.
4. Di **Integrasi**, masukkan ID awam. Jangan tampal token, e-mel, lokasi tepat atau URL peribadi bertandatangan. Lanyard boleh mendedahkan aktiviti melalui perkhidmatan mereka kepada sesiapa yang mengetahui ID Discord. Sembunyikan aktiviti di sumber jika diperlukan.
5. Gunakan satu baris bagi setiap entri. Medan projek menerima `Nama | Huraian | URL imej | URL projek`. Had pembina ialah 25 projek, berasingan daripada enam repositori GitHub tersemat. Studio dan peraturan data menerima sehingga 20 pautan. Tetapan bahagian disimpan di medan `story` dengan had 60,000 aksara.
6. Aktifkan audio dalam tab **Audio**. Untuk rakaman sendiri, gunakan `Tajuk | Artis | URL kulit | URL fail`. Fail utama daripada tab Audio mendahului senarai. Masukkan lirik LRC dalam tab audio. Gunakan satu baris seperti `[00:02.50] Baris pertama`. Untuk trek kedua, letakkan `[track:2]` pada baris tersendiri sebelum lirik seterusnya. Gunakan `[offset:+250]` untuk memajukan paparan 250 milisaat. Tekan baris lirik pada pemain penuh untuk lompat ke sana. Audio bermula selepas skrin masuk. Jika profil tidak menggunakan intro, Rip cuba memainkan audio seawal yang dibenarkan oleh pelayar. Ketik profil atau tekan main jika autoplay disekat. Pratonton menggunakan empat rakaman instrumental asal yang disediakan berdasarkan audio ambien Rip. Teks demo bertanda masa menggambarkan cara sorotan berfungsi.
7. Carian iTunes dan import album Apple Music menyimpan metadata dan pautan. Pautan playlist Spotify dan Apple Music dibuka dalam pemain rasmi selepas klik. Pautan video YouTube dan trek SoundCloud turut disokong. Keizinan platform dan wilayah menentukan main balik. Lagu pemilik yang dipaparkan melalui Spotify berasingan daripada audio pelawat.
8. Pratonton skrin penuh memaparkan draf. Semak profil sebelum mengaktifkan paparan awam. Mana-mana medan pada dokumen awam boleh dibaca walaupun bahagian tersebut disembunyikan. Eksport JSON hanya menyalin gaya yang dibenarkan.

## Konfigurasi pelayan

Gunakan pemboleh ubah persekitaran proses Node atau pengurus rahsia hos. Jangan letakkan rahsia dalam Git, fail HTML, data profil atau pemboleh ubah berawalan VITE_. Tetapkan hanya perkhidmatan yang digunakan.

| Pemboleh ubah | Kegunaan |
|---|---|
| RIP_ORIGIN | Asal HTTPS tepat tanpa garis miring akhir untuk OAuth Discord dan passkey. Pembangunan tempatan boleh menggunakan localhost. |
| DISCORD_CLIENT_ID dan DISCORD_CLIENT_SECRET | Daftarkan laluan pulangan `/api/identity/discord/callback` pada asal yang sama. Skop yang diminta ialah identify. |
| TMDB_TOKEN | Token baca TMDB untuk senarai v4. |
| TRAKT_CLIENT_ID | Alternatif untuk senarai Trakt awam menggunakan pengguna dan slug. |
| LASTFM_KEY | Lagu teratas Last.fm. |
| HENRIK_KEY | Pangkat, RR dan tahap Valorant melalui HenrikDev, perkhidmatan pihak ketiga. |

Lanyard, AniList, Roblox, LRCLIB dan carian metadata iTunes menggunakan sumber awam. Keputusan bergantung pada privasi akaun, ketersediaan API dan had pembekal. Pelayan mengehadkan kadar permintaan dan menyimpan metadata sementara dalam memori setiap proses.

## Akaun dan keselamatan

- Gunakan konfigurasi projek Firebase yang betul dan Application Default Credentials pada pelayan. Aktifkan penyedia Google dan GitHub dalam Firebase Authentication serta domain yang dibenarkan. Untuk Discord dan passkey, akaun pelayan memerlukan hak menandatangani token tersuai Firebase.
- Daftarkan passkey pada peranti serasi dalam tempoh sepuluh minit selepas log masuk. Cabaran pengesahan tamat selepas tiga minit. Konfigurasikan TTL Firestore untuk `identityChallenges.expires` bagi membersihkan cabaran terbiar. Pautan Discord membawa pengguna kembali ke Studio.
- Gunakan peraturan `firestore.rules` yang sepadan apabila menerbitkan aplikasi. Penulisan komen dilakukan melalui API yang mengesahkan pelawat, mengehadkan kadar dan menyimpan nama samaran. Penulis dan pemilik boleh memadam. Laporan disimpan dalam subkoleksi `reports` bagi komen untuk semakan pentadbir.
- Percubaan CSS tersuai selama 72 jam tersedia sekali setiap akaun di Integrasi. Pelan dan mata wang sedia ada Rip dikekalkan. Tiada transaksi sebenar atau pemproses bayaran baharu disambungkan.
- Untuk ujian setempat, gunakan emulator Firestore dan arahan dalam README. SDK Firebase pelayar masih menggunakan konfigurasi projek. Ujian pelayar menyekat trafik luar dan menggunakan data simulasi. Uji log masuk sebenar, peraturan akses dan integrasi pada persekitaran pementasan sebelum membuka pendaftaran awam.
