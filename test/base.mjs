// Verifica PSYCO: node psyco-verifica.mjs <cartella-app>
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.argv[2] || '.');
const shots = path.join(dir, 'shots'); fs.mkdirSync(shots, { recursive: true });
const types = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png' };
const srv = http.createServer((q, r) => {
  let f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
}).listen(0);
const URL0 = `http://localhost:${srv.address().port}/`;
let ok = 0, ko = 0;
const check = (c, msg) => { c ? ok++ : ko++; console.log(`${c ? '✔' : '✘'} ${msg}`); };

const b = await chromium.launch();
const ctx = await b.newContext({ locale: 'it-IT', viewport: { width: 390, height: 844 } });
const p = await ctx.newPage(); p.setDefaultTimeout(5000);
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/fonts\.g/.test(m.text()) && errs.push(m.text()));
let gc = 0; await ctx.route(/gc\.zgo\.at/, r => { gc++; r.fulfill({ contentType: 'text/javascript', body: '' }); });   // niente visite finte nelle statistiche
await p.goto(URL0); await p.waitForLoadState('networkidle');
check(gc === 1 && await p.evaluate(() => document.querySelector('script[data-goatcounter]').dataset.goatcounter === 'https://brodev-ale.goatcounter.com/count'), 'contatore visite caricato una volta');

// file PWA
for (const f of ['manifest.webmanifest', 'sw.js', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', '.nojekyll']) check(fs.existsSync(path.join(dir, f)), `esiste ${f}`);
const swOk = await p.evaluate(async () => { const r = await Promise.race([navigator.serviceWorker.ready, new Promise(s => setTimeout(s, 5000))]); return !!r?.active; });
check(swOk, 'service worker registrato');

const noHScroll = async name => {
  for (const w of [360, 390, 430]) {
    await p.setViewportSize({ width: w, height: 800 });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    if (sw > w) { check(false, `${name}: scroll orizzontale a ${w}px (${sw})`); return; }
  }
  check(true, `${name}: nessuno scroll orizzontale 360/390/430`);
  await p.setViewportSize({ width: 390, height: 844 });
};
const atHome = () => p.evaluate(() => !!document.querySelector('.gear[data-go]'));

// dati di esempio per la settimana (per i grafici)
await p.evaluate(() => {
  const S = JSON.parse(localStorage.getItem('psyco.v1') || '{}');
  const pad = n => String(n).padStart(2, '0'), now = new Date();
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const pat = [ {m:['joy'],p:['sad'],s:['sad','fear']}, {m:['fear'],p:['fear','anger'],s:['sad']}, {m:['joy'],p:['joy'],s:['anger']},
    {m:['sad'],p:['disgust'],s:['joy']}, {m:['joy'],p:['joy'],s:['joy','fear']}, {m:['fear'],p:['sad'],s:['sad']}, {m:['joy'],p:[],s:[]} ];
  S.questions = ["Come sarebbe la mia vita se fosse in linea con i miei valori?","Quali sono le tre cose che per me contano davvero?","Per cosa provo gratitudine oggi?"].map((t, i) => ({ id:'q' + i, text:t, answers:[] }));
  S.days = S.days || {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon); d.setDate(mon.getDate() + i - 7);
    const d2 = new Date(mon); d2.setDate(mon.getDate() + i);
    const k = x => `${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())}`;
    S.days[k(d)] = { mood: pat[(i + 3) % 7], notes: {m:'',p:'',s:''}, done: i % 2 ? [{ id:'b478', t:'8:10', s:76 }] : [] };
    if (d2 <= now) S.days[k(d2)] = { mood: pat[i], notes: {m:'',p:'',s:''}, done: i % 3 ? [{ id:'m-body', t:'21:00', s:600 }] : [] };
  }
  localStorage.setItem('psyco.v1', JSON.stringify(S));
});
await p.reload(); await p.waitForLoadState('networkidle');

// home
await p.click('.why summary'); await p.waitForTimeout(100);
check(await p.evaluate(() => document.querySelectorAll('.more a[href*="wikipedia.org"]').length >= 1), 'link per saperne di più presenti');
check(await p.evaluate(() => document.querySelector('.why').open && document.querySelector('.why p').textContent.length > 30 && document.querySelector('.eg p').textContent.length > 30), 'spiegazione ed esempio della frase si aprono');
await p.screenshot({ path: `${shots}/00-frase.png`, clip: { x:0, y:0, width:390, height:900 } });
await noHScroll('Oggi');
await p.screenshot({ path: `${shots}/01-oggi.png`, fullPage: true });

// tab
for (const [t, n] of [['pratica', '02-pratica'], ['diario', '03-diario'], ['quesiti', '04-quesiti']]) {
  await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(200);
  await noHScroll(t);
  await p.screenshot({ path: `${shots}/${n}.png`, fullPage: true });
  await p.evaluate(() => history.back()); await p.waitForTimeout(200);
  check(await atHome(), `${t}: indietro torna alla home`);
}
// tab non accumulano cronologia
await p.click('[data-tab="pratica"]'); await p.click('[data-tab="diario"]'); await p.click('[data-tab="quesiti"]');
await p.evaluate(() => history.back()); await p.waitForTimeout(200);
check(await atHome(), 'più tab di fila: un solo indietro torna alla home');

// tasto per compilare il diario
await p.click('[data-tab="diario"]'); await p.click('.dnow [data-emos]'); await p.waitForTimeout(150);
await p.click('.prow[data-w="joy"]'); await p.click('.prow[data-w="joy/proud"]'); await p.click('[data-mark="joy/proud"]'); await p.click('[data-done]'); await p.waitForTimeout(250);
check(/Orgoglioso/.test(await p.innerText('.dnow')), 'Diario: dal tasto in alto si segna come ci si sente adesso');
await p.evaluate(() => { toggleMood(today(), slotNow(), 'joy/proud'); render(); }); await p.screenshot({ path: `${shots}/19-diario-tasto.png` });
// grafico: tooltip e legenda
await p.click('[data-tab="diario"]'); await p.waitForTimeout(200);
await p.click('rect[data-i="0"]'); await p.waitForTimeout(100);
check(await p.isVisible('#tip'), 'grafico: tocco su un giorno mostra il dettaglio');
await p.screenshot({ path: `${shots}/03b-diario-tooltip.png` });
await p.click('[data-f="sad"]'); await p.waitForTimeout(200);
check(await p.evaluate(() => document.querySelectorAll('.lg.off').length === 5), 'legenda: isola una emozione');
await p.screenshot({ path: `${shots}/03c-diario-focus.png` });
await p.click('[data-f="sad"]');
await p.click('[data-pie="s"]'); await p.waitForTimeout(100);
check(await p.evaluate(() => /Sera:/.test(document.querySelector('#pdet').textContent)), 'torta della sera: dettaglio');
await p.evaluate(() => document.querySelector('.pies').scrollIntoView({ block:'center' }));
await p.screenshot({ path: `${shots}/03d-torte.png` });
await p.click('[data-w="-1"]'); await p.waitForTimeout(150);
check(await p.evaluate(() => /scorsa/.test(document.body.textContent)), 'settimana precedente');
await p.click('.day[data-day]'); await p.waitForTimeout(150);
check(await p.evaluate(() => !document.querySelector('#diary textarea.note')), 'giorno del calendario: nessuno spazio extra per le note');
await noHScroll('Giorno');
await p.screenshot({ path: `${shots}/05-giorno.png`, fullPage: true });
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
check(await atHome(), 'giorno → diario → home con due indietro');

// ruota: dal diario alla parola precisa, indietro un livello alla volta
await p.click('#diary .row:nth-child(2) [data-ruota]'); await p.waitForTimeout(250);
check(await p.locator('.wheel .wseg').count() === 114, 'ruota intera: 6 famiglie, 36 emozioni, 72 sfumature');
await noHScroll('Ruota'); await p.screenshot({ path: `${shots}/17-ruota.png`, fullPage: true });
await p.locator('.wheel [data-w="anger/hurt"]').click(); await p.waitForTimeout(250);
check(await p.locator('.wheel .wseg').count() === 25 && await p.isVisible('.wsel [data-mark="anger/hurt/devastated"]'), 'tocco su uno spicchio: famiglia ingrandita con la parola aperta');
await p.click('[data-mark="anger/hurt"]'); await p.screenshot({ path: `${shots}/18-ruota-famiglia.png`, fullPage: true });
await noHScroll('Ruota, famiglia');
await p.click('.wopt[data-mark="anger/hurt/devastated"]'); check(/Segnata/.test(await p.innerText('.wopt[data-mark="anger/hurt/devastated"]')) && await p.isVisible('.wtags [data-mark="anger/hurt/devastated"]'), 'parola segnata: spunta, scritta e riepilogo in basso');
await p.screenshot({ path: `${shots}/20-selezione.png` });
await p.click('.wtags [data-mark="anger/hurt/devastated"]'); check(await p.locator('.wopt.on').count() === 1, 'dal riepilogo in basso si toglie una parola');
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
check(await p.locator('.wheel .wseg').count() === 114, 'indietro dalla famiglia alla ruota intera');
await p.click('.prow[data-w="fear"]'); await p.waitForTimeout(150);
check(await p.locator('#wp .prow').count() === 6, 'dal corpo alla famiglia: tutte le emozioni con la descrizione');
await p.click('.prow[data-w="fear/anxious"]'); await p.click('[data-mark="fear/anxious/worried"]'); await p.click('[data-mark="fear"]'); await p.click('[data-mark="fear"]');
await p.click('[data-done]'); await p.waitForTimeout(250);
check(await atHome() && /Ferito/.test(await p.innerText('#diary .row:nth-child(2) .emo.on >> nth=-2')), 'Fatto: si torna in Oggi con le parole segnate');
check(await p.evaluate(() => scrollY > 0), 'tornando in Oggi si ritrova il punto di prima');
check(await p.evaluate(() => { const m = getDay(today()).mood.p; return m.includes('anger/hurt') && m.includes('fear/anxious/worried') && weekData(0).find(d => d.k === today()).v.anger >= 1; }), 'parole salvate e contate nella loro famiglia');
check(await p.evaluate(() => WHEEL.length === 6 && Object.values(EMO_NAMES).every(n => n.split('|').length === 3 && n.split('|').every(Boolean)) && WHEEL.every(f => f[2].split('|').length === 3 && f[3].every(s => s[2].split('|').length === 3 && s[3].length === 2))), 'ruota completa nelle tre lingue');
check(await p.getAttribute('.fb a', 'href') === 'mailto:brodevapp@gmail.com?subject=PSYCO%20-%20Feedback', 'feedback in Oggi: email con oggetto');

// quali emozioni seguire nel diario e nel grafico
const tr = () => p.evaluate(() => S.track.map(e => e.k + e.s).join());
await p.evaluate(() => { const d = getDay(today(), true); d.mood.p = ['sad', 'anger/hurt/devastated', 'anger/mad']; save(); });
await p.click('[data-tab="diario"]'); await p.waitForTimeout(350); await p.screenshot({ path: `${shots}/25-diario.png` }); await p.click('.dnow [data-track]'); await p.waitForTimeout(300); await noHScroll('Emozioni del diario'); await p.screenshot({ path: `${shots}/21-traccia.png`, fullPage: true });
await p.click('[data-del="disgust"]'); check(await tr() === 'joy0,anger1,sad2,fear3,surprise5', 'grafico: emozione eliminata, le altre tengono il colore');
await p.click('[data-undo]'); check(await tr() === 'joy0,anger1,sad2,fear3,disgust4,surprise5', 'annulla: torna al suo posto');
await p.click('[data-chg="disgust"]'); await p.click('.prow[data-w="joy"]'); await p.click('.prow[data-w="joy/peaceful"]'); await p.waitForTimeout(300); await p.screenshot({ path: `${shots}/22-cambia.png` });
check(await p.isDisabled('.wopt[data-mark="joy"]'), 'una voce già seguita non si sceglie due volte');
await p.click('.wopt[data-mark="joy/peaceful"]'); await p.waitForTimeout(200); check(await tr() === 'joy0,anger1,sad2,fear3,joy/peaceful4,surprise5', 'cambia: nuova emozione al posto della vecchia');
for (const [f, w] of [['anger', 'anger/hurt'], ['disgust', 'disgust/disappointed']]) { await p.click('[data-add]'); await p.click(`.prow[data-w="${f}"]`); await p.click(`.prow[data-w="${w}"]`); await p.click(`.wopt[data-mark="${w}"]`); await p.waitForTimeout(200); }
check(await p.isDisabled('[data-add]') && await p.evaluate(() => new Set(S.track.map(e => e.s)).size === 8), 'al massimo 8, con colori e forme diversi');
await p.click('.wbar [data-back]'); await p.waitForTimeout(350);
check(await p.locator('.lg').count() === 8 && await p.evaluate(() => { const v = weekData(0).find(d => d.k === today()).v; return v['anger/hurt'] === 1 && v.anger >= 1; }), 'grafico con le 8 scelte: Devastato conta in Ferito, Arrabbiato in Rabbia');
await noHScroll('Diario con 8 emozioni'); await p.screenshot({ path: `${shots}/24-otto.png`, fullPage: true });
await p.reload(); await p.waitForLoadState('networkidle'); check(await p.locator('#diary .row').first().locator('[data-emo="anger/hurt"]').count() === 1 && await p.evaluate(() => S.track.length === 8), 'i pulsanti in Oggi sono quelli scelti, anche dopo ricarica');
await p.evaluate(() => { S.track = defTrack(); syncEmo(); save(); render(); });

// installazione e privacy
await p.click('[data-install]'); await p.waitForTimeout(300); check(/Condividi/.test(await p.innerText('#app')) && await p.locator('.inst').count() === 2, 'tasto in Oggi: istruzioni per installare');
await noHScroll('Installazione'); await p.screenshot({ path: `${shots}/23-installa.png`, fullPage: true }); await p.goBack();
check(/solo nel tuo browser/.test(await p.innerText('.priv')), 'Oggi: messaggio sulla privacy');
{ const c = await b.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', viewport: { width: 390, height: 844 } }); await c.route(/gc\.zgo\.at/, r => r.abort()); const q = await c.newPage(); await q.goto(URL0); await q.evaluate(() => { S.onb = true; render(); screen('installa'); }); check(await q.locator('.inst h3').first().textContent() === 'iPhone', 'su iPhone le istruzioni per iPhone sono le prime'); await c.close(); }

// diario dalla home persiste
const before = await p.$$eval('#diary .emo.on', x => x.length);
await p.click('#diary .row:nth-child(3) [data-emo="anger"]');
await p.reload(); await p.waitForLoadState('networkidle');
const after = await p.$$eval('#diary .emo.on', x => x.length);
check(after === before + 1 || after === before - 1, 'emozione salvata dopo ricarica');
await p.evaluate(() => { const b = document.querySelector('#diary .row:nth-child(1) [data-emo="fear"]'); if (b.classList.contains('on')) b.click(); });
await p.click('#diary .row:nth-child(1) [data-emo="fear"]');
check(await p.isVisible('#diary [data-enote="fear"]'), 'nota sull\'emozione compare quando la scegli');
await p.fill('#diary [data-enote="fear"]', 'Il colloquio di domani');
await p.reload(); await p.waitForLoadState('networkidle');
check(await p.evaluate(() => document.querySelector('#diary [data-enote="fear"]')?.value === 'Il colloquio di domani'), 'nota sull\'emozione salvata dopo ricarica');
await p.evaluate(() => document.querySelector('#diary').scrollIntoView());
await p.screenshot({ path: `${shots}/16-nota-emozione.png` });

// respiro end-to-end con orologio finto
await p.clock.install();
await p.reload(); await p.waitForLoadState('networkidle');
const doneBefore = await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('psyco.v1')); const d = new Date(); const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; return S.days[k]?.done.length || 0; });
await p.click('[data-play="b478"]');
await noHScroll('Respiro');
await p.click('[data-a="-"]'); await p.click('[data-a="-"]');  // 2 cicli
await p.click('[data-a="start"]');
await p.clock.runFor(6000);
await p.screenshot({ path: `${shots}/06-respiro.png` });
await p.clock.runFor(40000);
check(await p.evaluate(() => /Fatto/.test(document.querySelector('#center').textContent)), 'respiro 4·7·8 completato');
await p.screenshot({ path: `${shots}/07-respiro-fine.png`, fullPage: true });
await p.click('[data-back]'); await p.waitForTimeout(150);
check(await atHome(), 'Fine riporta alla home');
const doneAfter = await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('psyco.v1')); const d = new Date(); const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; return S.days[k]?.done.length || 0; });
check(doneAfter === doneBefore + 1, 'pratica registrata nel giorno');

// meditazione end-to-end
await p.click('[data-tab="pratica"]');
check(await p.evaluate(() => !document.querySelector('[data-sec="m"]').open && !document.querySelector('[data-sec="b"]').open), 'pratiche chiuse di default');
await p.click('[data-sec="m"] summary');
await p.click('[data-play="m-rain"]');
await noHScroll('Meditazione');
await p.click('[data-a="-"]'); await p.click('[data-a="-"]'); await p.click('[data-a="-"]'); // 5 min
await p.click('[data-a="start"]');
await p.clock.runFor(90000);
await p.screenshot({ path: `${shots}/08-meditazione.png` });
check(await p.evaluate(() => document.querySelector('#guide').textContent.length > 10), 'meditazione mostra la guida');
await p.clock.runFor(220000);
check(await p.evaluate(() => /Fatto/.test(document.querySelector('#center').textContent)), 'meditazione RAIN completata');
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
check(await atHome(), 'meditazione → pratica → home');

// crea una pratica e sceglila per la home
await p.click('[data-tab="pratica"]');
await p.click('[data-new]');
await noHScroll('Crea pratica');
await p.fill('#cname', 'Respiro della sera');
await p.click('[data-t="2"][data-d="1"]'); await p.click('[data-t="2"][data-d="1"]');
await p.screenshot({ path: `${shots}/15-crea.png`, fullPage: true });
await p.click('#csave'); await p.waitForTimeout(150);
check(await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('psyco.v1')); return S.custom.length === 1 && S.custom[0].t[2] === 8 && S.plan.length === 1; }), 'pratica creata (espira 8s) e aggiunta alla home');
await p.click('[data-pick="m-suso"]'); await p.waitForTimeout(100);
await p.click('[data-sec="b"] summary'); await p.click('[data-pick="b478"]'); await p.waitForTimeout(100);
await noHScroll('Pratica aperta');
await p.screenshot({ path: `${shots}/02b-pratica-aperta.png`, fullPage: true });
await p.click('[data-sec="m"] summary'); await p.click('[data-sec="b"] summary');
await p.click('[data-tab="oggi"]'); await p.waitForTimeout(200);
check(await p.evaluate(() => [...document.querySelectorAll('.plist .prow[data-play]')].map(x => x.dataset.play).join() === [...JSON.parse(localStorage.getItem('psyco.v1')).plan].join()), 'Oggi mostra solo le pratiche scelte');
check(await p.evaluate(() => !document.querySelector('.card.q')), 'nessun quesito in home');
await p.screenshot({ path: `${shots}/01b-oggi-piano.png`, fullPage: true });
await p.click('[data-play^="c-"]'); await p.click('[data-a="start"]'); await p.clock.runFor(4000);
check(await p.evaluate(() => /Inspira|Trattieni|Espira/.test(document.querySelector('#center').textContent)), 'pratica personale parte');
await p.evaluate(() => history.back()); await p.waitForTimeout(150);

// quesito: risposta salvata
await p.click('[data-tab="quesiti"]');
check(await p.evaluate(() => JSON.parse(localStorage.getItem('psyco.v1')).questions.length === 1), 'solo il quesito sui valori');
await p.click('.item[data-q]');
await noHScroll('Quesito');
await p.fill('#ans', 'Avrei più tempo per le persone che amo.');
await p.clock.runFor(500);
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('psyco.v1')).questions.some(q => q.answers.some(a => /persone/.test(a.text))));
check(saved, 'risposta al quesito salvata');
await p.fill('#newq', 'Che cosa mi fa sentire vivo?'); await p.click('#addq');
check(await p.evaluate(() => JSON.parse(localStorage.getItem('psyco.v1')).questions.length === 2), 'nuovo quesito aggiunto');
await p.click('.item[data-q]');
await p.screenshot({ path: `${shots}/09-quesito.png`, fullPage: true });
await p.evaluate(() => history.back()); await p.waitForTimeout(150); await p.evaluate(() => history.back()); await p.waitForTimeout(200);

// note
await p.click('[data-tab="note"]'); await p.waitForTimeout(150);
await noHScroll('Note');
await p.click('[data-new]');
await p.fill('#ntext', 'Quando arriva un pensiero difficile, chiediti: mi è utile, adesso?');
await p.fill('#nsrc', 'Il libro della terapia'); await p.fill('#npage', '42');
await p.click('#npin'); await p.click('#nsave'); await p.waitForTimeout(150);
await p.click('[data-new]'); await p.fill('#ntext', 'Fare una cosa alla volta.'); await p.click('#nsave'); await p.waitForTimeout(150);
check(await p.evaluate(() => JSON.parse(localStorage.getItem('psyco.v1')).notes.length === 2), 'due note salvate');
check(await p.evaluate(() => document.querySelectorAll('.ncard').length === 2), 'note in elenco');
await p.screenshot({ path: `${shots}/13-note.png`, fullPage: true });
await p.click('.ncard'); await p.waitForTimeout(100);
await noHScroll('Nota');
await p.screenshot({ path: `${shots}/14-nota.png`, fullPage: true });
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
await p.evaluate(() => history.back()); await p.waitForTimeout(150);
check(await atHome(), 'nota → note → home');
check(await p.evaluate(() => /mi è utile/.test(document.body.textContent)), 'nota in evidenza nella home');

// prima di dormire
await p.click('[data-tab="sonno"]'); await p.waitForTimeout(200);
check(await p.isVisible('#tabs'), 'Sonno è nella barra in basso');
await noHScroll('Prima di dormire');
check(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase() === '#E4ECF7'), 'Prima di dormire: tema Alba');
await p.fill('#wnew', 'La riunione di domani con il capo'); await p.click('#wbtn');
await p.fill('[data-wstep="0"]', 'Preparare due punti da dire');
const a1 = await p.textContent('.afftext'); await p.click('[data-self="n"]'); check(await p.locator('#selfa').count() === 0, 'auto-affermazione: con un no si passa oltre'); await p.click('[data-aff="1"]');
check(await p.textContent('.afftext') !== a1, 'domanda successiva');
await p.click('[data-self="y"]'); await p.fill('#selfa', 'Ho aiutato Anna a traslocare'); check(/\(1\)/.test(await p.innerText('#selfl')) && await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('psyco.v1')).nights).some(n => Object.values(n.self || {}).some(x => x.a === 'y' && /Anna/.test(x.t)))), 'con un sì si racconta: salvato e rileggibile');
await p.fill('[data-good="0"]', 'Una telefonata con mia sorella');
await p.fill('#gnew', 'Il mare d\'inverno'); await p.click('#gadd'); await p.waitForTimeout(100);
await p.click('#gpick'); await p.waitForTimeout(100);
check(await p.evaluate(() => /mare/.test(document.querySelector('#gshow').textContent)), 'pensa a una cosa della lista');
await p.screenshot({ path: `${shots}/17-sonno.png`, fullPage: true });
await p.reload(); await p.waitForLoadState('networkidle'); await p.waitForTimeout(200);
check(await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('psyco.v1')); const n = Object.values(S.nights)[0]; return n.worries[0].t.includes('riunione') && n.worries[0].step.includes('due punti') && n.good[0].includes('sorella') && S.goodList.length === 1; }), 'prima di dormire: tutto salvato');
await p.evaluate(() => history.back()); await p.waitForTimeout(200);
check(await atHome(), 'Sonno → indietro → home');
await p.click('[data-tab="pratica"]'); await p.click('.sleepcard[data-go="sonno"]'); await p.waitForTimeout(150);
check(await p.evaluate(() => document.querySelector('#tabs .on')?.dataset.tab === 'sonno'), 'da Pratica si apre il tab Sonno');
await p.evaluate(() => history.back()); await p.waitForTimeout(200);
check(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase() === '#F4EFE6'), 'uscendo torna la palette normale');
check(await p.evaluate(() => !!document.querySelector('.sleepcard[data-go="sonno"]')), 'Oggi mostra Prima di dormire');

// impostazioni e palette
await p.click('.gear[data-go]');
await noHScroll('Impostazioni');
await p.screenshot({ path: `${shots}/10-impostazioni.png`, fullPage: true });
const lum = h => { const c = [1,3,5].map(i => parseInt(h.slice(i, i+2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const PAL = await p.evaluate(() => PALETTES);
for (const [k, v] of Object.entries(PAL)) {
  check(cr(v['--ink'], v['--bg']) >= 7, `${k}: testo/sfondo ${cr(v['--ink'], v['--bg']).toFixed(1)}:1`);
  check(cr(v['--muted'], v['--bg']) >= 4.5, `${k}: secondario/sfondo ${cr(v['--muted'], v['--bg']).toFixed(1)}:1`);
  check(cr(v['--on-deep'], v['--deep']) >= 4.5, `${k}: testo su pulsante ${cr(v['--on-deep'], v['--deep']).toFixed(1)}:1`);
  check(cr(v['--accent'], v['--bg']) >= 4.5, `${k}: accento/sfondo ${cr(v['--accent'], v['--bg']).toFixed(1)}:1`);
}
for (const k of Object.keys(PAL)) {
  await p.click(`[data-pal="${k}"]`); await p.waitForTimeout(100);
  await p.evaluate(() => history.back()); await p.waitForTimeout(150);
  await p.screenshot({ path: `${shots}/11-oggi-${k}.png`, fullPage: true });
  await p.click('[data-tab="diario"]'); await p.waitForTimeout(150);
  await p.screenshot({ path: `${shots}/12-diario-${k}.png` });
  await p.evaluate(() => history.back()); await p.waitForTimeout(150);
  await p.click('.gear[data-go]');
}
await p.click('[data-pal="washi"]');

check(errs.length === 0, `nessun errore JS ${errs.length ? JSON.stringify(errs) : ''}`);
console.log(`\n${ok} ok, ${ko} da correggere`);
await b.close(); srv.close();
process.exit(ko ? 1 : 0);
