/* Saat Ustası — sesli anlatım, dersler, hataya özel açıklama ve "Günüm".
   saat-ustasi.html'deki ortak parçaları (oku, clockSVG, H, S, app ...) kullanır. */

/* ---------- ses ---------- */
// Öğretmenin kayıtları saat-sesler.js'de. Bir konuşmanın TÜM cümleleri kayıtlıysa kayıt çalar, yoksa cihaz sesi okur.
const cumleler = t => (t.match(/(?:\d\.\d|[^.!?:])+/g) || []).map(x => x.trim()).filter(Boolean);
const TTS = window.speechSynthesis;
let calan = null;
const oynatici = new Audio(); // tek oynatıcı: iPhone'da dokunuşla bir kez açılınca sonraki çalışlar da izinli
const trSes = () => (TTS ? TTS.getVoices().find(v => /^tr([-_]|$)/i.test(v.lang)) : null);
// Ses listesi boş gelirse (bazı telefonlar) yine de tr-TR ile denenir; liste dolu ve Türkçe yoksa okunmaz.
const sesYok = () => !TTS || (TTS.getVoices().length > 0 && !trSes());
if (TTS) TTS.onvoiceschanged = () => { const u = document.getElementById('sesuyari'); if (u) u.hidden = !sesYok(); };

function sus() {
  if (TTS) TTS.cancel();
  if (calan) { calan = null; oynatici.onended = oynatici.onerror = null; oynatici.pause(); }
}
const bekle = ms => new Promise(r => setTimeout(r, ms));

/** Metni seslendirir; bitince çözülür. Ses kapalı/yoksa okuma süresi kadar bekler. */
function speak(metin) {
  sus();
  const sure = Math.max(1400, metin.length * 70);
  if (!S.voice) return bekle(sure);
  const parca = cumleler(metin);
  if (parca.length && parca.every(c => SES_KAYIT[c])) {
    return new Promise(res => {
      const no = calan = {}; let i = 0;
      const cal = () => { oynatici.src = SES_KAYIT[parca[i]]; oynatici.play().catch(res); };
      oynatici.onended = () => { if (calan === no && ++i < parca.length) cal(); else res(); };
      oynatici.onerror = res;
      cal();
    });
  }
  if (sesYok()) return bekle(sure);
  return new Promise(res => {
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = 'tr-TR'; u.rate = 0.9; u.pitch = 1.05;
    const v = trSes(); if (v) u.voice = v;
    let bitti = false;
    const son = () => { if (!bitti) { bitti = true; res(); } };
    u.onend = son; u.onerror = son;
    setTimeout(son, sure * 2 + 2000); // bazı tarayıcılar onend göndermiyor
    TTS.speak(u); // dokunuşla aynı anda çağrılmalı: iPhone gecikmeli ilk konuşmayı engelliyor
  });
}
const dinleBtn = (metin, yazi = 'Dinle') => `<button class="dinle" data-a="say" data-t="${metin.replace(/"/g, '&quot;')}">🔊 ${yazi}</button>`;

/* ---------- kol hareketi ---------- */
const dkTop = (h, m) => (h % 12) * 60 + m;
const dkSaat = t => { const x = ((t % 720) + 720) % 720; return { h: Math.floor(x / 60) || 12, m: x % 60 }; };

/** Kadranı verilen saate akıtarak götürür (yelkovan döndükçe akrep de ilerler). */
function akit(hedef, secenek, sure = 1200) {
  const no = akimNo = akimNo + 1;
  const bas = dkTop(H.h, H.m);
  let fark = dkTop(hedef.h, hedef.m) - bas;
  if (fark < 0) fark += 720;
  if (fark > 360) fark -= 720;
  const t0 = performance.now();
  return new Promise(res => {
    const kare = now => {
      if (no !== akimNo) return res();
      const p = Math.min(1, (now - t0) / sure);
      const x = dkSaat(bas + fark * p);
      const c = document.getElementById('clock');
      if (!c) return res();
      c.innerHTML = clockSVG(x.h, x.m, secenek);
      if (p < 1) requestAnimationFrame(kare);
      else { H = { h: hedef.h, m: hedef.m }; c.innerHTML = clockSVG(H.h, H.m, secenek); res(); }
    };
    if (!fark) { H = { h: hedef.h, m: hedef.m }; redrawWith(secenek); return res(); }
    requestAnimationFrame(kare);
  });
}
let akimNo = 0;
function redrawWith(o) { const c = document.getElementById('clock'); if (c) c.innerHTML = clockSVG(H.h, H.m, o); }

/* ---------- hataya özel açıklama ---------- */
const sayiAdi = m => AD[(m / 5) || 12];

/** hedef ve çocuğun verdiği {h,m} arasındaki hatayı tanır, ne yapacağını söyler. */
function teshis(hedef, verilen, kuruyor) {
  const { h, m } = hedef;
  const s = sonraki(h);
  // kollar karışmış: akrep yelkovanın, yelkovan akrebin yerinde
  if (verilen.h === ((m / 5) || 12) && verilen.m === (h % 12) * 5) {
    return 'Akrep ile yelkovanı karıştırdın. Kısa olan akrep saati, uzun olan yelkovan dakikayı gösterir.';
  }
  if (m !== 0 && m !== 30 && verilen.m === (60 - m) % 60) {
    return m < 30
      ? 'Geçiyor ile var karıştı. Yelkovan sağ taraftaysa geçiyor deriz.'
      : 'Geçiyor ile var karıştı. Yelkovan sol taraftaysa var deriz.';
  }
  if (verilen.m === m && verilen.h !== h) {
    if (m > 30 && verilen.h === s) {
      return `Akrep ${AD[s]} sayısına yaklaştı ama henüz varmadı. Bu yüzden saat hâlâ ${AD[h]} ile ${AD[s]} arasında.`;
    }
    return m === 0
      ? `Yelkovan doğru. Akrep ${AD[h]} sayısını göstermeli.`
      : `Yelkovan doğru. Akrep ${AD[h]} ile ${AD[s]} arasında olmalı.`;
  }
  if (verilen.h === h && verilen.m !== m) {
    return `Akrep doğru yerde. ${kuruyor ? 'Yelkovanı' : 'Yelkovana tekrar bak. O'} ${sayiAdi(m)} sayısı${kuruyor ? 'na getir.' : 'nda.'}`;
  }
  return `Önce uzun yelkovana bak: ${sayiAdi(m)} sayısında olmalı. Sonra kısa akrebe bak.`;
}

/** "Saat ... " cümlesinden {h,m} bulur (okuma sorusunda seçilen şık için). */
function cozumle(cumle) {
  for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m += 5) if (oku(h, m) === cumle) return { h, m };
  return null;
}

/* ---------- dersler ---------- */
const DERSLER = [
  {
    id: 'kollar', ad: 'Akrep ve yelkovan', simge: '👋', dk: [0],
    anlatim: [
      { de: 'Merhaba! Bugün saatin iki kolunu tanıyacağız.', saat: [12, 0] },
      { de: 'Bu kısa olan kolun adı akrep. Akrep bize saati söyler.', saat: [3, 0], tek: 'h', vurgu: 'h' },
      { de: 'Bu uzun olan kolun adı yelkovan. Yelkovan bize dakikayı söyler.', saat: [3, 0], tek: 'm', vurgu: 'm' },
      { de: 'İkisi birlikte çalışır. Yelkovan hızlı döner, akrep yavaş yürür.', saat: [3, 0] },
      { de: 'Bak! Yelkovan bir tam tur dönünce akrep yalnızca bir sayı ilerliyor.', saat: [4, 0], tur: true },
    ],
    uygula: [{ dokun: 'h', de: 'Sıra sende. Akrebe, yani kısa kola dokun.' }, { dokun: 'm', de: 'Şimdi yelkovana, yani uzun kola dokun.' }],
    sorular: [{ kol: 'h' }, { kol: 'm' }, { kol: 'h' }],
  },
  {
    id: 'tam', ad: 'Tam saatler', simge: '🕒', dk: [0],
    anlatim: [
      { de: 'Uzun yelkovan on iki sayısını gösteriyorsa saat tamdır.', saat: [12, 0], vurgu: 'm' },
      { de: 'O zaman kısa akrebe bakarız. Akrep üçü gösteriyor: Saat üç.', saat: [3, 0], vurgu: 'h' },
      { de: 'Akrep yediyi gösterince: Saat yedi.', saat: [7, 0], vurgu: 'h' },
    ],
    uygula: [{ hedef: [5, 0] }, { hedef: [9, 0] }],
  },
  {
    id: 'buc', ad: 'Buçuk', simge: '🌗', dk: [30],
    anlatim: [
      { de: 'Yelkovan yarım tur döndü ve altı sayısına geldi. Buna buçuk deriz.', saat: [2, 30], vurgu: 'm' },
      { de: 'Akrebe dikkat! Akrep iki ile üçün tam ortasında.', saat: [2, 30], vurgu: 'h' },
      { de: 'Akrep henüz üçe varmadı. Bu yüzden saat iki buçuk.', saat: [2, 30], vurgu: 'h' },
      { de: 'Bir istisna var: on iki buçuğa saat yarım deriz.', saat: [12, 30] },
    ],
    uygula: [{ hedef: [4, 30] }, { hedef: [8, 30] }],
  },
  {
    id: 'ceyrek', ad: 'Çeyrek geçiyor, çeyrek var', simge: '🍕', dk: [15, 45],
    anlatim: [
      { de: 'Kadranı dörde bölersek her parçaya çeyrek deriz.', saat: [3, 0], renk: true },
      { de: 'Yelkovan üç sayısında: çeyrek geçti. Saat üçü çeyrek geçiyor.', saat: [3, 15], vurgu: 'm', renk: true },
      { de: 'Yelkovan sağ taraftayken geçiyor deriz ve geride kalan saati söyleriz.', saat: [3, 15], vurgu: 'h', renk: true },
      { de: 'Yelkovan dokuz sayısında: tama bir çeyrek kaldı. Saat dörde çeyrek var.', saat: [3, 45], vurgu: 'm', renk: true },
      { de: 'Yelkovan sol taraftayken var deriz ve gideceğimiz saati söyleriz. Akrep dörde yaklaştı ama henüz varmadı.', saat: [3, 45], vurgu: 'h', renk: true },
    ],
    uygula: [{ hedef: [6, 15] }, { hedef: [7, 45] }],
  },
  {
    id: 'bes', ad: 'Beşer beşer dakikalar', simge: '🖐️', dk: [5, 10, 20, 25, 35, 40, 50, 55],
    anlatim: [
      { de: 'Kadrandaki her büyük sayı arasında beş dakika vardır. Beşer beşer sayalım.', saat: [2, 0], dakika: true },
      { de: 'Beş. Saat ikiyi beş geçiyor.', saat: [2, 5], vurgu: 'm', dakika: true },
      { de: 'On. Saat ikiyi on geçiyor.', saat: [2, 10], vurgu: 'm', dakika: true },
      { de: 'Yirmi. Saat ikiyi yirmi geçiyor.', saat: [2, 20], vurgu: 'm', dakika: true },
      { de: 'Yelkovan sol tarafa geçince, tama kaç dakika kaldığını söyleriz. Saat üçe yirmi var.', saat: [2, 40], vurgu: 'm', dakika: true, renk: true },
      { de: 'Saat üçe on var. Akrep üçe çok yakın ama henüz varmadı.', saat: [2, 50], vurgu: 'h', dakika: true, renk: true },
    ],
    uygula: [{ hedef: [5, 10] }, { hedef: [8, 55] }],
  },
  {
    id: 'dijital', ad: 'Dijital saat', simge: '📟', dk: [0, 15, 30, 45], dijital: true,
    anlatim: [
      { de: 'Dijital saatte iki sayı görürüz. Soldaki saati, sağdaki dakikayı gösterir.', saat: [7, 30], yazi: '07.30' },
      { de: 'Sıfır yedi nokta otuz: saat yedi buçuk.', saat: [7, 30], yazi: '07.30' },
      { de: 'Bir günde yirmi dört saat vardır. Akrep bir günde iki tur döner.', saat: [12, 0], yazi: '12.00' },
      { de: 'Öğleden sonra on ikinin üstüne sayarız. Öğleden sonra saat bir, dijital saatte on üçtür.', saat: [1, 0], yazi: '13.00' },
    ],
    uygula: [{ hedef: [4, 15], yazi: '04.15' }, { hedef: [9, 45], yazi: '21.45' }],
  },
];
const dersAcik = i => i === 0 || !!S.ders[DERSLER[i - 1].id];

let D = null; // açık ders durumu

function derslerEkrani() {
  clearT(); sus(); akimNo++; G = null; D = null; onTurn = null;
  app.innerHTML = `
  <div class="top"><button class="back" data-a="home">← Çık</button><span class="sp"></span></div>
  <div class="q">Dersler</div>
  <div class="lessons">${DERSLER.map((d, i) => `<button class="lesson" data-a="ders" data-i="${i}" ${dersAcik(i) ? '' : 'disabled'}>
      <i>${dersAcik(i) ? d.simge : '🔒'}</i><span><b>${i + 1}. ${d.ad}</b><small>${S.ders[d.id] ? '★'.repeat(S.ders[d.id]) + ' tamamlandı' : dersAcik(i) ? 'başla' : 'önce üstteki dersi bitir'}</small></span></button>`).join('')}</div>
  <div class="row"><button class="btn alt" data-a="serbest">Serbest çevir</button></div>`;
  window.scrollTo(0, 0);
}

function dersUst(d, bolum) {
  return `<div class="top"><button class="back" data-a="dersler">← Dersler</button><span class="sp"></span><span class="pill">${bolum}</span></div>
    <div class="q">${d.simge} ${d.ad}</div>`;
}
const dersSecenek = a => ({ halves: !!a.renk, mins: !!a.dakika, only: a.tek, hi: a.vurgu });

/* 1) anlatım */
function dersBaslat(i) {
  clearT(); sus(); akimNo++; G = null; onTurn = null;
  D = { i, d: DERSLER[i], adim: 0, dogru: 0, uyg: 0, soru: 0 };
  H = { h: 12, m: 0 };
  app.innerHTML = `${dersUst(D.d, 'Anlatım')}
    <div class="clockwrap">${clockEl(12, 0, {})}${LEGEND}</div>
    <div class="dijbig" id="dij" hidden></div>
    <div class="explain say" id="soz" aria-live="polite"></div>
    <div class="row"><button class="btn alt" data-a="tekrar">🔊 Tekrar dinle</button><button class="btn" data-a="ileri" id="ileri">İleri</button></div>
    <p class="note" id="sesuyari" ${sesYok() ? '' : 'hidden'} style="text-align:center">Bu cihazda Türkçe ses bulunamadı. Yazıları birlikte okuyabilirsiniz.</p>`;
  window.scrollTo(0, 0);
  anlat();
}
async function anlat() {
  const a = D.d.anlatim[D.adim], d = D, adim = D.adim, o = dersSecenek(a);
  document.getElementById('soz').textContent = a.de;
  const dij = document.getElementById('dij');
  dij.hidden = !a.yazi; dij.textContent = a.yazi || '';
  clockOpts = o;
  const ses = speak(a.de);
  const hedef = { h: a.saat[0], m: a.saat[1] };
  if (a.tur) {
    // tam bir tur: üçten dörde, yarımşar
    H = { h: 3, m: 0 };
    await akit({ h: 3, m: 30 }, o, 1600);
    if (D !== d || D.adim !== adim) return; // bu sırada başka adıma geçildi
    await akit(hedef, o, 1600);
  } else await akit(hedef, o);
  await ses;
}

/* 2) sıra sende */
function uygulaEkrani() {
  clearT(); sus(); akimNo++;
  const g = D.d.uygula[D.uyg];
  D.kilit = false;
  if (g.dokun) {
    H = { h: 10, m: 10 }; clockOpts = {};
    app.innerHTML = `${dersUst(D.d, 'Sıra sende')}
      <div class="clockwrap">${clockEl(10, 10, {})}${LEGEND}</div>
      <div class="explain say" id="soz">${g.de}</div>
      <div class="row">${dinleBtn(g.de)}<button class="btn alt kolbtn" data-a="kol" data-k="h">Kısa kol</button><button class="btn alt kolbtn" data-a="kol" data-k="m">Uzun kol</button></div>
      <div class="fb" id="fb" aria-live="polite"></div><div id="after"></div>`;
    document.getElementById('clock').classList.add('tap');
    speak(g.de);
    return;
  }
  const [h, m] = g.hedef;
  const de = g.yazi ? `Dijital saatte ${g.yazi} yazıyor. Aynı saati kollarla göster.` : `${oku(h, m)}. Bunu saatte göster.`;
  H = { h: 12, m: 0 }; clockOpts = { knobs: true };
  app.innerHTML = `${dersUst(D.d, 'Sıra sende')}
    <div class="explain say" id="soz">${de}</div>
    ${g.yazi ? `<div class="dijbig">${g.yazi}</div>` : ''}
    <div class="clockwrap">${clockEl(12, 0, clockOpts)}${LEGEND}</div>
    ${NUDGE}
    <div class="row">${dinleBtn(de)}<button class="btn" data-a="dkontrol" id="check">Kontrol et</button></div>
    <div class="fb" id="fb" aria-live="polite"></div><div id="after"></div>`;
  window.scrollTo(0, 0);
  speak(de);
}
const ilerleBtn = yazi => `<div class="row"><button class="btn" data-a="devam" id="devam">${yazi}</button></div>`;

function kolSecildi(k) {
  if (!D || D.kilit) return;
  const g = D.d.uygula[D.uyg];
  if (!g || !g.dokun || D.soruda) return;
  const fb = document.getElementById('fb');
  redrawWith({ hi: k });
  if (k === g.dokun) {
    D.kilit = true; sYes();
    const t = k === 'h' ? 'Evet! Bu akrep, saati gösterir.' : 'Evet! Bu yelkovan, dakikayı gösterir.';
    fb.textContent = t; speak(t);
    document.getElementById('after').innerHTML = ilerleBtn('Devam');
  } else {
    sNo();
    const t = g.dokun === 'h' ? 'O uzun kol, yelkovan. Akrep kısa olan.' : 'O kısa kol, akrep. Yelkovan uzun olan.';
    fb.textContent = t; speak(t);
  }
}
function dersKontrol() {
  if (D.kilit) return;
  const g = D.d.uygula[D.uyg], hedef = { h: g.hedef[0], m: g.hedef[1] };
  const fb = document.getElementById('fb');
  if (H.h === hedef.h && H.m === hedef.m) {
    D.kilit = true; sYes();
    const t = `Harika! ${oku(hedef.h, hedef.m)}.`;
    fb.textContent = t; speak(t);
    document.querySelectorAll('.nudge button,#check').forEach(b => b.disabled = true);
    document.getElementById('after').innerHTML = ilerleBtn('Devam');
  } else {
    sNo();
    const t = teshis(hedef, H, true);
    fb.textContent = t; speak(t);
  }
}

/* 3) üç küçük soru */
function soruHazirla() {
  if (D.d.sorular) return D.d.sorular;
  const gor = new Set(), out = [], dk = D.d.dk;
  while (out.length < 3) {
    // iki seçenekli derste (çeyrek geçiyor / var) sırayla ikisi de sorulur
    const m = dk.length === 2 ? dk[out.length % 2] : dk[Math.floor(Math.random() * dk.length)];
    const h = 1 + Math.floor(Math.random() * 12);
    if (!gor.has(h + ':' + m)) { gor.add(h + ':' + m); out.push({ h, m }); }
  }
  return out;
}
const dij12 = (h, m) => `${iki(h)}.${iki(m)}`;
function dersSorusu() {
  clearT(); sus(); akimNo++;
  D.soruda = true; D.deneme = 0; D.kilit = false;
  const q = D.sorular[D.soru];
  let secenekler, dogru, soru, kadran;
  if (q.kol) {
    soru = 'Parlayan kolun adı ne?'; dogru = q.kol === 'h' ? 'Akrep' : 'Yelkovan';
    secenekler = ['Akrep', 'Yelkovan']; kadran = clockEl(10, 10, { hi: q.kol });
  } else {
    kadran = clockEl(q.h, q.m, {});
    if (D.d.dijital) {
      soru = 'Bu saat dijital saatte nasıl yazılır?'; dogru = dij12(q.h, q.m);
      secenekler = shuffle([dogru, dij12(sonraki(q.h), q.m), dij12(q.h, (q.m + 30) % 60), dij12((q.m / 5) || 12, (q.h % 12) * 5)]);
      secenekler = [...new Set(secenekler)];
    } else {
      soru = 'Saat kaç?'; dogru = oku(q.h, q.m);
      secenekler = shuffle([dogru, ...distractors(q.h, q.m)]);
    }
  }
  D.dogruSik = dogru; D.soruMetni = soru; D.siklar = secenekler;
  app.innerHTML = `${dersUst(D.d, `Soru ${D.soru + 1} / 3`)}
    <div class="explain say">${soru}</div>
    <div class="clockwrap">${kadran}</div>
    <div class="opts">${secenekler.map(s => `<button class="opt" data-a="dsik" data-v="${s}">${s}</button>`).join('')}</div>
    <div class="row">${dinleBtn(soru, 'Soruyu dinle')}${D.d.dijital ? '' : '<button class="dinle" data-a="sikoku">🔊 Seçenekleri dinle</button>'}</div>
    <div class="fb" id="fb" aria-live="polite"></div><div id="after"></div>`;
  window.scrollTo(0, 0);
  speak(soru);
}
function dersSik(b) {
  if (D.kilit) return;
  const q = D.sorular[D.soru], v = b.dataset.v, fb = document.getElementById('fb');
  const bitir = () => {
    D.kilit = true;
    document.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.dataset.v === D.dogruSik) x.classList.add('right'); });
    document.getElementById('after').innerHTML = ilerleBtn(D.soru === 2 ? 'Dersi bitir' : 'Sonraki soru');
  };
  if (v === D.dogruSik) {
    if (!D.deneme) D.dogru++;
    sYes(); b.classList.add('right');
    const t = `Doğru! ${D.dogruSik}.`;
    fb.textContent = t; speak(D.d.dijital ? 'Doğru!' : t); bitir();
    return;
  }
  D.deneme++; sNo(); b.classList.add('wrong'); b.disabled = true;
  let t;
  if (q.kol) t = q.kol === 'h' ? 'Parlayan kol kısa. Kısa kol akreptir.' : 'Parlayan kol uzun. Uzun kol yelkovandır.';
  else {
    const verilen = D.d.dijital ? { h: +v.split('.')[0] % 12 || 12, m: +v.split('.')[1] } : cozumle(v.replace(/\.$/, ''));
    t = verilen ? teshis({ h: q.h, m: q.m }, verilen, false) : acikla(q.h, q.m);
  }
  if (D.deneme >= 2 && !q.kol) { t = `Doğrusu: ${D.dogruSik}. ${acikla(q.h, q.m)}`; bitir(); }
  fb.textContent = t; speak(D.d.dijital && !q.kol ? t.replace(/^Doğrusu: [\d.]+\./, '') : t);
}
function dersDevam() {
  if (!D.soruda) {
    D.uyg++;
    if (D.uyg < D.d.uygula.length) return uygulaEkrani();
    D.sorular = soruHazirla();
    return dersSorusu();
  }
  D.soru++;
  if (D.soru < 3) return dersSorusu();
  dersBitti();
}
function dersBitti() {
  clearT(); sus(); akimNo++;
  const yildiz = Math.max(1, D.dogru), d = D.d, i = D.i;
  S.ders[d.id] = Math.max(S.ders[d.id] || 0, yildiz);
  if (DERSLER.every(x => S.ders[x.id])) award('mezun');
  save();
  const t = i < DERSLER.length - 1 ? `Tebrikler! ${d.ad} dersini bitirdin.` : 'Tebrikler! Bütün dersleri bitirdin. Sen bir saat ustasısın!';
  app.innerHTML = `<div class="card end">
    <h2>${d.simge} ${d.ad}</h2>
    <div class="stars" aria-label="${yildiz} yıldız">${[1, 2, 3].map(k => `<span class="${k <= yildiz ? '' : 'off'}">★</span>`).join('')}</div>
    <p>${t}</p>
    <div class="row">${i < DERSLER.length - 1 ? `<button class="btn" data-a="ders" data-i="${i + 1}">Sonraki ders</button>` : ''}<button class="btn alt" data-a="dersler">Dersler</button></div></div>`;
  confetti(70); speak(t);
}

/* ---------- Günüm ---------- */
const GUN = [
  { s: '🌅', ne: 'uyanırım', h: 7, m: 0, dij: '07.00' },
  { s: '🥣', ne: 'kahvaltı yaparım', h: 7, m: 30, dij: '07.30' },
  { s: '🎒', ne: 'okula giderim', h: 8, m: 45, dij: '08.45' },
  { s: '🍲', ne: 'öğle yemeği yerim', h: 12, m: 0, dij: '12.00' },
  { s: '⚽', ne: 'oyun oynarım', h: 4, m: 15, dij: '16.15' },
  { s: '🌙', ne: 'uyurum', h: 9, m: 30, dij: '21.30' },
];
let Y = null;
function gunBaslat() { Y = { i: 0, hata: 0 }; gunSoru(); }
function gunSoru() {
  clearT(); sus(); akimNo++; G = null; D = null; onTurn = null;
  const g = GUN[Y.i], de = `${oku(g.h, g.m)}. Bu saatte ${g.ne}. Saati göster.`;
  H = { h: 12, m: 0 }; clockOpts = { knobs: true }; Y.kilit = false;
  app.innerHTML = `<div class="top"><button class="back" data-a="home">← Çık</button><span class="sp"></span><span class="pill">${Y.i + 1} / ${GUN.length}</span></div>
    <div class="q"><span style="font-size:1.6em">${g.s}</span><br>${oku(g.h, g.m)}, <em>${g.ne}</em>.</div>
    <div class="clockwrap">${clockEl(12, 0, clockOpts)}${LEGEND}</div>
    ${NUDGE}
    <div class="row">${dinleBtn(de)}<button class="btn" data-a="gkontrol" id="check">Kontrol et</button></div>
    <div class="fb" id="fb" aria-live="polite"></div><div id="after"></div>`;
  window.scrollTo(0, 0);
  speak(de);
}
function gunKontrol() {
  if (Y.kilit) return;
  const g = GUN[Y.i], fb = document.getElementById('fb');
  if (H.h === g.h && H.m === g.m) {
    Y.kilit = true; sYes();
    const t = `Çok güzel! Dijital saatte ${g.dij}.`;
    fb.textContent = t; speak(t);
    document.querySelectorAll('.nudge button,#check').forEach(b => b.disabled = true);
    document.getElementById('after').innerHTML = `<div class="row"><button class="btn" data-a="gileri">${Y.i === GUN.length - 1 ? 'Günümü gör' : 'Sonraki'}</button></div>`;
  } else {
    Y.hata++; sNo();
    const t = teshis(g, H, true);
    fb.textContent = t; speak(t);
  }
}
function gunIleri() {
  Y.i++;
  if (Y.i < GUN.length) return gunSoru();
  sus(); award('gunum'); save();
  app.innerHTML = `<div class="card end"><h2>Benim bir günüm</h2>
    <div class="timeline">${GUN.map(g => `<div><svg viewBox="0 0 240 240" aria-hidden="true">${clockSVG(g.h, g.m, {})}</svg><span>${g.s} <b>${g.dij}</b><br>${g.ne}</span></div>`).join('')}</div>
    <div class="row"><button class="btn" data-a="gunum">Tekrar oyna</button><button class="btn alt" data-a="home">Ana ekran</button></div></div>`;
  confetti(80); speak('Tebrikler! Bir gününü saatlerle anlattın.');
}

/* ---------- olaylar ---------- */
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) {
    const a = b.dataset.a, d = b.dataset;
    if (a === 'say') speak(d.t);
    else if (a === 'sikoku') speak((D ? D.siklar : G.siklar).join('. '));
    else if (a === 'dersler') derslerEkrani();
    else if (a === 'serbest') { H = { h: 3, m: 0 }; learn(); }
    else if (a === 'ders') dersBaslat(+d.i);
    else if (a === 'tekrar') anlat();
    else if (a === 'ileri') {
      if (document.getElementById('ileri').disabled) return;
      D.adim++;
      if (D.adim < D.d.anlatim.length) anlat(); else uygulaEkrani();
    }
    else if (a === 'devam') dersDevam();
    else if (a === 'kol') kolSecildi(d.k);
    else if (a === 'dkontrol') dersKontrol();
    else if (a === 'dsik') dersSik(b);
    else if (a === 'gunum') gunBaslat();
    else if (a === 'gkontrol') gunKontrol();
    else if (a === 'gileri') gunIleri();
    return;
  }
  // kollara doğrudan dokunma (1. ders)
  const c = e.target.closest && e.target.closest('.clock.tap');
  if (c && D) {
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 240 - 120, y = (e.clientY - r.top) / r.height * 240 - 120;
    const aci = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    const uzak = k => Math.min(Math.abs(aci - k), 360 - Math.abs(aci - k));
    const dist = Math.hypot(x, y);
    if (dist < 15) return;
    const ha = uzak(hAng(H.h, H.m)), ma = uzak(H.m * 6);
    if (Math.min(ha, ma) > 30) return;
    kolSecildi(ha < ma ? 'h' : 'm');
  }
});

home();
