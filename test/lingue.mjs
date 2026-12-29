// Lingue, primo avvio, emozioni e pratiche selezionabili: node test/lingue.mjs [cartella-app]
import { chromium } from 'playwright';
import path from 'node:path'; import fs from 'node:fs'; import http from 'node:http';
const dir = path.resolve(process.argv[2] || '.'), html = fs.readFileSync(path.join(dir, 'index.html')), shots = path.join(dir, 'shots');
fs.mkdirSync(shots, { recursive: true });
const srv = http.createServer((q, r) => { r.writeHead(q.url === '/' ? 200 : 404, { 'content-type': 'text/html' }); r.end(q.url === '/' ? html : ''); }).listen(0);
const URL0 = `http://localhost:${srv.address().port}/`;
let ok = 0, ko = 0; const check = (c, m) => { c ? ok++ : ko++; console.log(`${c ? '✔' : '✘'} ${m}`); };
const b = await chromium.launch(), errs = [];
const open = async (locale, saved) => {
  const c = await b.newContext({ locale, viewport: { width: 360, height: 780 } }); const p = await c.newPage(); p.setDefaultTimeout(5000);
  p.on('pageerror', e => errs.push(locale + ': ' + e.message));
  await p.route(/fonts\./, r => r.abort()); await p.route(/gc\.zgo\.at/, r => r.abort());
  if (saved) await p.addInitScript(s => { if (!localStorage.getItem('psyco.v1')) localStorage.setItem('psyco.v1', s); }, JSON.stringify(saved));
  await p.goto(URL0); return p;
};
const S = p => p.evaluate(() => JSON.parse(localStorage.getItem('psyco.v1')));
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
// parole italiane che non devono comparire nelle altre lingue
const IT = /\b(della|delle|degli|che cosa|perché|oggi|giorno|giorni|emozioni|respiro|respira|pratica|pratiche|scegli|tutti|salva|aggiungi|modifica|quesiti|sera|mattina|pomeriggio|senza|anche|questa|questo|una|sono|nessuna|cerca|elimina|inizia)\b/i;
const scan = async (p, name) => {
  const t = await p.evaluate(() => { const o = [document.body.innerText]; document.querySelectorAll('[placeholder],[aria-label]').forEach(e => o.push(e.placeholder || '', e.getAttribute('aria-label') || '')); document.querySelectorAll('details').forEach(d => o.push(d.textContent)); return o.join('\n').replace(/Italiano/g, ''); });
  const m = t.split('\n').filter(l => IT.test(l)); const w = await wide(p);
  check(!m.length && w <= 0, `${name}${m.length ? ' → ' + m.slice(0, 4).join(' | ') : ''}${w > 0 ? ' scroll +' + w : ''}`);
};

const giro = async (locale, code, saluto) => {
  const p = await open(locale), L = `[${code}]`;
  check((await p.textContent('.onbh')).includes('Welcome') && await p.evaluate(() => S.lang === 'en'), `${L} primo avvio in inglese (telefono ${locale})`);
  await p.click(`[data-lang="${code}"]`); check((await p.textContent('.onbh')).includes(saluto), `${L} lingua scelta al primo avvio`);
  await scan(p, `${L} benvenuto`); await p.waitForTimeout(300); await p.screenshot({ path: `${shots}/l-${code}-0.png` });
  await p.click('[data-step="1"]'); await scan(p, `${L} emozioni`);
  await p.click('[data-pickemo="disgust"]'); await p.click('[data-pickemo="anxiety"]'); await p.click('[data-pickemo="gratitude"]');
  await p.fill('#emonew', 'Zorro'); await p.click('[data-addemo]');
  await p.screenshot({ path: `${shots}/l-${code}-1.png`, fullPage: true });
  await p.click('[data-step="1"]'); await scan(p, `${L} pratiche`);
  await p.click('[data-plan="w-after"]'); await p.click('[data-plan="h-air"]'); await p.click('[data-plan="b46"]');
  await p.screenshot({ path: `${shots}/l-${code}-2.png`, fullPage: true });
  await p.click('[data-step="1"]');
  let s = await S(p); check(s.onb && s.lang === code && s.emo.length === 7 && s.plan.join() === 'w-after,h-air,b46', `${L} scelte salvate`);
  await p.click('.why summary'); await scan(p, `${L} oggi`);
  check(await p.locator('#diary .row').first().locator('.emo').count() === 7, `${L} diario con le 7 emozioni scelte`);
  await p.click('[data-habit="h-air"]'); check((await p.textContent('[data-habit="h-air"] .pst')).includes('✓'), `${L} abitudine spuntata`);
  await p.click('[data-habit="h-air"]'); check(!(await p.textContent('[data-habit="h-air"] .pst')).includes('✓'), `${L} abitudine tolta con un altro tocco`);
  await p.click('[data-habit="h-air"]');
  for (const [r, e] of [[0, 'anxiety'], [1, 'gratitude'], [2, 'anxiety']]) await p.locator('#diary .row').nth(r).locator(`[data-emo="${e}"]`).click();
  await p.screenshot({ path: `${shots}/l-${code}-3.png`, fullPage: true });
  for (const t of ['pratica', 'sonno', 'diario', 'quesiti', 'note']) {
    await p.click(`[data-tab="${t}"]`); if (t === 'pratica') for (const d of await p.locator('details.sec summary').all()) await d.click();
    await scan(p, `${L} ${t}`); if (t === 'diario' || t === 'pratica') await p.screenshot({ path: `${shots}/l-${code}-${t}.png`, fullPage: true });
  }
  await p.click('[data-tab="quesiti"]'); await p.click('[data-q]'); await scan(p, `${L} quesito`); await p.goBack();
  await p.click('[data-tab="note"]'); await p.click('[data-new]'); await scan(p, `${L} nuova nota`); await p.goBack();
  await p.click('[data-tab="diario"]'); await p.click('.day.today'); await scan(p, `${L} giorno`); await p.goBack();
  await p.click('[data-tab="pratica"]'); await p.click('[data-new]');
  for (const k of ['m', 'h', 'b']) { await p.click(`[data-k="${k}"]`); await scan(p, `${L} crea (${k})`); }
  await p.goBack(); await p.click('[data-tab="oggi"]'); await p.click('[data-go="impostazioni"]'); await scan(p, `${L} impostazioni`); await p.screenshot({ path: `${shots}/l-${code}-imp.png`, fullPage: true });
  await p.click('[data-open="emozioni"]'); await scan(p, `${L} impostazioni → emozioni`); await p.goBack(); await p.click('[data-open="scegli"]'); await scan(p, `${L} impostazioni → pratiche`);
  await p.waitForTimeout(300); await p.screenshot({ path: `${shots}/l-${code}-scegli.png` });
  // tutte le pratiche: schermata, tempi e guide
  const bad = await p.evaluate(re => { const R = new RegExp(re, 'i'), o = []; for (const [, , l] of LIBRARY) for (const x of l) for (const t of [x.name, x.desc, x.tech, ...(x.steps || []).map(s => s[1]), ...(x.phases || []).flatMap(q => [q[0], q[3]])]) if (t && (!I18N[t] || R.test(T(t)))) o.push(t); return o; }, IT.source);
  check(!bad.length, `${L} tutte le pratiche tradotte ${bad.slice(0, 3)}`);
  const q = await p.evaluate(re => { const R = new RegExp(re, 'i'), o = []; QUOTES[S.lang].forEach((r, i) => { if (r.length !== 4 || r.some(x => !x) || R.test(r.join(' '))) o.push(i); }); return [QUOTES[S.lang].length, QREF.length, o, QREF.flat().every(n => QLINKS[S.lang][n]?.length === 2)]; }, IT.source);
  check(q[0] === 366 && q[1] === 366 && !q[2].length && q[3], `${L} 366 pillole complete con link ${q[2].slice(0, 5)}`);
  await p.context().close();
};

const vecchi = async () => {       // dati salvati prima di questa versione
  const k = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());
  const p = await open('en-GB', { v: 1, palette: 'wabi', plan: ['box'], notes: [{ id: 'n', text: 'ciao', src: '', page: '', pin: false, at: 1 }], days: { [k]: { mood: { m: ['disgust'], p: ['joy'], s: [] }, notes: { m: '', p: '', s: '' }, enotes: { m: { disgust: 'il traffico' }, p: {}, s: {} }, done: [] } }, questions: [{ id: 'q', text: 'Mia domanda', answers: [{ date: '2026-01-02', text: 'sì' }] }] });
  check(await p.evaluate(() => S.lang === 'it' && S.onb && S.emo.map(e => e.k + e.s).join() === 'joy0,anger1,sad2,fear3,disgust4' && S.palette === 'wabi' && S.plan[0] === 'box' && S.notes.length === 1 && S.questions[0].answers.length === 1), 'dati di prima: restano, in italiano, senza configurazione iniziale');
  await p.click('[data-go="impostazioni"]'); await p.click('[data-open="emozioni"]'); await p.click('[data-pickemo="disgust"]'); await p.goBack(); await p.goBack();
  check(await p.locator('#diary [data-emo="disgust"].on').count() === 1 && await p.inputValue('[data-enote="disgust"]') === 'il traffico', 'emozione tolta dalla lista: il giorno già segnato resta con la sua nota');
  await p.click('[data-tab="diario"]'); check(/Non più in lista: Disgusto 1/.test(await p.innerText('#app')), 'grafici: emozione tolta riportata a parte');
  await p.click('[data-tab="oggi"]'); await p.click('[data-go="impostazioni"]'); await p.click('[data-lang="nl"]'); check(/Instellingen/.test(await p.innerText('h1')) && (await S(p)).lang === 'nl', 'cambio lingua dalle impostazioni');
  await p.reload(); check(await p.evaluate(() => document.documentElement.lang === 'nl-BE' && !!document.querySelector('.gear')), 'lingua ricordata dopo ricarica');
  p.on('dialog', d => d.accept());
  await p.click('[data-go="impostazioni"]');
  await p.setInputFiles('#imp', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ days: {}, plan: ['m-rain'], questions: [] })) }); await p.waitForTimeout(200);
  check(await p.evaluate(() => S.lang === 'nl' && S.plan[0] === 'm-rain' && S.emo.length === 5), 'backup vecchio importato senza cambiare lingua');
  await p.click('#wipe'); check(await p.locator('.onbh').count() === 1, 'cancella tutto: torna al primo avvio');
  for (let i = 0; i < 3; i++) await p.click('[data-step="1"]'); await p.waitForTimeout(150);
  check(await p.locator('#diary').count() === 1, 'dopo la configurazione si arriva in Oggi');
  await p.context().close();
};
const limiti = async () => {
  const p = await open('it-IT'); check(await p.evaluate(() => S.lang === 'en'), 'telefono in italiano: primo avvio in inglese'); let msg = 0; p.on('dialog', d => { msg++; d.accept(); });
  await p.click('[data-step="1"]');
  for (const k of ['surprise', 'calmness', 'love', 'hope']) await p.click(`[data-pickemo="${k}"]`);
  check((await p.evaluate(() => S.emo.length)) === 8 && msg === 1, 'al massimo 8 emozioni');
  check(await p.evaluate(() => new Set(S.emo.map(e => e.s)).size === 8), 'otto colori e forme diversi');
  for (const k of ['joy', 'anger', 'sad', 'fear', 'disgust', 'surprise', 'calmness', 'love']) await p.click(`[data-pickemo="${k}"]`);
  check((await p.evaluate(() => S.emo.length)) === 1 && msg === 2, 'almeno una emozione');
  for (const k of ['joy', 'frustration', 'nostalgia', 'guilt', 'excitement', 'letdown', 'curiosity']) await p.click(`[data-pickemo="${k}"]`);
  await p.click('[data-step="1"]'); await p.click('[data-step="1"]');
  await p.evaluate(() => { const n = new Date(); const ks = S.emo.map(e => e.k); for (let i = 0; i < 7; i++) { const d = new Date(n); d.setDate(n.getDate() - i); getDay(dkey(d), true).mood = { m: [ks[i % 8], ks[(i + 3) % 8]], p: [ks[(i * 2) % 8]], s: [ks[(i + 5) % 8], ks[(i + 1) % 8]] }; } save(); });
  await p.click('[data-tab="diario"]'); check(await wide(p) <= 0, 'diario con 8 emozioni dai nomi lunghi: niente scroll a 360 px'); await p.waitForTimeout(350); await p.screenshot({ path: `${shots}/l-otto.png`, fullPage: true });
  await p.context().close();
};
await Promise.all([giro('en-GB', 'en', 'Welcome'), giro('nl-BE', 'nl', 'Welkom'), vecchi(), limiti()].map(x => x.catch(e => check(false, e.message.split('\n').slice(0, 3).join(' ')))));
check(!errs.length, `nessun errore JS ${errs.slice(0, 3).join(' | ')}`);
console.log(`\n${ok} ok, ${ko} da correggere`); await b.close(); srv.close(); process.exit(ko ? 1 : 0);
