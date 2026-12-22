// O robô do takz, na página. Mesmo motor do filme, com a tela no tamanho da janela e a cor que acende pixel a pixel.
// O robô: cabeça-caixa funda com aro e visor de vidro, corpo quadradinho, olhos de meia-lua. Cada peça é um
// prisma de cantos redondos que se deforma: m = 0 é o retângulo exato do robô em pixel, m = 1 é a peça final.
import * as THREE from './three.min.js'
export const TELA = { w: 1440, h: 900 } // px de CSS; quem muda é o palco
const NQ = 10, NL = 5, NC = 4 * (NQ + NL), FI = 8, CAP = [0, .16, .32, .48, .62, .74, .84, .92, .97], NR = 2 * (CAP.length + FI + 1), IDX = []
for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NC; i++) { const a = j * NC + i, b = j * NC + (i + 1) % NC, c = a + NC, d = b + NC; IDX.push(a, b, d, a, d, c) }
function malha() { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(NR * NC * 3), 3)); g.setIndex(IDX); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30); return g }
// hw, hh: meias medidas; R: raio do canto; z0, z1: fundo e frente; et, ef: raio da quina de trás e da frente; b: abaulado da frente
function molda(g, [hw, hh, R, z0, z1, et, ef, b]) {
  R = Math.min(R, hw * .999, hh * .999); const lim = Math.min(R * .999, (z1 - z0) / 2 * .999); et = Math.min(et, lim); ef = Math.min(ef, lim)
  const p = g.attributes.position.array, q = g.attributes.normal.array, C = []
  for (let c = 0; c < 4; c++) { const at = (c, a) => { const t = (c + a) * Math.PI / 2, n = [Math.cos(t), Math.sin(t)], k = c % 4; return [(k === 0 || k === 3 ? 1 : -1) * (hw - R) + R * n[0], (k < 2 ? 1 : -1) * (hh - R) + R * n[1], ...n] }
    for (let i = 0; i <= NQ; i++) C.push(at(c, i / NQ)); const u = at(c, 1), w = at(c + 1, 0); for (let i = 1; i < NL; i++) C.push([u[0] + (w[0] - u[0]) * i / NL, u[1] + (w[1] - u[1]) * i / NL, u[2], u[3]]) }
  let v = 0
  const linha = fn => { for (const c of C) { const [x, y, z, a, b2, e] = fn(c), l = Math.hypot(a, b2, e) || 1; p[v] = x; p[v + 1] = y; p[v + 2] = z; q[v] = a / l; q[v + 1] = b2 / l; q[v + 2] = e / l; v += 3 } }
  const tampa = (k, e, z, s, bb) => linha(([x, y, nx, ny]) => { const ix = x - nx * e, iy = y - ny * e, A = hw - e, B = hh - e, X = ix * k / A, Y = iy * k / B; return [ix * k, iy * k, z + s * bb * (1 - X * X) * (1 - Y * Y), 2 * bb * X / A * (1 - Y * Y), 2 * bb * Y / B * (1 - X * X), s] })
  const quina = (f, e, z, s) => linha(([x, y, nx, ny]) => { const co = Math.cos(f), si = Math.sin(f); return [x - nx * e * (1 - co), y - ny * e * (1 - co), z - s * e * (1 - si), nx * co, ny * co, s * si] })
  for (const k of CAP) tampa(k, et, z0, -1, 0); for (let i = 0; i <= FI; i++) quina((1 - i / FI) * Math.PI / 2, et, z0, -1)
  for (let i = 0; i <= FI; i++) quina(i / FI * Math.PI / 2, ef, z1, 1); for (const k of [...CAP].reverse()) tampa(k, ef, z1, 1, b)
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true
}
// grupo, material, chapado [x, y, largura, altura, frente], liso [x, y, largura, altura, R, fundo, frente, quina de trás, quina da frente, abaulado]
// O chapado é em pixels do desenho (36 × 34, a mesma grade das notas); o liso, na unidade da peça final
export const CELULA = .4375 // um pixel do desenho nessa unidade
const PECAS = [
  ['cab', 'B', [0, 5, 32, 16, 1.5], [0, 2.7, 13.5, 11.1, 3.5, -5.8, 2.5, 2.7, .3, 0]], // casco
  ['cab', 'B', [0, 5, 24, 24, 1.5], [0, 2.7, 14.2, 11.8, 3.8, 2.15, 5.5, .35, 1.05, 0]], // frente
  ['cab', 'B', [0, 5, 30, 20, 1.5], [0, 2.7, 11, 9, 3, -4, 4, 1, 1, 0]], // estas duas só arredondam o pixel; no liso somem dentro
  ['cab', 'B', [0, 5, 28, 22, 1.5], [0, 2.7, 11, 9, 3, -4, 4, 1, 1, 0]],
  ['cab', 'D', [0, 5, 26, 12, 1.6], [0, 2.7, 12, 9.6, 3.1, 4.6, 5.53, .1, .06, 0]], // fresta em volta do vidro
  ['cab', 'D', [0, 5, 24, 16, 1.62], [0, 2.7, 10, 8, 2.6, 4.5, 5.4, .1, .1, 0]],
  ['cab', 'D', [0, 5, 20, 18, 1.65], [0, 2.7, 11.5, 9.1, 2.9, 4.7, 5.72, .1, .42, .5], 'vidro'],
  ['cab', 'S', [-17, 4.5, 2, 5, 1.5], [-6.95, 2.6, 1.5, 2.5, .55, -2.6, .3, .4, .4, 0]],
  ['cab', 'S', [17, 4.5, 2, 5, 1.5], [6.95, 2.6, 1.5, 2.5, .55, -2.6, .3, .4, .4, 0]],
  ['corpo', 'B', [0, -11, 16, 8, 1.5], [0, -5.2, 7.5, 5, 1.25, -2.7, 2.7, 1, .9, 0]],
  ['be', 'S', [-9, -11.5, 2, 5, 1.5], [-4.75, -5.05, 1.7, 3.1, .84, -.95, .95, .82, .82, 0]],
  ['bd', 'S', [9, -11.5, 2, 5, 1.5], [4.75, -5.05, 1.7, 3.1, .84, -.95, .95, .82, .82, 0]],
  ['be', 'S', [-9, -12.5, 2, 3, 1.5], [-4.8, -6.6, 2.25, 2.1, .95, -1.15, 1.15, .9, .9, 0]], // punho
  ['bd', 'S', [9, -12.5, 2, 3, 1.5], [4.8, -6.6, 2.25, 2.1, .95, -1.15, 1.15, .9, .9, 0]],
  ['pe', 'S', [-5, -16, 6, 2, 1.5], [-1.95, -8, 3.4, 2.9, 1.1, -2.2, 2.5, .9, .9, 0]],
  ['pd', 'S', [5, -16, 6, 2, 1.5], [1.95, -8, 3.4, 2.9, 1.1, -2.2, 2.5, .9, .9, 0]]]
// a meia-lua em pixel, em torno do centro do olho: [meia largura, base, topo]
const OLHO_PX = [[5, -2.5, -.5], [4, -.5, 1.5], [2, 1.5, 2.5]], OLHO_X = 6, OLHO_Y = 5.5
// o robô em pixel do mundo 2D sai das mesmas peças: B corpo, S braços e pés, D visor, E olho
export const CEL = (() => { const m = {}, pinta = (c, x0, x1, y0, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) m[`${x},${y}`] = { c, x: x + .5, y: y + .5 } }
  for (const c of 'BSD') PECAS.filter(p => p[1] === c).forEach(([, , [x, y, w, h]]) => pinta(c, x - w / 2, x + w / 2, y - h / 2, y + h / 2))
  for (const s of [-1, 1]) for (const [w, a, b] of OLHO_PX) pinta('E', s * OLHO_X - w, s * OLHO_X + w, OLHO_Y + a, OLHO_Y + b)
  return Object.values(m).sort((a, b) => b.y - a.y || a.x - b.x) })()
for (const [, , c] of PECAS) for (let i = 0; i < 4; i++) c[i] *= CELULA
const PAI = { cab: null, corpo: null, be: 'corpo', bd: 'corpo', pe: 'corpo', pd: 'corpo' }
const EIXO = { cab: [0, -3, 0], corpo: [0, -3.2, 0], be: [-4.4, -4.1, 0], bd: [4.4, -4.1, 0], pe: [-1.95, -7, 0], pd: [1.95, -7, 0] }
const mix = (a, b, k) => a + (b - a) * k, vidro = (x, y) => 5.72 + .5 * Math.max(0, 1 - (x / 5.33) ** 2) * Math.max(0, 1 - ((y - 2.7) / 4.13) ** 2)

// --- Olhos: um disco cortado por duas pálpebras. lb e lt: pálpebra de baixo e de cima (-1 a 1); incl: inclina a de cima
export const OLHO = { feliz: [0, 1.05, 0], aberto: [-1.05, 1.05, 0], bravo: [-.62, .3, .5] }
const RAIOS = 80, RO = 1.85, OX = 2.45
function olhoGeo() { const n = RAIOS + 32, g = new THREE.BufferGeometry(), id = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 3), 3)); for (let i = 0; i < n; i++) id.push(0, 1 + i, 1 + (i + 1) % n); g.setIndex(id); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30); return g }
function moldaOlho(g, lado, m, [lb, lt, incl], pisca, dx, dy) {
  const sai = (o, d, x0, x1, y0, y1) => Math.min(d[0] > 1e-9 ? (x1 - o[0]) / d[0] : d[0] < -1e-9 ? (x0 - o[0]) / d[0] : 1e9, d[1] > 1e-9 ? (y1 - o[1]) / d[1] : d[1] < -1e-9 ? (y0 - o[1]) / d[1] : 1e9)
  const b = Math.max(-1, lb), c = Math.min(1, lt), of = [0, -.9], ol = [0, (b + c) / 2], an = []
  for (let i = 0; i < RAIOS; i++) an.push(i / RAIOS * Math.PI * 2)
  for (const s of [1, -1]) { for (const [w, y0, y1] of OLHO_PX) for (const [x, y] of [[w, y0], [w, y1]]) for (const e of [-.002, .002]) an.push(Math.atan2(y - of[1], s * x) + e)
    const h = c, i = lado * incl, A = 1 + i * i, xt = (-h * i + s * Math.sqrt(Math.max(0, A - h * h))) / A; for (const e of [-.002, 0, .002]) an.push(Math.atan2(b - ol[1], s * Math.sqrt(Math.max(0, 1 - b * b))) + e)
    an.push(Math.atan2(h + i * xt - ol[1], xt)); an.push(s * Math.PI / 2) }
  an.forEach((a, i) => an[i] = (a + Math.PI * 4) % (Math.PI * 2)); an.sort((a, b) => a - b)
  const p = g.attributes.position.array, cy = 2.65 - RO * (b + c) / 2, poe = (i, f, l) => { l = [l[0], b + (l[1] - b) * pisca]; const x = mix((lado * OLHO_X + f[0]) * CELULA, lado * OX + l[0] * RO + dx, m), y = mix((OLHO_Y + f[1]) * CELULA, cy + l[1] * RO + dy, m); p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = mix(1.9, vidro(x, y) + .05, m) }
  poe(0, of, ol)
  an.forEach((a, i) => { const d = [Math.cos(a), Math.sin(a)]; let t = 0; for (const [w, y0, y1] of OLHO_PX) if (!t || (Math.abs(of[1] + d[1] * t - y0) < 1e-6 && Math.abs(d[0] * t) < w)) t = sai(of, d, -w, w, y0, y1)
    const B = ol[1] * d[1]; let r = -B + Math.sqrt(Math.max(0, B * B - ol[1] * ol[1] + 1)); if (d[1] < -1e-9) r = Math.min(r, (b - ol[1]) / d[1]); const k = d[1] - lado * incl * d[0]; if (k > 1e-9) r = Math.min(r, (c - ol[1]) / k)
    poe(1 + i, [of[0] + d[0] * t, of[1] + d[1] * t], [d[0] * r, ol[1] + d[1] * r]) })
  g.attributes.position.needsUpdate = true
}
// fosco com um grão fino, como peça pintada a pó
function fosco(o) { const m = new THREE.MeshStandardMaterial({ roughness: .74, ...o })
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;float grao(vec3 p){p=fract(floor(p)*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z)-.5;}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 gp=vLoc*15.;normal=normalize(normal+.075*vec3(grao(gp),grao(gp+17.),grao(gp+41.)));') }
  return m }
// vidro: a curva da lente e a janela refletida são calculadas por pixel, pra a borda do reflexo sair limpa
// lente: meia largura, meia altura, frente, abaulado; forca: 0 chapado, 1 vidro
function vitro(reflexo, lente, forca) { const m = new THREE.MeshPhysicalMaterial({ envMap: reflexo, roughness: .12, clearcoat: 1, clearcoatRoughness: .08, reflectivity: .9 })
  m.onBeforeCompile = s => { s.uniforms.lente = lente; s.uniforms.forca = forca; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;uniform vec4 lente;uniform float forca;uniform mat3 normalMatrix;\nfloat folha(vec3 r,vec3 c,vec2 a,float x0,float x1,float h){vec3 d=normalize(cross(vec3(0.,1.,0.),c)),u=cross(c,d);float z=dot(r,c);if(z<.2)return 0.;vec2 q=vec2(dot(r,d),dot(r,u))/z;q.x-=q.y*a.x;float e=a.y;return smoothstep(x0-e,x0+e,q.x)*(1.-smoothstep(x1-e,x1+e,q.x))*smoothstep(-h-e,-h+e,q.y)*(1.-smoothstep(h-e,h+e,q.y))*mix(.35,1.,smoothstep(-h,h,q.y));}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat bz=smoothstep(lente.z-.05,lente.z-.002,vLoc.z);if(bz>0.){vec2 l=vLoc.xy/lente.xy;vec2 k=max(vec2(0.),1.-l*l);normal=normalize(mix(normal,normalize(normalMatrix*vec3(2.*lente.w*l.x/lente.x*k.y,2.*lente.w*l.y/lente.y*k.x,1.)),bz));nonPerturbedNormal=normal;\nvec3 rv=reflect(-normalize(vViewPosition),normal),rw=(vec4(rv,0.)*viewMatrix).xyz;vec3 c1=normalize(vec3(-4.,4.6,12.)),c2=normalize(vec3(6.2,5.,11.));vec2 e=vec2(.4,.006);\ntotalEmissiveRadiance+=bz*forca*vec3(.97,1.,.94)*(.3*(folha(rw,c1,e,-.2,.1,.17)+folha(rw,c1,e,.13,.2,.17))+.2*folha(rw,c2,vec2(-.4,.006),-.16,.12,.17));}') }
  return m }
// no pixel, a segunda cor entra célula por célula: kB de 0 a 1; grade: centro na tela e lado da célula, em px do canvas
function porPixel(m, { kB, grade }) { const antes = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => { antes(s, r); Object.assign(s.uniforms, { cB: m.cB, kB, grade })
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cB,grade;uniform float kB;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(kB>0.){vec2 ce=floor((gl_FragCoord.xy-grade.xy)/grade.z+.001);if(fract(sin(dot(ce,vec2(127.1,311.7)))*43758.5453)<kB)totalEmissiveRadiance=cB;}') } }
// uma família de robôs partilha as peças (mesmo m)
export function familia(PXW, reflexo) {
  const acende = { kB: { value: 0 }, grade: { value: new THREE.Vector3(0, 0, 1) } }
  const geos = PECAS.map(malha), lente = { value: new THREE.Vector4(1, 1, 99, 0) }, forca = { value: 0 }; let mAtual = -1
  const forma = m => { if (Math.abs(m - mAtual) < 1e-5) return; mAtual = m; const n = Math.max(0, m)
    PECAS.forEach(([, , c, l], i) => molda(geos[i], [mix(c[2], l[2], m) / 2, mix(c[3], l[3], m) / 2, l[4] * n, mix(-1.5, l[5], m), mix(c[4], l[6], m), l[7] * n, l[8] * n, l[9] * n]))
    const [, , c, l] = PECAS.find(p => p[4] === 'vidro'); lente.value.set(mix(c[2], l[2], m) / 2 - l[8] * n, mix(c[3], l[3], m) / 2 - l[8] * n, mix(c[4], l[6], m), l[9] * n) }
  function robo(scene) {
    const G = new THREE.Group(), gr = {}, M = {}; scene.add(G); G.rotation.order = 'YXZ'
    for (const k in EIXO) { gr[k] = new THREE.Group(); gr[k].rotation.order = 'YXZ'; const p = PAI[k], e = EIXO[k], q = p ? EIXO[p] : [0, 0, 0]; (p ? gr[p] : G).add(gr[k]); gr[k].position.set(e[0] - q[0], e[1] - q[1], e[2] - q[2]) }
    M.B = fosco(); M.S = fosco(); M.D = vitro(reflexo, lente, forca); for (const k in M) { M[k].cB = { value: new THREE.Color() }; porPixel(M[k], acende) }
    const E = new THREE.MeshBasicMaterial()
    const pecas = PECAS.map(([g, mat], i) => { const m = new THREE.Mesh(geos[i], M[mat]); m.castShadow = m.receiveShadow = true; m.position.set(...EIXO[g].map(a => -a)); gr[g].add(m); return m })
    const olhos = [-1, 1].map(s => { const m = new THREE.Mesh(olhoGeo(), E); m.position.set(...EIXO.cab.map(a => -a)); m.lado = s; m.frustumCulled = false; gr.cab.add(m); return m })
    // a marca da IA no visor (acompanha a curva do vidro)
    const pg = new THREE.PlaneGeometry(5.4, 5.4, 16, 16), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { pp.setY(i, pp.getY(i) + 2.7); pp.setZ(i, vidro(pp.getX(i), pp.getY(i)) + .05) }
    const tela = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); tela.position.set(...EIXO.cab.map(a => -a)); tela.visible = false; gr.cab.add(tela)
    const ca = new THREE.Color(), cb = new THREE.Color()
    return { G, tela, pose(o) {
      const { x, y, z = 0, lado, vol, m, cor, olho = OLHO.feliz, pisca = 1, olhar = [0, 0], cab = [0, 0, 0], corpo = [0, 0, 0], be = [0, 0, 0, 1], bd = [0, 0, 0, 1], pe = 0, pd = 0, estica = 1, rot = [0, 0, 0], marca = 0 } = o, s = lado / PXW
      forma(m); forca.value = vol; G.position.set((x - TELA.w / 2) / PXW, (TELA.h / 2 - y) / PXW, z); G.scale.set(s / Math.sqrt(estica), s * estica, s * Math.max(.01, vol)); G.rotation.set(...rot)
      gr.cab.rotation.set(...cab.map(a => a * vol)); gr.corpo.rotation.set(...corpo.map(a => a * vol)); for (const [k, b] of [['be', be], ['bd', bd]]) { gr[k].rotation.set(b[0] * vol, b[1] * vol, b[2] * vol); gr[k].scale.y = mix(1, b[3] ?? 1, vol) }
      gr.pe.rotation.x = pe * vol; gr.pd.rotation.x = pd * vol
      PECAS.forEach(([g, , c, l], i) => { const e = EIXO[g]; pecas[i].position.set(mix(c[0], l[0], m) - e[0], mix(c[1], l[1], m) - e[1], -e[2]) })
      olhos.forEach(q => { moldaOlho(q.geometry, q.lado, m, olho, Math.max(.09, (pisca[(q.lado + 1) / 2] ?? pisca) * (1 - marca)), olhar[0], olhar[1]); q.visible = marca < .6 })
      tela.visible = marca > .5; tela.material.opacity = Math.min(1, (marca - .5) * 4)
      for (const k in M) { ca.set(cor[k]); if (cor.mix) ca.lerp(cb.set(cor.para[k]), cor.mix)
        M[k].cB.value.set(cor.acesa?.[k] ?? cor[k]).multiplyScalar(1 - vol); M[k].color.copy(ca).multiplyScalar(vol); M[k].emissive.copy(ca).multiplyScalar(1 - vol); M[k].envMapIntensity = k === 'D' ? vol * 1.5 : vol; if (k === 'D') M[k].clearcoat = vol }
      E.color.set(cor.E); if (cor.mix) E.color.lerp(cb.set(cor.para.E), cor.mix); acende.kB.value = o.kB ?? 0; if (o.grade) acende.grade.value.set(...o.grade)
    } }
  }
  return robo
}
// --- A aura: chama em blocos de pixel atrás do robô, 15 desenhos por segundo
export function aura(scene) {
  const u = { p: { value: new THREE.Vector2() }, d: { value: new THREE.Vector2(0, 1) }, res: { value: new THREE.Vector2(1, 1) }, s: { value: 1 }, f: { value: 0 }, n: { value: 0 }, q: { value: 20 }, t: { value: 0 }, al: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 u;uniform vec2 p,d,res;uniform float s,f,n,q,t,al;uniform vec3 a,b;
float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
float r2(vec2 x){vec2 i=floor(x),w=fract(x);w=w*w*(3.-2.*w);return mix(mix(h(i),h(i+vec2(1,0)),w.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),w.x),w.y);}
void main(){vec2 v=((floor(u*res/q)+.5)*q-p)/s;float y=dot(v,d),x=dot(v,vec2(d.y,-d.x));
y+=.3;float H=1.75+al+(r2(vec2(x*4.6+n*9.,y*.5-t*4.))-.45)*1.5,L=1.24+(r2(vec2(y*2.4-t*6.,sign(x)*4.+n*3.))-.5)*.36;
float r=y<0.?length(vec2(x/L,y/.98)):pow(pow(abs(x)/L,2.1)+pow(y/H,1.7),.52);if(r>f)discard;gl_FragColor=vec4(r<f*.78?b:a,1.);
#include <colorspace_fragment>
}` }))
  m.frustumCulled = false; m.renderOrder = -8; m.visible = false; scene.add(m); return { m, u }
}
// estúdio: caixas de luz grandes, pra o vidro do visor ter reflexo limpo
export function estudio(gl, ...cor) {
  const s = new THREE.Scene(), luz = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(...cor), side: THREE.BackSide })))
  luz(12, 7, -4, 11, 5, 9); luz(3.2, 11, -12, 2, 5, 6); luz(2.6, 10, 12, 1, 1, 4.5); luz(14, 5, 0, -10, 6, .9)
  return new THREE.PMREMGenerator(gl).fromScene(s, .02).texture
}
// o resto do que o vidro reflete: um estúdio escuro com luz no teto e nos lados
export function janelas(gl) {
  const s = new THREE.Scene(), luz = (w, h, x, y, z, i, r = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i * 1.03, i * .97), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateZ(r); s.add(m) }
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.05, .07, .035), side: THREE.BackSide })))
  luz(16, 5, 0, 14, 2, 1.7); luz(2.4, 12, -14, 1, 1, 1.5); luz(2.4, 12, 14, 1, 1, 1.2)
  return new THREE.PMREMGenerator(gl).fromScene(s, 0).texture
}
