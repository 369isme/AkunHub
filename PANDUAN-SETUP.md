# Panduan Setup — Router AI Lokal AkunHub v1.1.35

Panduan ini menjelaskan cara mengarahkan Claude Code dan Codex supaya
permintaannya dikirim lewat router AkunHub (bukan langsung ke provider).
Router jalan di komputermu sendiri (`http://127.0.0.1:8317`) — tidak ada
server luar, tidak ada yang bisa mengaksesnya dari komputer lain.

> Syarat: AkunHub v1.1.35 sudah terinstal dan routernya jalan (cek di
> menu Endpoint — harus tertulis `● Router jalan di
> http://127.0.0.1:8317`). Tanpa API key provider, router TIDAK BISA
> mengirim permintaan nyata — lihat langkah 1.

## Langkah 1 — Hubungkan API key provider (wajib)

1. Buka AkunHub → menu **Providers**.
2. Pilih kartu provider yang mau dipakai, mis. **OpenRouter**,
   **Anthropic**, **OpenAI**, atau **DeepSeek**.
3. Tekan **Hubungkan**, isi **API key** dari konsol provider itu
   (tautan konsol ada di kartu), lalu tekan **Tes & Simpan**.
4. Bila tes berhasil, kartu menampilkan **Terhubung** + daftar model
   yang ditemukan (mis. `claude-sonnet-4-5`, `gpt-5`). Bila gagal,
   tampil pesan upstream apa adanya (mis. key salah, kuota habis) —
   perbaiki key-nya, jangan lanjut dulu.
5. Ulangi untuk provider lain bila mau punya cadangan (fallback):
   bila satu provider kuotanya habis, router otomatis pindah ke
   provider lain yang menyediakan model yang sama.

Catatan: API key resmi adalah pemakaian API BERBAYAR (tagihan per token
di provider). Ini BUKAN kuota langganan Claude Pro/Max atau ChatGPT
Plus — kuota langganan butuh login OAuth (tahap berikutnya).

## Langkah 2 — Salin token router

1. Buka AkunHub → menu **Endpoint**.
2. Di panel Router, tekan **Tampilkan token** → **Salin**.
3. Token ini HANYA berlaku di komputermu. Jangan dibagikan ke orang
   lain — siapa pun yang punya token ini bisa memakai API key yang
   terhubung ke router.

## Langkah 3a — Claude Code lewat router

Claude Code mengirim permintaan format Anthropic. Di PowerShell:

```powershell
$env:ANTHROPIC_BASE_URL = "http://127.0.0.1:8317"
$env:ANTHROPIC_API_KEY = "<token-router-yang-disalin>"
claude "halo, jawab singkat"
```

Penjelasan:

- `ANTHROPIC_BASE_URL` mengarahkan Claude Code ke router, bukan ke
  `api.anthropic.com`.
- `ANTHROPIC_API_KEY` diisi **token router** (bukan API key Anthropic).
  Claude Code mengirim key ini lewat header `x-api-key`; router
  menerimanya sebagai token lokal, lalu memakai API key provider yang
  tersimpan di AkunHub untuk menelepon upstream.
- Model yang diminta Claude Code (mis. `claude-sonnet-4-5`) harus ada
  di salah satu provider yang terhubung. Bila model itu hanya ada di
  provider Anthropic, hubungkan dulu API key Anthropic (langkah 1).
  Bila model yang sama tersedia di OpenRouter, router menerjemahkan
  permintaan Anthropic → OpenAI secara otomatis.

Supaya variabel ini permanen (tidak perlu diisi tiap buka PowerShell),
atur lewat pengaturan Environment Variables Windows, atau tambahkan ke
`$PROFILE` PowerShell.

## Langkah 3b — Codex lewat router

Codex mengirim permintaan format OpenAI Responses. Di PowerShell:

```powershell
$env:OPENAI_BASE_URL = "http://127.0.0.1:8317/v1"
$env:OPENAI_API_KEY = "<token-router-yang-disalin>"
codex "halo, jawab singkat"
```

Penjelasan:

- `OPENAI_BASE_URL` memakai `/v1` di ujung karena Codex menambahkan
  `/responses` setelah base URL → `http://127.0.0.1:8317/v1/responses`.
  Router juga menyediakan alias `POST /responses`, jadi bila Codex
  versi lain memakai base tanpa `/v1`, tetap bisa dicoba:
  `$env:OPENAI_BASE_URL = "http://127.0.0.1:8317"`.
- `OPENAI_API_KEY` diisi **token router**. Codex mengirimnya lewat
  header `Authorization: Bearer`; router menerimanya sebagai token
  lokal.
- Model yang diminta Codex (mis. `gpt-5`) harus ada di salah satu
  provider yang terhubung.

## Langkah 4 — Cek apakah permintaan benar-benar lewat router

1. Di AkunHub → menu **Usage** → seksi "Pemakaian Router": setiap
   permintaan Claude Code/Codex yang berhasil tercatat di sana
   (provider, model, token masuk/keluar, latensi). Angka ini berasal
   dari log nyata router, bukan karangan.
2. Bila tidak ada catatan padahal perintah sudah dijalankan, berarti
   permintaan TIDAK lewat router — periksa lagi variabel environment
   di langkah 3 (tutup lalu buka ulang terminal setelah mengubahnya).

## Bila gagal — pesan error dan artinya

| Pesan | Artinya | Yang dilakukan |
|---|---|---|
| `401` / token tidak valid | Token router salah / belum disalin | Salin ulang token dari menu Endpoint. |
| `404 model tidak dikenal` | Model yang diminta tidak ada di provider yang terhubung | Hubungkan provider yang menyediakan model itu (langkah 1), atau ganti model. |
| `429` lalu jawaban tetap datang | Kuota satu provider habis, router pindah ke provider lain | Normal — itu fallback bekerja. Bila sering, tambah provider cadangan. |
| `502 semua provider gagal` | Semua provider yang dicoba menolak / tidak bisa dihubungi | Cek internet + status key di Providers → Tes. Pesan upstream terakhir ditampilkan di error. |
| `ECONNREFUSED 127.0.0.1:8317` | Router tidak jalan | Buka AkunHub, cek menu Endpoint; bila mati, nyalakan di Settings → Router AI Lokal. |
| Claude Code tetap memakai akun Claude langsung | `ANTHROPIC_BASE_URL` tidak terbaca | Pastikan variabel diisi di terminal YANG SAMA sebelum menjalankan `claude`; tutup-buka ulang terminal bila perlu. |

## Mematikan router

- Menu **Settings** → Router AI Lokal → **OFF**. Port 8317 bebas dan
  Claude Code/Codex kembali memakai pengaturan bawaan mereka
  (atau gagal bila variabel environment masih mengarah ke router —
  hapus variabelnya bila sudah tidak dipakai).
- Menu **Shutdown** mematikan router dulu, baru menutup AkunHub.
