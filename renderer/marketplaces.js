/* ============ Marketplace (v1.1.34) ============
 * Semua marketplace besar dalam satu menu. Klik sebuah marketplace
 * menambahkannya sebagai layanan tab Akun (kalau belum ada — pola
 * yang sama seperti preset Providers), lalu membukanya di tab
 * sendiri dengan sesi sendiri. Shopee SUDAH layanan bawaan, jadi
 * kartunya menautkan layanan Shopee yang sudah ada — tidak
 * diduplikat sebagai service baru.
 *
 * URL diverifikasi hidup 2026-12-11:
 *  - 200 langsung: Lazada, shop.tiktok.com, Amazon, AliExpress,
 *    Temu, OLX, Shopee.
 *  - 403/406/400 dari proteksi bot (server merespons, bukan mati):
 *    Bukalapak 406, Blibli 403, eBay 403, Zalora 403,
 *    facebook.com/marketplace 400 (butuh login), carousell.com 403.
 *  - Tokopedia: curl 000 (jaringan VM), hidup lewat browser.
 *  - Carousell: www.carousell.com adalah domain resminya untuk
 *    Indonesia (id.carousell.com juga 403; carousell.id tidak ada).
 *
 * LOGO (aturan yang sama seperti Top 20 — asli, flat 2D, tepi
 * bersih, tanpa white fringe):
 *  - Simple Icons: Bukalapak, Blibli, eBay, AliExpress.
 *  - Wikimedia Commons (file resmi): Tokopedia, Lazada (2019),
 *    Temu, Zalora Group, OLX blue, Carousell (wordmark transparan;
 *    file logo.png 303px ditolak karena berlatar abu-abu).
 *  - Amazon: reuse amazon.svg (Wikimedia, sudah ada dari Top 20).
 *  - TikTok Shop: tidak punya file logo mandiri di mana pun —
 *    memakai note TikTok (glyph resmi di logos.js, merek induk
 *    TikTok Shop), BUKAN logo digambar ulang.
 *  - Facebook Marketplace: tidak punya file logo mandiri di mana
 *    pun (tidak ada di Commons) — memakai logo Facebook (merek
 *    induk), BUKAN logo digambar ulang. */
/* global window */
window.MARKETPLACES = [
  { name: 'Shopee', url: 'https://shopee.co.id', service: 'Shopee' },
  { name: 'Tokopedia', url: 'https://www.tokopedia.com', logo: 'tokopedia.svg' },
  { name: 'Lazada', url: 'https://www.lazada.co.id', logo: 'lazada.svg' },
  { name: 'Bukalapak', url: 'https://www.bukalapak.com', logo: 'bukalapak.svg' },
  { name: 'Blibli', url: 'https://www.blibli.com', logo: 'blibli.svg' },
  { name: 'TikTok Shop', url: 'https://shop.tiktok.com', logo: 'tiktokshop.svg' },
  { name: 'Amazon', url: 'https://www.amazon.com', logo: 'amazon.svg' },
  { name: 'eBay', url: 'https://www.ebay.com', logo: 'ebay.svg' },
  { name: 'AliExpress', url: 'https://www.aliexpress.com', logo: 'aliexpress.svg' },
  { name: 'Temu', url: 'https://www.temu.com', logo: 'temu.svg' },
  { name: 'Zalora', url: 'https://www.zalora.co.id', logo: 'zalora.svg' },
  { name: 'Carousell', url: 'https://www.carousell.com', logo: 'carousell.png' },
  { name: 'OLX', url: 'https://www.olx.co.id', logo: 'olx.svg' },
  { name: 'Facebook Marketplace', url: 'https://www.facebook.com/marketplace', logo: 'facebookmarketplace.svg' },
];
