/*
 * Test ripetibile della trasparenza AI Act sul chatbot AI Engine (Step2Connect v1).
 *
 * Verifica, con UNA domanda fittizia e senza dati personali:
 *  T1  avviso visibile alla prima interazione (startSentence + textCompliance)       Art. 50(1)/(5)
 *  T2  header HTTP X-AI-Generated sulla risposta di chats/submit                       Art. 50(2)
 *  T3  blocco aiDisclosure nell'evento SSE "end" (streaming)                            Art. 50(2)
 *  T4  attributo data-ai-generated sulla risposta mostrata nel DOM (visualizzazione)    Art. 50(2)
 *  T5  aiDisclosure sui messaggi del bot in discussions/get (esportazione)              Art. 50(2)
 *  T6  aiDisclosure nella risposta non in streaming (stream:false)                      Art. 50(2)
 *
 * Uso:
 *   BASE_URL=http://127.0.0.1:8099 PAGE_PATH=/avvia-s2c/ WP_USER=... WP_PASS=... node test-ai-act-marking.cjs
 * Le credenziali si passano SOLO come variabili d'ambiente, mai nel codice o in chat.
 * Esce con codice 1 se un test fallisce. Salva evidenze in ./evidence-<timestamp>/.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8099';
const PAGE = process.env.PAGE_PATH || '/avvia-s2c/';
const QUESTION = 'Domanda di prova AI Act: come si rinnova un permesso di soggiorno?'; // fittizia
const OUT = path.join(process.cwd(), 'evidence-' + new Date().toISOString().replace(/[:.]/g, '-'));

const results = [];
const check = (id, label, ok, detail) => { results.push({ id, label, ok: ok === null ? null : !!ok, detail }); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();

  if (process.env.WP_USER) {
    await page.goto(BASE + '/wp-login.php');
    await page.fill('#user_login', process.env.WP_USER);
    await page.fill('#user_pass', process.env.WP_PASS || '');
    await Promise.all([page.waitForNavigation(), page.click('#wp-submit')]);
  }

  const nav = await page.goto(BASE + PAGE, { waitUntil: 'networkidle' });
  const container = page.locator('.mwai-chatbot-container').first();
  await container.waitFor();
  // AI Engine rimuove gli attributi data-* dopo il rendering: si leggono dall'HTML servito.
  const html = await nav.text();
  const attr = name => {
    const m = html.match(new RegExp(name + "='([^']*)'"));
    if (!m) throw new Error('Attributo ' + name + ' non trovato nella pagina');
    return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  };
  const params = attr('data-params');
  const system = attr('data-system');

  // T1 – avviso visibile
  const uiText = await container.innerText();
  const aiInStart = /intelligenza artificiale/i.test(params.startSentence || '');
  const compliance = (params.textCompliance || '').replace(/<[^>]+>/g, '');
  check('T1', 'Avviso AI visibile alla prima interazione',
    aiInStart && compliance.length > 0 && uiText.includes(compliance.slice(0, 40)),
    { startSentence: params.startSentence, textCompliance: compliance });

  // Invio della domanda fittizia dalla UI, intercettando la risposta di rete
  const respPromise = page.waitForResponse(r => r.url().includes('/mwai-ui/v1/chats/submit'), { timeout: 60000 });
  const input = container.locator('textarea').first();
  await input.fill(QUESTION);
  await input.press('Enter');
  const resp = await respPromise;
  const headers = { ...resp.headers() };
  for (const k of ['x-wp-nonce', 'set-cookie']) if (k in headers) headers[k] = '[oscurato]';
  const body = await resp.text();
  fs.writeFileSync(path.join(OUT, 'chats-submit.sse.txt'), body);
  fs.writeFileSync(path.join(OUT, 'chats-submit.headers.json'), JSON.stringify(headers, null, 2));

  // T2 – header
  check('T2', 'Header X-AI-Generated su chats/submit', headers['x-ai-generated'] === 'true', headers['x-ai-generated']);

  // T3 – evento end
  const events = body.split('\n').filter(l => l.startsWith('data: ')).map(l => { try { return JSON.parse(l.slice(6)); } catch { return null; } }).filter(Boolean);
  const end = events.find(e => e.type === 'end');
  const final = end ? JSON.parse(end.data) : null;
  // Il chatId lo genera il client: si legge dalla richiesta inviata.
  let chatId = null;
  try { chatId = resp.request().postDataJSON().chatId; } catch { /* richiesta non JSON */ }
  check('T3', 'aiDisclosure nell\'evento SSE end',
    final && final.aiDisclosure && final.aiDisclosure.ai_generated === true && end.aiDisclosure,
    final && final.aiDisclosure);

  // T4 – DOM
  await page.waitForFunction(() => {
    const n = document.querySelectorAll('.mwai-reply.mwai-ai');
    return n.length >= 2 && !document.querySelector('.mwai-reply.mwai-ai:not([data-ai-generated])');
  }, null, { timeout: 30000 }).catch(() => {});
  const dom = await page.$$eval('.mwai-reply.mwai-ai', els => els.map(e => ({
    generated: e.getAttribute('data-ai-generated'), schema: e.getAttribute('data-ai-disclosure'), text: e.innerText.slice(0, 80) })));
  check('T4', 'data-ai-generated su ogni risposta del bot nel DOM',
    dom.length >= 2 && dom.every(d => d.generated === 'true'), dom);
  await page.screenshot({ path: path.join(OUT, 'chat.png') });

  // T5 – esportazione (richiede utente collegato: AI Engine restituisce le discussioni solo al proprietario)
  if (chatId && process.env.WP_USER) {
    const exp = await page.evaluate(async ({ restUrl, nonce, botId, chatId }) => {
      const r = await fetch(restUrl + '/mwai-ui/v1/discussions/get', { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce }, body: JSON.stringify({ botId, chatId }) });
      return r.json();
    }, { restUrl: system.restUrl, nonce: system.restNonce, botId: system.botId, chatId });
    fs.writeFileSync(path.join(OUT, 'discussions-get.json'), JSON.stringify(exp, null, 2));
    const msgs = exp && exp.chat ? (typeof exp.chat.messages === 'string' ? JSON.parse(exp.chat.messages) : exp.chat.messages) : [];
    const ai = (msgs || []).filter(m => m.role === 'assistant');
    check('T5', 'aiDisclosure sui messaggi del bot in discussions/get',
      ai.length > 0 && ai.every(m => m.aiDisclosure && m.aiDisclosure.ai_generated === true), ai.map(m => m.aiDisclosure));
  } else {
    check('T5', 'aiDisclosure in discussions/get', null, chatId ? 'SALTATO: serve WP_USER (discussioni visibili solo al proprietario)' : 'SALTATO: chatId non trovato nella richiesta');
  }

  // T6 – risposta non in streaming
  const ns = await page.evaluate(async ({ restUrl, nonce, botId, q }) => {
    const r = await fetch(restUrl + '/mwai-ui/v1/chats/submit', { method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce },
      body: JSON.stringify({ botId, newMessage: q, messages: [], chatId: 'aiact-test-' + Date.now(), stream: false }) });
    return { header: r.headers.get('x-ai-generated'), json: await r.json() };
  }, { restUrl: system.restUrl, nonce: system.restNonce, botId: system.botId, q: QUESTION });
  fs.writeFileSync(path.join(OUT, 'chats-submit.nostream.json'), JSON.stringify(ns, null, 2));
  check('T6', 'aiDisclosure + header nella risposta non in streaming',
    ns.header === 'true' && ns.json.aiDisclosure && ns.json.aiDisclosure.ai_generated === true, ns.json.aiDisclosure);

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  for (const r of results) {
    const s = r.ok === null ? 'SKIP' : r.ok ? 'PASS' : 'FAIL';
    console.log(`${s}  ${r.id}  ${r.label}`);
    if (!r.ok) console.log('      ', String(JSON.stringify(r.detail ?? null)).slice(0, 300));
  }
  console.log('Evidenze:', OUT);
  process.exit(results.some(r => r.ok === false) ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
