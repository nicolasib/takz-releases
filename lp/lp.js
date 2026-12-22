// A página: liga cada seção ao palco dos robôs e cuida das demonstrações. Sem JS, o texto e os recursos continuam lá.
import PIXEL from './pixel.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k
const perto = (a, b, taxa, dt) => lerp(b, a, Math.exp(-taxa * dt)), espera = ms => new Promise(r => setTimeout(r, ms))
const acaso = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, estreito = matchMedia('(max-width: 820px)')
const icone = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`

// quando o elemento entra na tela, uma vez
const aoVer = (el, fn, quanto = .35) => new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); fn(el) } }, { threshold: quanto }).observe(el)
const naTela = new Set(), vigia = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target)))

/* ── texto que sai do pixel ── */
if (!calmo) for (const h of $$('[data-pal]')) {
  h.innerHTML = h.textContent.split(' ').map(p => `<span class="pal pix" data-p="${p}">${p}</span>`).join(' ')
  aoVer(h, () => $$('.pal', h).forEach((p, i) => setTimeout(() => p.classList.remove('pix'), (h.tagName === 'H1' ? 620 : 260) + i * 85)), .6)
}

/* ── o fundo de uma seção sobe em blocos sobre a anterior ── */
const bordas = $$('.borda').map(c => ({ c, x: c.getContext('2d'), k: -1, cor: '' }))
const FILAS = 5
function medeBordas() { const lado = estreito.matches ? 26 : 40; for (const b of bordas) { b.c.width = Math.ceil(innerWidth / lado); b.c.height = FILAS; b.c.style.height = FILAS * innerWidth / b.c.width + 'px'; b.k = -1 } }
function pintaBorda(b, h) {
  const topo = b.c.parentElement.getBoundingClientRect().top; if (topo < -60 || topo > h + 260) return
  const k = calmo ? .4 : Math.round(clamp((h * .97 - topo) / (h * .68)) * 40) / 40, cor = getComputedStyle(b.c.parentElement).getPropertyValue('--cor'); if (k === b.k && cor === b.cor) return
  b.k = k; b.cor = cor; const { width: C } = b.c, x = b.x, de = b.c.dataset.origem; x.clearRect(0, 0, C, FILAS); x.fillStyle = cor
  for (let i = 0; i < C; i++) { const u = (i + .5) / C, l = de === 'centro' ? Math.abs(u - .5) * 2 : de === 'direita' ? 1 - u : u
    for (let j = 0; j < FILAS; j++) if (acaso(i * 7.3 + j * 31.7) < (k * 1.9 - l * .8) * ((j + 1) / FILAS) ** 1.25) x.fillRect(i, j, 1, 1) }
}

/* ── troca em blocos: cobre a partir de um ponto, muda o que está embaixo, descobre ── */
function blocos(c, cores, [ox, oy], meio) {
  if (calmo) return meio()
  clearInterval(c.pulso); const R = c.getBoundingClientRect(), lado = R.width > 900 ? 40 : 28, C = Math.ceil(R.width / lado), L = Math.ceil(R.height / lado), x = c.getContext('2d'); c.width = C; c.height = L
  const cel = []; let max = 0; for (let j = 0; j < L; j++) for (let i = 0; i < C; i++) { const d = Math.hypot(i + .5 - ox * C, j + .5 - oy * L) + acaso(i * 3.1 + j * 17.9) * 5; max = Math.max(max, d); cel.push([i, j, d, cores[acaso(i * 9.7 + j * 5.3) < .82 ? 0 : 1] ?? cores[0]]) }
  const t0 = performance.now(), D = 360; let trocou = false
  const passo = () => { const t = performance.now() - t0, a = clamp(t / D) * max, b = clamp((t - D - 60) / D) * max; if (!trocou && t > D) { trocou = true; meio() }
    x.clearRect(0, 0, C, L); if (t > D * 2 + 60) return
    for (const [i, j, d, cor] of cel) if (d <= a && (t < D + 60 || d > b)) { x.fillStyle = cor; x.fillRect(i, j, 1, 1) } requestAnimationFrame(passo) }
  c.vez = (c.vez ?? 0) + 1; passo()
}
// o elemento desliza do lugar antigo pro novo
function desliza(el, muda, ms = 520) { const a = el.getBoundingClientRect(); muda(); const b = el.getBoundingClientRect(); if (!calmo) el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.22, 1, .36, 1)' }) }

/* ── pixel 5 × 5 do agente ── */
const claro = '#ffffff', FORTES = new Set(['#7060e0', '#30a090', '#c89850', '#c078a8'])
function pintaPixels(T) { for (const c of $$('[data-pix5]')) { if (!naTela.has(c)) { if (!c.visto) { c.visto = 1; vigia.observe(c) } continue }
  const qs = PIXEL[c.dataset.pix5], total = qs.reduce((s, q) => s + q[1], 0); let t = calmo ? 0 : T * 1000 % total, i = 0; while (t > qs[i][1]) t -= qs[i++][1]
  const chave = c.dataset.pix5 + i; if (c.chave === chave) continue; c.chave = chave; const x = c.getContext('2d'), base = c.dataset.cor; x.clearRect(0, 0, 5, 5)
  qs[i][0].forEach((cor, n) => { if (!cor) return; x.globalAlpha = cor.length > 7 ? .35 : 1; x.fillStyle = base ? FORTES.has(cor.slice(0, 7)) ? base : claro : cor.slice(0, 7); x.fillRect(n % 5, n / 5 | 0, 1, 1) }) } }

/* ── a história ── */
const historia = $('#contexto'), NIVEIS = [.13, .29, .45, .61], PODER = .79, estado = { p: 0, nivel: 0, poder: false, aceso: 0, onda: 0 }
function contaHistoria(h) {
  const r = historia.getBoundingClientRect(), p = clamp(-r.top / (r.height - h)); estado.p = p
  const nivel = NIVEIS.filter(n => p >= n).length, poder = p > PODER
  if (nivel !== estado.nivel) { estado.nivel = nivel
    $$('[data-nota]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.nota <= nivel)); $$('[data-linha]').forEach(l => l.classList.toggle('ligada', +l.dataset.linha <= nivel)); $$('.mapa__fios path').forEach((f, i) => f.classList.toggle('aceso', i < nivel))
    $('[data-titulo="sem"]').toggleAttribute('data-fora', nivel > 0); $('[data-titulo="com"]').toggleAttribute('data-fora', nivel === 0) }
  if (poder !== estado.poder) { estado.poder = poder; historia.classList.toggle('poder', poder); if (poder) palco?.gira(palco.heroi) }
  return r
}
$$('[data-nota]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.nota, vai = b.getAttribute('aria-pressed') === 'true' ? n - 1 : n
  scrollTo({ top: historia.offsetTop + (vai ? NIVEIS[vai - 1] + .03 : .05) * (historia.offsetHeight - innerHeight), behavior: calmo ? 'auto' : 'smooth' }) }))

/* ── os poderes: a janela troca de tela conforme o passo ── */
const passos = $$('[data-passo]'), janela = $('#janela'), ORIGEM = { planeja: [.05, .1], escreve: [1, .2], programa: [.5, 1.1], pesquisa: [0, .9] }; let passo = 'planeja', demo = false
function trocaPasso(novo) { passo = novo; passos.forEach(a => a.classList.toggle('passo--on', a.dataset.passo === novo))
  blocos($('.blocos', janela), ['#14240a', '#99ff00'], ORIGEM[novo], () => { $$('.tela', janela).forEach(t => t.classList.toggle('tela--on', t.dataset.tela === passo)); CENA[passo]?.() }) }
passos[0].classList.add('passo--on')
let digitando = 0
const CENA = {
  async planeja() { if (demo) return; demo = true; await espera(1100); const c = $('[data-demo]'); if (c && !c.closest('[data-coluna="done"]')) poe(c, $('[data-coluna="done"] ul'), 0, 900) },
  async escreve() { const vez = ++digitando, a = $('[data-digita]'), wl = $('[data-wl]'), sug = $('[data-sugere]'), resto = $('[data-resto]'), T1 = 'A diferença está em ', T2 = ': todos registram gastos, nenhum divide as contas sozinho.'
    if (calmo) { wl.hidden = false; resto.textContent = T2; return }
    a.textContent = ''; wl.hidden = sug.hidden = true; resto.textContent = ''
    const digita = async (el, t, ms) => { for (const l of t) { if (vez !== digitando) return false; el.textContent += l; await espera(ms) } return vez === digitando }
    if (!await digita(a, T1, 34)) return; if (!await digita(resto, '[[co', 90)) return; sug.hidden = false; await espera(900); if (vez !== digitando) return
    sug.hidden = true; resto.textContent = ''; wl.hidden = false; await espera(260); await digita(resto, T2, 24) },
  async programa() { const ls = $$('[data-terminal] p'); if (calmo) return; const vez = ++digitando; ls.forEach(l => l.style.visibility = 'hidden'); for (const l of ls) { if (vez !== digitando) break; l.style.visibility = ''; await espera(l.querySelector('i') ? 420 : 170) } ls.forEach(l => l.style.visibility = '') }
}

/* ── o quadro: arrastar com o mouse, marcar com um clique ── */
const conta = q => $$('.coluna', q).forEach(c => $('[data-conta]', c).textContent = $$('.cartao', c).length)
function poe(c, ul, onde, ms) { const antes = c.parentElement, q = c.closest('.quadro'), feito = ul.closest('.coluna').dataset.coluna === 'done'
  const irmaos = [...new Set([...antes.children, ...ul.children])].filter(x => x !== c), pos = irmaos.map(x => x.getBoundingClientRect())
  desliza(c, () => { c.style.transform = ''; ul.insertBefore(c, ul.children[onde] ?? null) }, ms); if (!calmo) irmaos.forEach((x, i) => { const n = x.getBoundingClientRect(); if (n.top !== pos[i].top) x.animate([{ transform: `translateY(${pos[i].top - n.top}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22, 1, .36, 1)' }) })
  c.classList.toggle('cartao--feito', feito); $('.caixa', c).setAttribute('aria-checked', feito); conta(q) }
for (const q of $$('[data-quadro]')) {
  q.addEventListener('click', e => { const b = e.target.closest('.caixa'); if (!b) return; demo = true; const c = b.closest('.cartao'); poe(c, $(c.closest('[data-coluna="done"]') ? '[data-coluna="doing"] ul' : '[data-coluna="done"] ul', q), 0) })
  q.addEventListener('pointerdown', e => { const c = e.target.closest('.cartao'); if (!c || e.pointerType === 'touch' || e.button || e.target.closest('.caixa')) return
    e.preventDefault(); demo = true; c.setPointerCapture(e.pointerId); const [x0, y0] = [e.clientX, e.clientY]; let alvo = null
    const anda = e => { c.classList.add('cartao--voa'); c.style.transform = `translate(${e.clientX - x0}px, ${e.clientY - y0}px) rotate(${clamp((e.clientX - x0) / 60, -3, 3)}deg)`; alvo = $$('.coluna', q).find(k => { const r = k.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right }); $$('.coluna', q).forEach(k => k.classList.toggle('coluna--alvo', k === alvo)) }
    const solta = e => { c.removeEventListener('pointermove', anda); c.removeEventListener('pointerup', solta); c.removeEventListener('pointercancel', solta); $$('.coluna--alvo', q).forEach(k => k.classList.remove('coluna--alvo'))
      if (!c.classList.contains('cartao--voa')) return
      const ul = $('ul', alvo ?? c.closest('.coluna')), outros = [...ul.children].filter(x => x !== c), i = outros.findIndex(x => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 }); poe(c, ul, i < 0 ? outros.length : [...ul.children].indexOf(outros[i]) , 320); c.classList.remove('cartao--voa') }
    c.addEventListener('pointermove', anda); c.addEventListener('pointerup', solta); c.addEventListener('pointercancel', solta) })
}

/* ── o painel de agentes: dois param e perguntam ── */
const painel = $('#demo-agentes'), chat = $('[data-chat]', painel); let festa = -9
const AG = [
  { n: 'Orbital · landing', g: 'working', px: 'pensando', c: ['Monta a landing do Orbital.', 'Read 4 files and edited 2 files', 'A seção de preços está pronta. Agora estou nas perguntas frequentes.'] },
  { n: 'Orbital · preços', g: 'needs', px: 'precisa', c: ['Monta a página de preços.', 'Read 3 files', 'As notas falam em um plano só, mas a página tem lugar para dois.'], pede: 'pergunta', feito: 'Combinado. Montando a página agora.' },
  { n: 'API', g: 'working', px: 'rodando', c: ['Prepara o banco para a divisão por renda.', 'Edited 2 files', 'A migração está pronta para rodar.'], pede: 'comando', feito: 'Migração feita. Seguindo para os testes.' },
  { n: 'Pesquisa', g: 'working', px: 'delegando', c: ['Compara os concorrentes.', 'Delegated 3 tasks', 'Três agentes estão lendo os sites. Junto tudo numa nota quando terminarem.'] },
  { n: 'Release', g: 'waiting', px: 'rodando', c: ['Publica a versão de teste.', 'Ran a command', 'O build está rodando. Continuo assim que terminar.'] },
  { n: 'Docs', g: 'idle', px: null, c: ['Escreve o guia do beta.', 'Wrote a file', 'Pronto. O guia está em docs/guia-do-beta.md.'] }]
let aberto = AG[1]
const CARTAO = {
  pergunta: `<div class="cartao-p" role="group" aria-label="Pergunta do agente"><header>${icone('hand')}Question 1 of 1</header><div class="cartao-p__c"><p>Quantos planos mostro na página?</p><small>Choose one.</small><div class="opcoes"><button type="button" data-op="Um plano só.">Um plano só<kbd>1</kbd><span>R$ 19/mês para os dois, como em precos.md</span></button><button type="button" data-op="Mensal e anual.">Mensal e anual<kbd>2</kbd><span>O valor do anual ainda não está nas notas</span></button></div></div><footer><i></i><button type="button" class="b b--1" data-responde disabled>Answer</button></footer></div>`,
  comando: `<div class="cartao-p" role="group" aria-label="Pedido de permissão do agente"><header>${icone('hand')}Permission</header><div class="cartao-p__c"><p>Run this command?</p><pre class="mono">pnpm db:migrate</pre></div><footer><button type="button" class="b b--2" data-resp="Agora não.">Deny</button><i></i><button type="button" class="b b--2" data-resp="Pode rodar sempre.">Always allow</button><button type="button" class="b b--1" data-resp="Pode rodar.">Allow</button></footer></div>`
}
function pintaChat() { const a = aberto, [p, acao, r] = a.c
  chat.innerHTML = `<p class="balao">${p}</p><p class="agrupa">${icone('chevron-right')}${acao}</p><p>${r}</p>` + (a.resp ? `<p class="balao">${a.resp}</p><p>${a.resp === 'Agora não.' ? 'Certo, não rodei. Deixei o comando anotado na task.' : a.feito}</p>` : '') + (a.g === 'needs' ? CARTAO[a.pede] : `<div class="compositor" aria-hidden="true"><span>Message the agent</span><i>${icone('arrow-up')}</i></div>`)
  $$('[data-aba]', painel).forEach(t => { const x = AG.find(a => a.n === t.dataset.aba); t.classList.toggle('aba--on', x === a); t.classList.toggle('aba--quer', x.g === 'needs'); const px = $('[data-pix5]', t); px.dataset.pix5 = x.px }) }
function pintaPainel() { const pos = new Map($$('.agentes li', painel).map(l => [l.dataset.agente, l.getBoundingClientRect()]))
  for (const s of $$('[data-g]', painel)) { const as = AG.filter(a => a.g === s.dataset.g); s.hidden = !as.length; $('small', s).textContent = as.length; $('ul', s).innerHTML = as.map(a => `<li data-agente="${a.n}"><button type="button">${a.n}</button><time>${a.q ?? 'now'}</time></li>`).join('') }
  if (!calmo) $$('.agentes li', painel).forEach(l => { const a = pos.get(l.dataset.agente), b = l.getBoundingClientRect(); if (a && Math.abs(a.top - b.top) > 1) l.animate([{ transform: `translateY(${a.top - b.top}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)' }) }) }
AG[0].q = '4m'; AG[3].q = '12m'; AG[4].q = '2m'; AG[5].q = '1h'; pintaPainel(); pintaChat()
function responde(texto) { const a = aberto; a.resp = texto; a.g = 'working'; a.px = 'pensando'; pintaPainel(); pintaChat(); festa = performance.now() / 1000
  const api = AG[2]; if (a === AG[1]) setTimeout(() => { api.g = 'needs'; api.px = 'precisa'; aberto = api; pintaPainel(); pintaChat() }, 2600) }
painel.addEventListener('click', e => { const li = e.target.closest('[data-agente]'), op = e.target.closest('[data-op]'), r = e.target.closest('[data-resp]')
  if (li) { aberto = AG.find(a => a.n === li.dataset.agente); pintaChat() }
  if (op) { $$('[data-op]', painel).forEach(b => { b.classList.toggle('on', b === op); b.setAttribute('aria-pressed', b === op) }); $('[data-responde]', painel).disabled = false }
  if (e.target.closest('[data-responde]')) responde($('.opcoes .on', painel).dataset.op); if (r) responde(r.dataset.resp) })

/* ── o trabalho vira contexto ── */
const onda = $('.onda'), falas = $$('.falas li'); let ondaDe = -1; vigia.observe(onda)
aoVer($('.caixa-g--calls'), () => { ondaDe = performance.now() / 1000; falas.forEach((l, i) => setTimeout(() => l.classList.add('ouviu'), calmo ? 0 : 900 + i * 1500)) }, .4); if (calmo) falas.forEach(l => l.classList.add('ouviu'))
function pintaOnda(T) { if (!naTela.has(onda) || (calmo && onda.pronta)) return; onda.pronta = 1; const L = estreito.matches ? 7 : 10, w = Math.round(onda.clientWidth / L), h = Math.round(onda.clientHeight / L), x = onda.getContext('2d'); if (onda.width !== w || onda.height !== h) { onda.width = w; onda.height = h; onda.style.imageRendering = 'pixelated' }
  x.clearRect(0, 0, w, h); x.fillStyle = '#0b1604'; const t = Math.floor(T * 14) / 14, vivo = calmo ? 1 : ondaDe < 0 ? 0 : clamp((T - ondaDe) * 2) * (T - ondaDe < 5.4 ? 1 : .34)
  for (let i = 0; i < w; i += 2) { const f = Math.sin(i * .19 + t * 3.1) * Math.sin(i * .07 - t * 1.7), a = Math.max(1, Math.round((.12 + .88 * Math.abs(f) * (.55 + .45 * acaso(i + Math.floor(t * 7)))) * h * vivo)); x.globalAlpha = i / w > .5 + .5 * Math.sin(t * .6) ? .45 : 1; x.fillRect(i, Math.round((h - a) / 2), 1, a) } x.globalAlpha = 1 }
const prompt = $('[data-prompt]'); let acao = 0, agiu = -9
$$('[data-acao]').forEach(b => { b.setAttribute('aria-label', b.dataset.acao); b.setAttribute('aria-pressed', false); b.addEventListener('click', async () => { const vez = ++acao; agiu = performance.now() / 1000; $$('[data-acao]').forEach(o => o.setAttribute('aria-pressed', o === b)); const t = '/' + b.dataset.acao.toLowerCase(); if (calmo) return prompt.textContent = t
  for (let i = 1; i <= t.length; i++) { if (vez !== acao) return; prompt.textContent = t.slice(0, i); await espera(22) } }) })
const chamadas = $$('.chamadas li'); vigia.observe(chamadas[0].parentElement); if (calmo) chamadas.forEach(l => l.classList.add('on'))

/* ── temas ── */
const temas = $('#temas'), miniApp = $('[data-app-tema]')
const FUNDO = { takz: ['#99ff00', '#7ddb00'], violeta: ['#4a28b8', '#8c5cff'], rosa: ['#ff78bb', '#fdedc9'], claro: ['#dd7f5f', '#faf9f5'] }, ROBO = { violeta: { B: '#8c5cff', S: '#5a34c4', D: '#0f0820', E: '#ffffff' }, rosa: { B: '#d04f99', S: '#93306a', D: '#25091a', E: '#ffffff' }, claro: { B: '#f4efe2', S: '#cfc6b0', D: '#1d120c', E: '#ffffff' } }
let tema = 'takz'
$$('.tema').forEach(b => { b.setAttribute('aria-pressed', b.dataset.tema === tema); b.addEventListener('click', () => { const k = b.dataset.tema; if (k === tema) return; const r = temas.getBoundingClientRect(), q = b.getBoundingClientRect()
  $$('.tema').forEach(o => o.setAttribute('aria-pressed', o === b)); blocos($('.blocos--secao'), FUNDO[k], [(q.left + q.width / 2 - r.left) / r.width, (q.top + q.height / 2 - r.top) / r.height], () => { tema = k; temas.dataset.temaAtual = k; k === 'takz' ? delete miniApp.dataset.tema : miniApp.dataset.tema = k }) }) })
$('[data-solto]').addEventListener('change', e => miniApp.classList.toggle('solto', e.target.checked)); $('[data-raio]').addEventListener('input', e => miniApp.style.setProperty('--raio', e.target.value + 'px'))

/* ── tudo: busca e categorias ── */
const busca = $('[data-busca]'), lista = $('[data-lista]'), grupos = $$('.grupo'), cats = $$('[data-cat]'), limpo = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}#⌘⇧⌥⌃/!`]+/gu, ' '); let cat = 0, olhado = null
const itens = $$('.grupo li').map(li => ({ li, t: ' ' + limpo([...li.children].map(e => e.textContent).join(' ') + ' ' + li.closest('.grupo').dataset.grupoNome) })), visiveis = () => itens.filter(i => !i.li.hidden && !i.li.closest('.grupo').hidden).map(i => i.li)
function filtra() { const q = limpo(busca.value).split(' ').filter(Boolean); itens.forEach(i => { i.li.hidden = !q.every(p => i.t.includes(' ' + p)); i.li.classList.remove('on') }); olhado = null
  grupos.forEach((g, i) => g.hidden = q.length ? !$$('li', g).some(l => !l.hidden) : i !== cat); cats.forEach((b, i) => b.setAttribute('aria-pressed', !q.length && i === cat)); $('[data-vazio]').hidden = grupos.some(g => !g.hidden); lista.scrollTop = 0 }
function olha(li) { olhado?.classList.remove('on'); olhado = li; li?.classList.add('on') }
busca.addEventListener('input', filtra); cats.forEach((b, i) => b.addEventListener('click', () => { cat = i; busca.value = ''; filtra() }))
busca.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (e.key === 'Escape') { busca.value = ''; filtra() } if (!d) return; e.preventDefault(); const v = visiveis(); olha(v[clamp(v.indexOf(olhado) + d, 0, v.length - 1)]); olhado?.scrollIntoView({ block: 'nearest' }) })
lista.addEventListener('pointerover', e => { const li = e.target.closest('li'); if (li) olha(li) }); filtra()

/* ── o arquivo, o filme, o comando, o download ── */
$$('[data-ver]').forEach(b => b.addEventListener('click', () => { const arq = b.dataset.ver === 'arquivo'; $$('[data-ver]').forEach(o => o.setAttribute('aria-pressed', o === b)); $('.folha__nota').hidden = arq; $('.folha__md').hidden = !arq }))
const cinema = $('.cinema'), video = $('video', cinema); $('[data-filme]').addEventListener('click', () => { cinema.showModal(); video.play().catch(() => {}) }); $('[data-fecha]').addEventListener('click', () => cinema.close()); cinema.addEventListener('click', e => { if (e.target === cinema) cinema.close() }); cinema.addEventListener('close', () => video.pause())
$$('[data-copia]').forEach(b => b.addEventListener('click', async () => { const s = $('span', b), t = b.dataset.copia; try { await navigator.clipboard.writeText(t); s.textContent = 'Copiado' } catch { getSelection().selectAllChildren(s); return } $('use', b).setAttribute('href', '#i-check'); setTimeout(() => { s.textContent = t; $('use', b).setAttribute('href', '#i-copy') }, 1600) }))
const baixar = $$('[data-baixar]'); baixar.forEach(b => b.addEventListener('click', () => palco?.decola(palco.heroi)))
// no ar, o botão leva direto ao .dmg da versão que o feed anuncia; sem o feed, à página da versão
if (location.hostname.endsWith('github.io')) fetch('updates/latest.json').then(r => r.json()).then(({ version: v }) => { if (/^\d+\.\d+\.\d+$/.test(v)) baixar.forEach(b => b.href = `https://github.com/nicolasib/takz-releases/releases/download/v${v}/takz-${v}-arm64.dmg`) }).catch(() => {})

/* ── o palco ── */
let palco = null, COR
const canvas = $('#palco'), ancora = Object.fromEntries($$('[data-ancora]').map(a => [a.dataset.ancora, a])), cenas = $$('[data-cena]'), filaIA = $$('[data-ia]').map(li => $('.ancora', li))
let ponteiro = null, sobreIA = -1, entrouIA = -1, nasceu = 0, fugiu = false, sobreBotao = false
addEventListener('pointermove', e => { ponteiro = [e.clientX, e.clientY] }, { passive: true }); document.addEventListener('pointerleave', () => ponteiro = null)
$$('[data-ia]').forEach((li, i) => { li.addEventListener('pointerenter', () => sobreIA = i); li.addEventListener('pointerleave', () => sobreIA = -1); li.addEventListener('click', () => palco?.decola(palco.time[i])) })
$('#baixar [data-baixar]').addEventListener('pointerenter', () => sobreBotao = true); $('#baixar [data-baixar]').addEventListener('pointerleave', () => sobreBotao = false)
const livre = e => !e.target.closest('a, button, input, label, .app, .paleta, .folha, dialog'), toca = e => { const a = palco?.heroi; return a?.r.G.visible && Math.hypot(e.clientX - a.x, e.clientY - a.y) < a.lado * 8.5 }
addEventListener('click', e => { if (livre(e) && toca(e)) palco.decola(palco.heroi) }); addEventListener('pointermove', e => { document.documentElement.style.cursor = livre(e) && toca(e) ? 'pointer' : '' }, { passive: true })

const alvo = (nome, extra = {}) => { const r = ancora[nome].getBoundingClientRect(); return { id: nome, x: r.left + r.width / 2, y: r.top + r.height / 2, lado: r.width / 17, ...extra } }
const meio = el => { const r = el?.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null }
const metade = p => p && palco.heroi.x ? [lerp(palco.heroi.x, p[0], .4), p[1]] : p // olha sem virar o corpo todo
const noLima = a => ({ ...COR.dia, para: COR.vivo, mix: a.vol })
const DIRECAO = {
  topo: T => ({ heroi: alvo('topo', { m: T - nasceu > .55 ? 1 : 0, vol: T - nasceu > .55 ? 1 : 0, cor: noLima, abre: .45, mira: ponteiro, ki: T - nasceu > .6 && T - nasceu < 2 ? 1 : ponteiro && palco.heroi.r.G.visible && Math.hypot(ponteiro[0] - palco.heroi.x, ponteiro[1] - palco.heroi.y) < palco.heroi.lado * 8.5 ? 1 : 0, tinta: ['#c8ff66', '#f1ffcf'] }) }),
  historia(T, dt, w, h) {
    estado.aceso = perto(estado.aceso, estado.nivel / 4 * 1.02, 6, dt); if (estado.nivel === 0 && estado.aceso < .01) estado.aceso = 0
    if (estado.p > .975 && !calmo) { if (!fugiu) { fugiu = true; palco.decola(palco.heroi) } } else if (estado.p < .95) fugiu = false
    if (estado.poder) { const L = Math.min(w * .5, h * .5) / 17; return { heroi: { id: 'poder', x: w / 2, y: h * .43, lado: L, m: 1, vol: 1, cor: a => ({ ...COR.aceso, para: COR.vivo, mix: a.vol }), abre: .7, ki: 1, olho: estado.onda < .9 ? 'bravo' : 'feliz', tinta: ['#c8ff66', '#f1ffcf'], pressa: 7 } } }
    const k = estado.aceso; return { heroi: alvo('historia', { m: 0, vol: 0, cor: { ...COR.noite, para: { ...COR.noite, E: '#ffffff' }, mix: clamp(k * 1.4) }, kB: k, dorme: estado.nivel === 0 }) }
  },
  poderes: () => ({ heroi: alvo(passo, { cor: COR.vivo, abre: .1, inclina: passo === 'escreve' ? .12 : passo === 'programa' ? -.1 : 0, mira: ponteiro ?? meio(passo === 'planeja' ? $('[data-demo]') : janela), tinta: ['#c8ff66', '#f1ffcf'] }) }),
  ias: () => ({ heroi: alvo('pesquisa', { cor: COR.vivo }) }),
  painel: T => { const quer = AG.find(a => a.g === 'needs'), feliz = T - festa < 2.2; return { heroi: alvo('painel', { cor: COR.aceso, aceno: quer && !feliz ? 1 : 0, abre: feliz ? .9 : .1, ki: feliz ? 1 : 0, mira: feliz ? ponteiro : metade(meio($('.cartao-p', painel))) ?? ponteiro, tinta: ['#a9cf73', '#d6e8b8'] }) } },
  trabalho: T => ({ heroi: alvo('trabalho', { cor: COR.aceso, mira: ponteiro, ki: T - agiu < 1.6 ? 1 : 0, abre: T - agiu < 1.6 ? .8 : .1, tinta: ['#4d8500', '#99ff00'] }) }),
  temas: () => ({ heroi: alvo('temas', { cor: ROBO[tema] ?? COR.vivo, mira: ponteiro, inclina: -.08, abre: .2 }) }),
  recursos: () => ({ heroi: alvo('recursos', { cor: COR.aceso, mira: meio(olhado) ?? ponteiro ?? meio(busca), tinta: ['#4d8500', '#99ff00'] }) }),
  dados: () => ({ heroi: alvo('dados', { cor: COR.aceso, mira: ponteiro, abre: .2, tinta: ['#a9cf73', '#d6e8b8'] }), frente: true }),
  fim: T => ({ heroi: alvo('fim', { cor: COR.aceso, mira: ponteiro, aceno: sobreBotao ? 1 : 0, abre: .4, piscadela: sobreBotao || T % 6 < .5 ? 1 : 0, ki: sobreBotao ? 1 : 0, tinta: ['#4d8500', '#99ff00'] }) })
}
let antes = 0, camada = false, pintou = 0
function quadro(agora) {
  requestAnimationFrame(quadro); if (document.hidden || cinema.open) { antes = agora; return }
  const T = agora / 1000, dt = Math.min(.05, (agora - antes) / 1000 || .016), w = innerWidth, h = innerHeight; if (antes) palco?.ritmo(agora - antes); antes = agora
  const rh = contaHistoria(h), atual = cenas.find(c => { const r = c.getBoundingClientRect(); return r.top <= h * .5 && r.bottom > h * .5 }) ?? cenas.at(-1), nome = atual.dataset.cena
  bordas.forEach(b => pintaBorda(b, h)); if (T - pintou > .045) { pintou = T; pintaPixels(T); pintaOnda(T); if (!calmo && naTela.has(chamadas[0].parentElement)) chamadas.forEach((l, i) => l.classList.toggle('on', i === Math.floor(T / 1.1) % chamadas.length)) }
  if (nome === 'poderes') { const y = h * (estreito.matches ? .75 : .5), p = passos.find(a => { const r = a.getBoundingClientRect(); return r.top <= y && r.bottom > y }); if (p && p.dataset.passo !== passo) trocaPasso(p.dataset.passo); else if (!demo && janela.getBoundingClientRect().top < h * .4) CENA.planeja() }
  if (!palco) return
  const c = DIRECAO[nome](T, dt, w, h); if (typeof c.heroi?.cor === 'function') c.heroi.cor = c.heroi.cor(palco.heroi)
  if (nome === 'historia' && fugiu && palco.heroi.fuga < 0) c.heroi = alvo('planeja', { cor: COR.vivo, tinta: ['#c8ff66', '#f1ffcf'] })
  estado.onda = estado.poder ? Math.min(1, estado.onda + dt / .75) : Math.max(0, estado.onda - dt / .45)
  if (estado.onda > 0 && rh.bottom > 0) { const o = estado.onda; c.onda = { x: w / 2, y: h * .43, r: Math.hypot(w, h) * .72 * (1 - (1 - o) ** 2.2), cor: '#99ff00', brilho: o < 1 ? 70 : 0 } }
  const ri = $('#ias').getBoundingClientRect(); if (ri.top < h * .62 && ri.bottom > -80) { if (entrouIA < 0) entrouIA = T
    c.time = filaIA.map((el, i) => { if (T - entrouIA < i * .16) return null; const r = el.getBoundingClientRect(), on = sobreIA === i, L = r.width / 17; return { id: 'ia', x: r.left + r.width / 2, y: r.top + r.height / 2, lado: L, marca: on ? 0 : 1, aceno: on ? 1 : 0, ki: on ? 1 : 0, abre: on ? .5 : 0, mira: ponteiro, pressa: 4, vemDe: [[-w * .5, h * .35], [-w * .25, -h], [w * .1, h * .9], [w * .4, -h * .8], [w * .5, h * .2]][i] } }) } else entrouIA = -1
  if (!!c.frente !== camada) { camada = !!c.frente; canvas.classList.toggle('na-frente', camada) }
  palco.quadro(T, dt, c)
  for (const [el, a] of [[ancora.topo, palco.heroi], ...filaIA.map((el, i) => [el, palco.time[i]])]) { const p = el === ancora.topo && nome !== 'topo' ? 0 : Math.round(a.pousa * 50) / 50; if (el.pousa !== p) { el.pousa = p; el.style.setProperty('--pousa', p) } }
}
// os fios esticam com o mapa, então o traço que se desenha precisa do comprimento em px
function medeFios() { const s = $('.mapa__fios'), { width: W, height: H } = s.getBoundingClientRect()
  for (const f of $$('path', s)) { let x = 0, y = 0, c = 0; for (const [, k, a, b] of f.getAttribute('d').matchAll(/([MHV])([\d.]+)(?: ([\d.]+))?/g)) { const nx = k === 'V' ? x : +a, ny = k === 'M' ? +b : k === 'V' ? +a : y; if (k !== 'M') c += Math.abs(nx - x) * W / 100 + Math.abs(ny - y) * H / 100; x = nx; y = ny } f.style.setProperty('--c', Math.ceil(c) + 'px') } }
const mede = () => { medeBordas(); medeFios(); palco?.mede() }
addEventListener('resize', mede); mede(); requestAnimationFrame(quadro)
// sem WebGL, cada lugar do robô fica com o desenho em pixel
const emPixel = ias => { const b = $('.pixbot'); $$('.ancora').forEach(a => { if (a.children.length || (a.closest('.ancoras-janela') && a.dataset.ancora !== 'planeja')) return; const cor = ias?.[a.closest('[data-ia]')?.dataset.ia]?.cor
  a.innerHTML = cor ? b.outerHTML.replaceAll('#2f6d08', cor.B).replaceAll('#1d4a04', cor.S) : b.outerHTML }) }
let ias; import('./palco.js').then(m => { COR = m.COR; ias = m.IAS; const p = m.criaPalco(canvas, { calmo }); p.mede(); nasceu = performance.now() / 1000; palco = p; document.documentElement.classList.add('com-3d'); window.takz = { palco, estado } }).catch(e => { console.warn('takz: sem 3D, fica o pixel.', e); emPixel(ias) })
