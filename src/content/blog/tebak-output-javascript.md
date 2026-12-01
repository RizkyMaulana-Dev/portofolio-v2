---
title: 'Tebak output JavaScript ini sebelum dibuka'
description: 'Empat baris, satu console.log, dan dua operator yang penuh jebakan.'
date: 2026-11-24
category: 'Code'
readingTime: '5 min read'
accent: 'peach'
mark: 'Quiz'
featured: false
tags: ['JavaScript', 'TypeScript', 'Programming', 'Quiz']
---

Empat baris, satu `console.log`. Kelihatannya gampang, tapi operator `||` dan `&&` menyimpan jebakan. Tebak dulu di kepala, baru jalankan.

![Tebak outputnya](/images/blog/tebak-output-javascript/slide-01.webp)

## Soal

```js
const a = 0 || "Halo"
const b = 1 && "AI"
const c = "" || 42
console.log(a, b, c)
```

Pilih satu jawaban: `Halo AI 42`, `0 AI 42`, `Halo 1 42`, atau `true true 42`.

![Apa yang keluar?](/images/blog/tebak-output-javascript/slide-02.webp)

## Setiap nilai itu benar atau salah

`||` dan `&&` tidak peduli apakah sesuatu itu `true` atau `false`. Keduanya menilai dulu apakah sebuah nilai dianggap salah (falsy) atau benar (truthy).

- Dianggap salah: `false`, `0`, `""`, `null`, `undefined`, `NaN`.
- Dianggap benar: semua yang lain, termasuk `1`, `"Halo"`, `42`, dan `"0"`.

Hafal daftar salah saja. Sisanya benar.

![Benar atau salah](/images/blog/tebak-output-javascript/slide-03.webp)

## Dua operator, dua aturan

- `||` (atau): cari nilai pertama yang dianggap **benar**. Ketemu, ambil itu, berhenti. Semua salah? Ambil yang paling kanan.
- `&&` (dan): cari nilai pertama yang dianggap **salah**. Ketemu, ambil itu, berhenti. Semua benar? Ambil yang paling kanan.

Yang sering bikin kaget: hasilnya adalah **nilai aslinya**, bukan `true` atau `false`.

Contoh: `null || "Tamu"` menghasilkan `"Tamu"`, sementara `0 && "OK"` menghasilkan `0`.

![Aturan || dan &&](/images/blog/tebak-output-javascript/slide-04.webp)

## Jawabannya

`Halo AI 42`.

![Output akhirnya](/images/blog/tebak-output-javascript/slide-05.webp)

- `0 || "Halo"` - 0 dianggap salah, dilewati, hasilnya `"Halo"`.
- `1 && "AI"` - 1 dianggap benar, lanjut ke kanan, tidak ada yang salah, ambil yang terakhir: `"AI"`.
- `"" || 42` - string kosong dianggap salah, dilewati, hasilnya `42`.

## Dipakai di kode sungguhan

Operator ini bukan sekadar soal kuis. `const nama = input || "Tamu"` memberi nilai cadangan saat input kosong, dan `user && user.nama` jadi pengaman agar program tidak error kalau `user` tidak ada.

![Dipakai di kode sungguhan](/images/blog/tebak-output-javascript/slide-06.webp)

Tapi hati-hati dengan angka nol. `0 || 10` menghasilkan `10`, sedangkan `0 ?? 10` menghasilkan `0`. Operator `??` hanya melewati `null` dan `undefined`, jadi `0` tetap dipakai.

## Tantangan

```js
console.log(null || "Tamu", 3 && 0, "" || 0)
```

Tulis jawabanmu sebelum menggeser. Kalau salah, cek lagi nilai mana yang dianggap salah.

![Tantangan dan CTA](/images/blog/tebak-output-javascript/slide-07.webp)
