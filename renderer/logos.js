/* Logo merek asli (glyph + warna resmi) — dipakai ulang dari prototipe web
   AkunHub yang sudah diaudit visual. Jangan diubah: Muse = logo M biru asli
   dari file yang dikirim user (renderer/assets/muse.png, latar transparan),
   Chrome = logo umum full-colour, TikTok/Instagram/dll = glyph resmi. */
/* global window */
/* ============ Original brand logos (official glyphs, brand colours) ============ */
var P = {
  anthropic:"M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z",
  elevenlabs:"M4.6035 0v24h4.9317V0zm9.8613 0v24h4.9317V0z",
  facebook:"M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  chrome:"M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0zM1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29zM15.273 7.674a5.446 5.446 0 0 1 1.45 7.09l.002.001h-.002l-5.344 9.257c.206.01.413.016.621.016 6.627 0 12-5.373 12-12 0-1.54-.29-3.011-.818-4.364zM12 16.364a4.364 4.364 0 1 1 0-8.728 4.364 4.364 0 0 1 0 8.728Z",
  instagram:"M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
  openai:"M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z",
  protonmail:"m15.24 8.998 3.656-3.073v15.81H2.482C1.11 21.735 0 20.609 0 19.223V6.944l7.58 6.38a2.186 2.186 0 0 0 2.871-.042l4.792-4.284h-.003zm-5.456 3.538 1.809-1.616a2.438 2.438 0 0 1-1.178-.533L.905 2.395A.552.552 0 0 0 0 2.826v2.811l8.226 6.923a1.186 1.186 0 0 0 1.558-.024zM23.871 2.463a.551.551 0 0 0-.776-.068l-3.199 2.688v16.653h1.623c1.371 0 2.481-1.127 2.481-2.513V2.824a.551.551 0 0 0-.129-.36z",
  shopee:"M15.9414 17.9633c.229-1.879-.981-3.077-4.1758-4.0969-1.548-.528-2.277-1.22-2.26-2.1719.065-1.056 1.048-1.825 2.352-1.85a5.2898 5.2898 0 0 1 2.8838.89c.116.072.197.06.263-.039.09-.145.315-.494.39-.62.051-.081.061-.187-.068-.281-.185-.1369-.704-.4149-.983-.5319a6.4697 6.4697 0 0 0-2.5118-.514c-1.909.008-3.4129 1.215-3.5389 2.826-.082 1.1629.494 2.1078 1.73 2.8278.262.152 1.6799.716 2.2438.892 1.774.552 2.695 1.5419 2.478 2.6969-.197 1.047-1.299 1.7239-2.818 1.7439-1.2039-.046-2.2878-.537-3.1278-1.19l-.141-.11c-.104-.08-.218-.075-.287.03-.05.077-.376.547-.458.67-.077.108-.035.168.045.234.35.293.817.613 1.134.775a6.7097 6.7097 0 0 0 2.8289.727 4.9048 4.9048 0 0 0 2.0759-.354c1.095-.465 1.8029-1.394 1.9449-2.554zM11.9986 1.4009c-2.068 0-3.7539 1.95-3.8329 4.3899h7.6657c-.08-2.44-1.765-4.3899-3.8328-4.3899zm7.8516 22.5981-.08.001-15.7843-.002c-1.074-.04-1.863-.91-1.971-1.991l-.01-.195L1.298 6.2858a.459.459 0 0 1 .45-.494h4.9748C6.8448 2.568 9.1607 0 11.9996 0c2.8388 0 5.1537 2.5689 5.2757 5.7898h4.9678a.459.459 0 0 1 .458.483l-.773 15.5883-.007.131c-.094 1.094-.979 1.9769-2.0709 2.0059z",
  suno:"M16.5 0C20.642 0 24 5.373 24 12h-9c0 6.627-3.358 12-7.5 12C3.358 24 0 18.627 0 12h9c0-6.627 3.358-12 7.5-12Z",
  threads:"M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z",
  tiktok:"M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  youtube:"M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
};
function glyph(d, fill, scale){
  var s = scale || 0.78, off = (24 - 24*s)/2;
  return '<g transform="translate('+off+' '+off+') scale('+s+')"><path d="'+d+'" fill="'+fill+'"/></g>';
}
function chromeLogo(){
  var parts = P.chrome.split(/(?=M)/).filter(function(x){return x.length>3;});
  var cols = ["#EA4335","#FBBC04","#34A853","#4285F4"];
  var out = "";
  for (var i=0;i<parts.length;i++) out += '<path d="'+parts[i]+'" fill="'+(cols[i]||"#4285F4")+'"/>';
  return '<rect width="24" height="24" fill="#fff"/><g transform="translate(1.6 1.6) scale(0.867)">'+out+'</g>';
}
function gmailLogo(){
  /* Logo Gmail ASLI (ikon "M" 2020, 5 path warna resmi Google) —
   * file: renderer/assets/gmail.svg (Wikimedia Commons, "Gmail icon
   * (2020).svg"). Menggantikan gambar ulang dari rect+polygon
   * (v1.1.31 ke bawah) yang proporsinya tidak sama dengan aslinya. */
  return assetImg('gmail.svg', 'Gmail');
}
function assetImg(file, alt){
  /* Logo ASLI sebagai file (SVG resmi dari pemilik merek), bukan
   * gambar ulang: dirender sebagai <img> seperti muse.png — file
   * SVG itu dokumen sendiri, jadi gradient/mask di dalamnya tidak
   * bisa bertabrakan dengan id di halaman (penyebab logo Gemini
   * jadi kotak putih kosong di v1.1.31 ke bawah: glyph inline
   * memakai fill url(#gemGrad) yang gagal ter-resolve). */
  return '<img src="assets/' + file + '" alt="' + alt + '" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:contain;display:block"/>';
}
function museLogo(){
  /* Logo Muse asli dari gambar yang dikirim user (mus.png): huruf M biru
     coretan tangan, bukan lagi path SVG yang digambar tangan sendiri.
     File: renderer/assets/muse.png — latar putih sudah dibuang jadi
     transparan, M biru #016AE9-ish utuh tanpa diubah bentuk/warnanya. */
  return assetImg('muse.png', 'Muse');
}
function flowLogo(){
  var cols=["#FF6AC1","#9B72CB","#4285F4","#34A853","#FBBC04","#EA4335"], out='<rect width="24" height="24" fill="#fff"/>';
  for (var i=0;i<6;i++){
    out += '<ellipse cx="12" cy="7.6" rx="3.1" ry="5.2" fill="'+cols[i]+'" opacity="0.82" transform="rotate('+(i*60)+' 12 12)"/>';
  }
  return out + '<circle cx="12" cy="12" r="2.1" fill="#fff"/>';
}
/* v1.1.32: id gradient UNIK per logo yang dirender. Dulu semua
 * instance memakai id yang sama (mis. #dolaGrad); kalau halaman
 * merender logo yang sama dua kali (header grup + kartu + tab),
 * url(#...) bisa ter-resolve ke definisi pertama yang tidak
 * ter-render — logo jadi kotak kosong. Tiap panggilan logoSVG
 * sekarang mendapat nomor urut sendiri. */
var __gradSeq = 0;
function gradId(base) { __gradSeq += 1; return base + '-' + __gradSeq; }
function dolaLogo(){
  var gid = gradId('dolaGrad');
  return '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">'
    + '<stop offset="0%" stop-color="#8B5CF6"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient></defs>'
    + '<rect width="24" height="24" fill="url(#' + gid + ')"/>'
    + '<path d="M15.8 5.2v8.1a4.1 4.1 0 1 1-4.1-4.1" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/>';
}
function manusLogo(){
  return '<rect width="24" height="24" fill="#fff"/>'
    + '<g stroke="#111" stroke-width="2" stroke-linecap="round" fill="none">'
    + '<path d="M7 5.5v7"/><path d="M10.7 4.5v8.5"/><path d="M14.4 5.5v7.5"/><path d="M18 7.5v5"/>'
    + '<path d="M5 11.5c.6 4.8 3.4 7.5 7 7.5s6.4-2.7 7-7.5"/></g>';
}
function outlookLogo(){
  /* Logo Outlook ASLI (ikon Microsoft Office Outlook 2018–sekarang,
   * "O" biru + amplop) — file: renderer/assets/outlook.svg
   * (Wikimedia Commons). Menggantikan gambar ulang lingkaran +
   * kotak hijau (v1.1.31 ke bawah) yang bukan logo aslinya. */
  return assetImg('outlook.svg', 'Outlook');
}
function logoSVG(key){
  /* Muse memakai file PNG asli (bukan SVG), jadi kembalikan <img>-nya
     langsung — membungkusnya di <svg> akan merusak tampilannya.
     v1.1.32: Gemini, Gmail, Instagram, Outlook, dan n8n juga memakai
     file logo ASLI sebagai <img> — glyph inline dengan fill url(#...)
     terbukti rapuh (logo Gemini jadi kotak putih kosong di PC user),
     dan glyph tipis di tile kecil tidak terbaca (logo n8n pucat).
     File gambar terisolasi dari id halaman dan mengisi penuh tile. */
  if (key === "muse") return museLogo();
  if (key === "gemini") return assetImg('gemini.png', 'Gemini');
  if (key === "gmail") return gmailLogo();
  if (key === "instagram") return assetImg('instagram.svg', 'Instagram');
  if (key === "outlook") return outlookLogo();
  if (key === "n8n") return assetImg('n8n.png', 'n8n');
  var inner;
  switch(key){
    case "muse": inner = museLogo(); break;
    case "flow": inner = flowLogo(); break;
    case "dola": inner = dolaLogo(); break;
    case "manus": inner = manusLogo(); break;
    case "chrome": inner = chromeLogo(); break;
    case "claude": inner = '<rect width="24" height="24" fill="#F0EEE6"/>' + glyph(P.anthropic,"#D97757",0.8); break;
    /* v1.1.36: rect hitam "bleed" (x=-1,y=-1,26x26) — menutupi tepi
     * tile sampai ke ujung meski skala fraksional/zoom, supaya tidak
     * ada lagi putih tile yang bocor di pinggir; swirl 0.86 (dulu
     * 0.82) supaya guratan lebih tebal dan rapi di tile kecil.
     * Bentuk swirl TIDAK diubah — ini tetap logo OpenAI/ChatGPT
     * yang benar; Codex tetap awan gradient (codex.png). */
    case "chatgpt": inner = '<rect x="-1" y="-1" width="26" height="26" fill="#000"/>' + glyph(P.openai,"#fff",0.86); break;
    case "suno": inner = '<rect width="24" height="24" fill="#fff"/>' + glyph(P.suno,"#000",0.8); break;
    case "elevenlabs": inner = '<rect width="24" height="24" fill="#fff"/>' + glyph(P.elevenlabs,"#000",0.8); break;
    case "youtube": inner = '<rect width="24" height="24" fill="#fff"/>' + glyph(P.youtube,"#FF0000",0.88); break;
    case "threads": inner = '<rect x="-1" y="-1" width="26" height="26" fill="#000"/>' + glyph(P.threads,"#fff",0.8); break;
    case "facebook": inner = '<rect width="24" height="24" fill="#0866FF"/>' + glyph(P.facebook,"#fff",0.84); break;
    case "tiktok":
      inner = '<rect x="-1" y="-1" width="26" height="26" fill="#010101"/>'
        + '<g transform="translate(2.55 2.4) scale(0.8)"><path d="'+P.tiktok+'" fill="#25F4EE" transform="translate(-0.85 0)"/><path d="'+P.tiktok+'" fill="#FE2C55" transform="translate(0.85 0)"/><path d="'+P.tiktok+'" fill="#fff"/></g>';
      break;
    case "proton": inner = '<rect width="24" height="24" fill="#fff"/>' + glyph(P.protonmail,"#6D4AFF",0.84); break;
    case "shopee": inner = '<rect width="24" height="24" fill="#EE4D2D"/>' + glyph(P.shopee,"#fff",0.8); break;
    default: inner = '<rect width="24" height="24" fill="#fff"/>';
  }
  return '<svg viewBox="0 0 24 24" aria-hidden="true">'+inner+'</svg>';
}

window.logoSVG = logoSVG;

/* ============ Tambah Layanan (v1.1.17): logo otomatis ============ */
/* Layanan yang ditambah user (mis. CapCut) tidak punya glyph di atas.
 * Logonya diambil otomatis dari Simple Icons (CDN, logo resmi):
 * ketik nama dikenal → logo lokal ter-bundel (v1.1.54, tanpa CDN).
 * Kalau slug tidak ada di Simple Icons, gambar gagal dimuat dan
 * renderer menggantinya dengan ubin huruf awal (lihat
 * bindCustomLogoFallbacks di renderer.js) — bukan kotak kosong.
 * URL logo sendiri (opsional, https) menang atas CDN. */
var KNOWN_SLUGS = {
  'capcut': 'capcut', 'canva': 'canva', 'notion': 'notion', 'figma': 'figma',
  'discord': 'discord', 'telegram': 'telegram', 'whatsapp': 'whatsapp',
  'spotify': 'spotify', 'netflix': 'netflix', 'zoom': 'zoom', 'slack': 'slack',
  'trello': 'trello', 'dropbox': 'dropbox', 'google drive': 'googledrive',
  'drive': 'googledrive', 'chatgpt': 'openai', 'openai': 'openai',
  'midjourney': 'midjourney', 'runway': 'runway', 'kling': 'kling',
  'pinterest': 'pinterest', 'linkedin': 'linkedin', 'x': 'x', 'twitter': 'x',
  'github': 'github', 'gitlab': 'gitlab', 'bitbucket': 'bitbucket',
  'reddit': 'reddit', 'snapchat': 'snapchat', 'twitch': 'twitch',
  'vimeo': 'vimeo', 'dailymotion': 'dailymotion', 'soundcloud': 'soundcloud',
  'pocket': 'getpocket', 'evernote': 'evernote', 'asana': 'asana',
  'airtable': 'airtable', 'monday': 'mondaydotcom', 'clickup': 'clickup',
  'obs': 'obsstudio', 'obs studio': 'obsstudio', 'kdenlive': 'kdenlive',
  'davinci': 'davinciresolve', 'filmora': 'wondersharefilmora',
  'kinemaster': 'kinemaster', 'vn': 'vn', 'alight motion': 'alightmotion',
  /* v1.1.26: 19 preset yang logonya SUDAH terverifikasi ada di Simple Icons.
   * Nama-nama preset TANPA logo (Antigravity, OpenAI, Groq, dsb.) sengaja
   * TIDAK ada di sini — mengetiknya tetap jatuh ke ubin huruf awal. */
  'claude code': 'claudecode', 'github copilot': 'githubcopilot',
  'cursor ide': 'cursor', 'cline': 'cline', 'qwen code': 'qwen',
  'gemini cli': 'googlegemini', 'openrouter': 'openrouter', 'kimi': 'kimi',
  'minimax coding': 'minimax', 'minimax (china)': 'minimax', 'deepseek': 'deepseek',
  'alibaba': 'alibabacloud', 'alibaba intl': 'alibabacloud', 'anthropic': 'anthropic',
  'google ai studio': 'googlegemini', 'mistral': 'mistralai',
  'perplexity': 'perplexity', 'nvidia nim': 'nvidia', 'deepgram': 'deepgram',
  'nanobanana': 'googlegemini', 'alibaba chat': 'alibabacloud',
  /* v1.1.34: ERNIE pakai logo Baidu (paw) — ERNIE tidak punya ikon
   * mandiri; Replit Agent pakai slug 'replit' (bukan 'replitagent'). */
  'ernie': 'baidu', 'replit agent': 'replit',
};
function simpleIconSlug(name) {
  var key = String(name || '').toLowerCase().trim();
  if (KNOWN_SLUGS[key]) return KNOWN_SLUGS[key];
  var slug = key.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '').trim();
  return slug;
}
/* v1.1.28: logo LOKAL untuk semua preset (renderer/assets/providers/).
 * Diunduh dari situs resmi provider / Simple Icons — logo tampil
 * walau offline, bukan huruf awal. Peta nama (huruf kecil) -> file.
 * Dipakai customLogoUrl di bawah; mengetik nama ini manual pun
 * langsung dapat logo aslinya. */
var LOCAL_PROVIDER_LOGOS = {
  'claude code': 'claudecode.png', 'antigravity': 'antigravity.png',
  'openai codex': 'codex.png', 'github copilot': 'githubcopilot.svg',
  'cursor ide': 'cursor.svg', 'kilo code': 'kilocode.png', 'cline': 'cline.svg',
  'iflow ai': 'iflow.png', 'qwen code': 'qwen.svg', 'gemini cli': 'googlegemini.png',
  'kiro ai': 'kiro.png', 'openrouter': 'openrouter.svg', 'glm coding': 'glm.png',
  'glm (china)': 'glm.png', 'kimi': 'kimi.svg', 'minimax coding': 'minimax.svg',
  'minimax (china)': 'minimax.svg', 'deepseek': 'deepseek.svg',
  'alibaba': 'alibabacloud.svg', 'alibaba intl': 'alibabacloud.svg',
  'anthropic': 'anthropic.svg', 'openai': 'openai.svg',
  'google ai studio': 'googlegemini.png', 'groq': 'groq.png',
  'xai (grok)': 'xai.svg', 'mistral': 'mistralai.svg',
  'perplexity': 'perplexity.svg', 'together ai': 'together.png',
  'fireworks ai': 'fireworks.png', 'cerebras': 'cerebras.png',
  'cohere': 'cohere.png', 'nvidia nim': 'nvidia.svg', 'nebius ai': 'nebius.png',
  'siliconflow': 'siliconflow.png', 'hyperbolic': 'hyperbolic.png',
  'deepgram': 'deepgram.svg', 'assemblyai': 'assemblyai.png',
  'nanobanana': 'googlegemini.png', 'chutes ai': 'chutes.png',
  'alibaba chat': 'alibabacloud.svg', 'opencode': 'opencode.svg',
  /* v1.1.34: Top 20 AI + Top 20 AI Agent — 10 preset baru + 9 CLI tool
   * baru. Open Interpreter sengaja TIDAK ada di sini: logonya memang
   * tidak ada di mana pun, jadi tabel CLI menampilkannya dengan ikon
   * terminal generik (bukan huruf awal, bukan logo karangan). */
  'devin': 'devin.svg', 'windsurf': 'windsurf.svg',
  'replit agent': 'replit.svg', 'microsoft copilot': 'microsoft-copilot.svg',
  'inflection pi': 'pi.png', 'llama': 'llama.png', 'yi': 'yi.svg',
  'ernie': 'baidu.svg', 'amazon nova': 'amazon.svg', 'ai21 jamba': 'ai21.svg',
  'aider': 'aider.svg', 'openclaw': 'openclaw.jpg',
  'hermes agent': 'hermes-agent.png', 'browser use': 'browseruse.png',
  'openhands': 'openhands.svg', 'crewai': 'crewai.svg',
  'autogen': 'autogen.svg', 'langgraph': 'langgraph.svg',
  'autogpt': 'autogpt.svg',
  /* v1.1.34: logo layanan marketplace (Shopee layanan
   * bawaan, logonya glyph inline; Amazon reuse amazon.svg). */
  'tokopedia': 'tokopedia.svg', 'lazada': 'lazada.svg',
  'bukalapak': 'bukalapak.svg', 'blibli': 'blibli.svg',
  'tiktok shop': 'tiktokshop.svg', 'amazon': 'amazon.svg',
  'ebay': 'ebay.svg', 'aliexpress': 'aliexpress.svg',
  'temu': 'temu.svg', 'zalora': 'zalora.svg',
  'carousell': 'carousell.png', 'olx': 'olx.svg',
  'facebook marketplace': 'facebookmarketplace.svg',
  /* v1.1.54: Render Video + nama manual dikenal — semua lokal, tanpa CDN.
   * Kling/Runway/CapCut ikon resmi dari situsnya; sisanya Simple Icons/
   * Wikimedia/LobeHub dibundel. Berlaku semua menu (Dashboard, Providers,
   * Endpoint, CLI, Group Room, Render/Studio/Vault/Tracker, tab, Cari,
   * Favorit) karena semua lewat logoForService. */
  'kling': 'kling.png', 'kling ai': 'kling.png', 'runway': 'runway.png',
  'capcut': 'capcut.png', 'canva': 'canva.svg', 'notion': 'notion.svg',
  'figma': 'figma.svg', 'discord': 'discord.svg', 'telegram': 'telegram.svg',
  'whatsapp': 'whatsapp.svg', 'spotify': 'spotify.svg', 'netflix': 'netflix.svg',
  'zoom': 'zoom.svg', 'slack': '../slack.svg', 'trello': 'trello.svg',
  'dropbox': 'dropbox.svg', 'google drive': 'googledrive.svg', 'drive': 'googledrive.svg',
  'midjourney': 'midjourney.svg', 'pinterest': 'pinterest.svg',
  'linkedin': 'linkedin.svg', 'x': 'x.svg', 'twitter': 'x.svg',
  'github': 'github.svg', 'gitlab': 'gitlab.svg', 'bitbucket': 'bitbucket.svg',
  'reddit': 'reddit.svg', 'snapchat': 'snapchat.svg', 'twitch': 'twitch.svg',
  'vimeo': 'vimeo.svg', 'dailymotion': 'dailymotion.svg',
  'soundcloud': 'soundcloud.svg', 'pocket': 'pocket.svg', 'evernote': 'evernote.svg',
  'asana': 'asana.svg', 'airtable': 'airtable.svg', 'monday': 'monday.png',
  'clickup': 'clickup.svg', 'obs': 'obsstudio.svg', 'obs studio': 'obsstudio.svg',
  'kdenlive': 'kdenlive.svg', 'davinci': 'davinciresolve.svg',
  'filmora': 'wondersharefilmora.svg', 'kinemaster': 'kinemaster.png',
  'alight motion': 'alightmotion.png', 'pypi': 'pypi.svg', 'docker': 'docker.svg',
  'langsmith': 'langchain.svg', 'langchain': 'langchain.svg',
  'autogen studio': 'autogen.svg', 'vs code': '../vscode.svg',
  'google cloud': '../googlecloud.svg', 'salesforce': '../salesforce.svg',
  'claude': '../claude.svg',
};
function localProviderLogo(name) {
  return LOCAL_PROVIDER_LOGOS[String(name || '').toLowerCase().trim()] || '';
}
function customLogoUrl(svc) {
  if (svc.logoUrl && /^https:\/\//i.test(svc.logoUrl)) return svc.logoUrl;
  /* v1.1.28: aset lokal dulu — file di renderer/assets/providers/.
   * Nama file dari svc.logo (preset) hanya diterima kalau polanya
   * aman (huruf/angka/titik/strip + .svg/.png) supaya tidak ada
   * path traversal dari data store. */
  if (svc.logo && /^[a-z0-9._-]+\.(svg|png)$/i.test(svc.logo)) return 'assets/providers/' + svc.logo;
  var local = localProviderLogo(svc.name);
  if (local) return 'assets/providers/' + local;
  /* v1.1.26: slug null = preset yang SUDAH diverifikasi TIDAK punya logo
   * Simple Icons — langsung ubin huruf, jangan tebak URL CDN yang pasti
   * 404. (slug ''/tidak ada = belum diketahui, tetap ditebak dari nama
   * seperti layanan yang diketik manual.) */
  /* v1.1.54: TIDAK ada CDN logo lagi. Layanan bernama yang dikenal
   * semuanya lokal di atas; nama tak dikenal = ubin huruf jujur
   * (atau logoUrl https pilihan user sendiri di atas). */
  return '';
}
function letterTile(name) {
  var ch = String(name || '?').trim().charAt(0).toUpperCase() || '?';
  return '<span class="letter-tile" aria-hidden="true">' + ch + '</span>';
}
/* v1.1.50 audit logo: ikon full-bleed (kotak app-icon gelap/berwarna
 * penuh) tidak boleh di atas ubin putih — sudut transparannya jadi
 * segitiga putih di pinggir (keluhan user: GLM Z, Kilo, Windsurf/
 * Chutes, Meta, 01.AI). Ikon ini ditandai data-tile="full" dan CSS
 * membuat ubinnya transparan mengikuti kartu. Glyph transparan
 * (gelap/berwarna) tetap ubin putih supaya terbaca. */
var FULL_BLEED_LOGOS = {
  'glm.png': 1, 'chutes.png': 1, 'browseruse.png': 1, 'cohere.png': 1,
  'groq.png': 1, 'kiro.png': 1, 'nebius.png': 1, 'openclaw.jpg': 1,
  'pi.png': 1, 'yi.svg': 1, 'autogen.svg': 1, 'manus.svg': 1,
  'kling.png': 1, 'runway.png': 1, 'capcut.png': 1, 'openhands.svg': 1,
  'linkedin.svg': 1, 'monday.png': 1, 'kinemaster.png': 1, 'alightmotion.png': 1,
};
function logoForService(svc) {
  if (!svc) return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" fill="#fff"/></svg>';
  if (!svc.custom) return logoSVG(svc.id);
  var url = customLogoUrl(svc);
  if (!url) return letterTile(svc.name);
  /* onerror TIDAK dipakai di sini (CSP memblokir inline handler) —
   * fallback dipasang lewat JS setelah render (bindCustomLogoFallbacks). */
  var file = url.split('/').pop();
  var tile = FULL_BLEED_LOGOS[file] ? ' data-tile="full"' : '';
  return '<img class="custom-logo"' + tile + ' data-service-name="' + String(svc.name).replace(/"/g, '') + '" src="' + url + '" alt="' + String(svc.name).replace(/"/g, '') + '" loading="lazy" decoding="async" />';
}
window.simpleIconSlug = simpleIconSlug;
window.localProviderLogo = localProviderLogo;
window.customLogoUrl = customLogoUrl;
window.letterTile = letterTile;
window.logoForService = logoForService;
