---
title: 'Jangan bikin file 1.000 baris'
description: 'File panjang bikin AI kehilangan konteks. Potong di bawah 200 baris dan pisahkan per peran.'
date: 2026-11-08
category: 'Practice'
readingTime: '4 min read'
accent: 'violet'
mark: 'Rules'
featured: false
tags: ['AI Coding', 'Vibe Coding', 'Programming', 'Coding Tips']
---

Setiap kali AI coding kita salah, reaksi pertamanya hampir selalu sama: "model-nya bodoh." Padahal lebih sering masalahnya bukan di kecerdasan model, tapi di file yang kita suruh dia baca.

![File panjang bikin AI kehilangan konteks](/images/blog/file-kecil-konteks-jelas/slide-01.webp)

## Masalahnya konteks, bukan kecerdasan

AI cuma bisa membaca sepotong kode dalam satu waktu. Model punya batas jendela konteks, dan makin panjang file, makin banyak bagian yang tertinggal di luar jendela itu. Yang tersisa cuma potongan yang kebetulan terbaca, lalu sisanya ditebak.

Konteks itu seperti meja kerja. Meja yang penuh tidak bikin siapa pun bekerja lebih cepat, justru sebaliknya: kita sibuk mencari, bukan mengerjakan.

![Konteks seperti meja kerja](/images/blog/file-kecil-konteks-jelas/slide-02.webp)

## Aturan 200 baris

Angkanya sederhana: maksimal 200 baris per file. Bukan angka keramat, tapi ambang yang cukup nyaman untuk dibaca manusia maupun model dalam satu tarikan.

- Satu file, satu tugas.
- Lewat 200 baris, pecah.
- File kecil lebih mudah dibaca AI.

![Aturan 200 baris per file](/images/blog/file-kecil-konteks-jelas/slide-03.webp)

## Pisahkan per peran

Setelah dipotong, pisahkan berdasarkan peran, bukan tipe. Pola yang paling gampang diingat: routes, controller, service, repository. Setiap lapisan punya satu tanggung jawab, jadi model tidak perlu membaca seluruh alur hanya untuk mengubah satu bagian.

![Routes, controller, service, repository](/images/blog/file-kecil-konteks-jelas/slide-04.webp)

Alur ini juga memudahkan saat review. Ketika ada bug, kamu tahu lapisan mana yang harus dilihat lebih dulu, bukan menelusuri satu file raksasa yang mencampur validasi, query, dan respons.

## File kecil, konteks jelas

Aturan ini bukan soal gaya. Ini soal membuat setiap permintaan ke AI punya peluang lebih besar untuk benar. File kecil berarti konteks jelas, dan konteks jelas berarti output yang lebih bisa dipercaya.

Tantangannya tinggal satu: jangan cuma dibaca. Ambil satu file paling ribet di proyekmu, pecah dulu.

![File kecil, konteks jelas](/images/blog/file-kecil-konteks-jelas/slide-05.webp)
