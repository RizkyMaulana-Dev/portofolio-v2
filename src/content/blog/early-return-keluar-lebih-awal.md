---
title: 'if-else bersarang itu bukan rapi, ini cara keluarnya'
description: 'Guard clause bikin kode lebih pendek dan lebih enak dibaca dibanding if bertingkat.'
date: 2026-11-15
category: 'Code'
readingTime: '4 min read'
accent: 'lime'
mark: 'Guard'
featured: false
tags: ['Clean Code', 'JavaScript', 'TypeScript', 'Programming']
---

Kalau dalamnya sarang `if-else` dipakai sebagai tanda kode yang "lengkap", itu keliru. Setiap level indentasi menambah satu hal yang harus kamu ingat saat membaca. Makin dalam sarangnya, makin susah dibaca.

![if-else bersarang adalah utang](/images/blog/early-return-keluar-lebih-awal/slide-01.webp)

## Versi bersarang

Lihat versi yang penuh cabang ini. Satu kondisi gagal, dan semua cabang di bawahnya ikut menjorok ke kanan. Kamu harus melacak tiap level untuk tahu jalur mana yang sebenarnya dipakai.

```js
function akses(user) {
  if (user) {
    if (user.aktif) {
      if (user.umur >= 18) {
        return 'boleh masuk';
      } else {
        return 'umur belum cukup';
      }
    } else {
      return 'akun tidak aktif';
    }
  } else {
    return 'tidak ada user';
  }
}
```

Semua jalur diperlakukan sama, padahal sebagian besar hanya kasus gagal.

![Versi bersarang, susah dibaca](/images/blog/early-return-keluar-lebih-awal/slide-02.webp)

## Versi guard clause

Sekarang keluarkan kasus gagal lebih awal. Yang tersisa di badan fungsi cuma jalur utama, rata kiri, tanpa indentasi berlapis.

```js
function akses(user) {
  if (!user) return 'tidak ada user';
  if (!user.aktif) return 'akun tidak aktif';
  if (user.umur < 18) return 'umur belum cukup';

  return 'boleh masuk';
}
```

Perilakunya identik. Yang berubah cuma seberapa cepat kamu paham maksudnya.

![Versi guard clause, langsung ke inti](/images/blog/early-return-keluar-lebih-awal/slide-03.webp)

## Aturannya: keluar lebih awal

Polanya bisa diingat dalam tiga langkah:

1. Validasi input di atas.
2. Kalau gagal, `return`.
3. Sisanya jalur utama.

Gagal cepat, sukses tetap lurus.

![Aturan early return](/images/blog/early-return-keluar-lebih-awal/slide-04.webp)

Kamu pakai yang mana? Tulis di komentar.

![Tantangan: nested atau guard](/images/blog/early-return-keluar-lebih-awal/slide-05.webp)
