// O palco: um canvas do tamanho da janela onde os robôs vivem. A página diz onde cada um deve estar (um retângulo
// do DOM) e o palco cuida do resto: voo até lá, postura, olhar, aura, piscada.
import * as THREE from './three.min.js'
import { familia, estudio, janelas, aura, OLHO, CELULA, TELA } from './robo.js'
import MARCAS from './marcas.js'

export const PXW = 144 // px de CSS por unidade do mundo
const DIST = 14
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k
const seg = (t, a, b) => clamp((t - a) / (b - a)), suave = k => k * k * (3 - 2 * k)
const perto = (a, b, taxa, dt) => lerp(b, a, Math.exp(-taxa * dt)) // aproxima no tempo, igual em qualquer taxa de quadros

export const COR = {
  noite: { B: '#46563a', S: '#333f2a', D: '#18240f', E: '#93a285', acesa: { B: '#6cb600', S: '#4c8200', D: '#14220a' } },
  aceso: { B: '#6cb600', S: '#437800', D: '#14300a', E: '#ffffff' },
  dia: { B: '#2f6d08', S: '#1d4a04', D: '#0b1c03', E: '#ffffff' }, // chapado sobre o lima
  vivo: { B: '#3d9a08', S: '#215c03', D: '#050d02', E: '#ffffff' } // 3D sobre o lima
}
export const IAS = [
  { nome: 'Claude Code', marca: 'claude', tinta: '#ff9a78', cor: { B: '#d97757', S: '#a34f31', D: '#1f0f0a', E: '#ffffff' }, ki: ['#f3b8a2', '#fce4da'] },
  { nome: 'Codex', marca: 'codex', tinta: '#ffffff', cor: { B: '#f1f2ea', S: '#bfc3b4', D: '#0e110c', E: '#ffffff' }, ki: ['#cdd4bd', '#ffffff'] },
  { nome: 'Gemini', marca: 'gemini', tinta: '#9db9ff', cor: { B: '#4f7df0', S: '#3458b8', D: '#070d22', E: '#ffffff' }, ki: ['#b4c7f8', '#e2eafd'] },
  { nome: 'Grok', marca: 'grok', tinta: '#ffffff', cor: { B: '#2c302a', S: '#141712', D: '#030403', E: '#ffffff' }, ki: ['#a9b19f', '#d3d8c8'] },
  { nome: 'OpenCode', marca: 'opencode', tinta: '#f4efe6', cor: { B: '#a79f94', S: '#7a7268', D: '#14110e', E: '#ffffff' }, ki: ['#cfc9bf', '#ebe7e0'] }
]

// postura de voo: o corpo deita pra trás da cabeça, um punho na frente, as pernas soltas. v: 0 parado no ar, 1 voando
function postura(v, vx, vy, T, abre, reto) {
  const w = Math.sin(T * 2.6)
  return { rot: [.04 + clamp(vy / 1500, -1, 1) * lerp(.5, .36, reto) * v, clamp(vx / 1400, -1, 1) * 1.02 * v, clamp(-vx / 2200, -1, 1) * .34 * v],
    corpo: [lerp(.1 + .03 * w, lerp(1.12, .34, reto), v), 0, 0],
    be: [lerp(-.18, .25, v), 0, lerp(-.62 - .05 * w - abre, -.3, v), 1.1],
    bd: [lerp(-.18, lerp(-2.55, -.3, reto), v), 0, lerp(.62 + .05 * w + abre, lerp(.12, 2.55, reto), v), lerp(1.1, lerp(1.75, 2.3, reto), v)],
    pe: lerp(-.38 + .06 * w, .2 + .16 * Math.sin(T * 17), v), pd: lerp(.22 - .06 * w, .2 - .16 * Math.sin(T * 17), v) }
}

export function criaPalco(canvas, { calmo = false } = {}) {
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  gl.setClearColor(0, 0); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.VSMShadowMap
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 4, 40); cam.position.z = DIST
  scene.environment = estudio(gl, .24, .32, .1); scene.environmentIntensity = .62
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(-4, 7, 9); key.castShadow = true
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 9; key.shadow.blurSamples = 14; key.shadow.bias = -.002; key.shadow.normalBias = .03
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 }); scene.add(key)
  // a onda: o fundo novo abre em blocos, de um ponto pra fora
  const ou = { p: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2(1, 1) }, r: { value: 0 }, q: { value: 40 }, c: { value: new THREE.Color('#99FF00') }, e: { value: 0 } }
  const onda = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: ou, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: 'varying vec2 u;uniform vec2 p,res;uniform float r,q,e;uniform vec3 c;float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}void main(){vec2 k=floor(u*res/q);float l=length((k+.5)*q-p)+(h(k)-.5)*q*5.;if(l>r)discard;gl_FragColor=vec4(l>r-e?mix(c,vec3(1.),.45):c,1.);\n#include <colorspace_fragment>\n}' }))
  onda.frustumCulled = false; onda.renderOrder = -10; onda.visible = false; scene.add(onda)

  const reflexo = janelas(gl), doHeroi = familia(PXW, reflexo), doTime = familia(PXW, reflexo)
  const ator = (faz, extra) => ({ r: faz(scene), ki: aura(scene), id: null, x: 0, y: 0, lado: 16, ox: 0, oy: 0, os: 0, vx: 0, vy: 0, vs: 0, olho: [...OLHO.feliz], olha: [0, 0], aceno: 0, m: 1, vol: 1, abre: 0, marca: 0, proxima: 2 + Math.random() * 3, piscou: -9, fuga: -1, volta: 0, forca: 0, semente: Math.random() * 9, ...extra })
  const heroi = ator(doHeroi, { cor: COR.vivo, tinta: ['#5fae00', '#dcff9e'] })
  const time = IAS.map(ia => { const a = ator(doTime, { cor: ia.cor, tinta: ia.ki }), c = document.createElement('canvas'); c.width = c.height = 384
    const x = c.getContext('2d'); x.scale(16, 16); x.fillStyle = ia.tinta; MARCAS[ia.marca].forEach(d => x.fill(new Path2D(d), 'evenodd'))
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; a.r.tela.material.map = t; a.marca = 1; return a })

  let qualidade = 1
  function mede() {
    TELA.w = innerWidth; TELA.h = canvas.clientHeight || innerHeight
    gl.setPixelRatio(Math.min(devicePixelRatio, 2) * qualidade); gl.setSize(TELA.w, TELA.h, false)
    cam.aspect = TELA.w / TELA.h; cam.fov = 2 * Math.atan(TELA.h / PXW / 2 / DIST) * 180 / Math.PI; cam.updateProjectionMatrix()
    ou.res.value.set(TELA.w, TELA.h); ou.q.value = TELA.w < 720 ? 26 : 40
  }

  // lado: px por unidade do robô, que tem uns 17 de largura e 18 de altura
  // alvo: { id, x, y, lado, olho, m, vol, cor, abre, aceno, mira, marca, ki }
  function atua(a, alvo, T, dt) {
    const G = a.r.G; a.pousa = 0; if (!alvo) { G.visible = a.ki.m.visible = false; a.id = null; return }
    if (a.id !== alvo.id) {
      if (calmo || (a.id === null && !alvo.vemDe)) a.ox = a.oy = a.os = a.vx = a.vy = a.vs = 0
      else if (a.id === null) { [a.ox, a.oy] = alvo.vemDe; a.os = a.vx = a.vy = a.vs = 0 }
      else { const R = alvo.lado * 11; a.ox = clamp(a.x, -R, TELA.w + R) - alvo.x; a.oy = clamp(a.y, -R, TELA.h + R) - alvo.y; a.os = Math.log(a.lado / alvo.lado) }
      if (a.id === null) { a.m = alvo.m ?? 1; a.vol = alvo.vol ?? 1 }
      a.id = alvo.id
    }
    // decolagem: some pelo topo e volta por baixo
    let salto = 0, reto = 0
    if (a.fuga >= 0) { a.fuga += dt; const k = a.fuga / .36; reto = 1
      if (k < 1) salto = -k * k * (alvo.y + alvo.lado * 13)
      else { a.fuga = -1; a.oy = TELA.h - alvo.y + alvo.lado * 13; a.ox = alvo.lado * 5; a.vx = a.vy = 0; a.subindo = 1 } }
    const w = alvo.pressa ?? 4.6; for (let n = Math.ceil(dt / .008), h = dt / n; n--;) for (const [o, v] of [['ox', 'vx'], ['oy', 'vy'], ['os', 'vs']]) { a[v] += (-w * w * a[o] - 2 * w * a[v]) * h; a[o] += a[v] * h }
    a.x = alvo.x + a.ox; a.y = alvo.y + a.oy + salto; a.lado = alvo.lado * Math.exp(a.os)
    const vx = a.vx, vy = a.fuga >= 0 ? -2600 : a.vy, vel = Math.hypot(vx, vy), v = calmo ? 0 : suave(seg(vel, 160, 900)); if (a.subindo && vel < 200 && Math.abs(a.oy) < 60) a.subindo = 0
    reto = a.fuga >= 0 || a.subindo ? 1 : seg(Math.abs(vy) / (Math.abs(vx) + 1), 1.2, 3)
    a.m = alvo.cola ? alvo.m : perto(a.m, alvo.m ?? 1, 7, dt); a.vol = alvo.cola ? alvo.vol : perto(a.vol, alvo.vol ?? 1, 7, dt); if (Math.abs(a.m - (alvo.m ?? 1)) < .002) a.m = alvo.m ?? 1; if (Math.abs(a.vol - (alvo.vol ?? 1)) < .002) a.vol = alvo.vol ?? 1
    a.abre = perto(a.abre, alvo.abre ?? 0, 8, dt); a.aceno = perto(a.aceno, alvo.aceno ?? 0, 11, dt); a.marca = perto(a.marca, alvo.marca ?? 0, 9, dt)
    const fora = a.x < -a.lado * 14 || a.x > TELA.w + a.lado * 14 || a.y < -a.lado * 15 || a.y > TELA.h + a.lado * 15
    G.visible = !fora; a.ki.m.visible = false; if (fora) return
    // olhar: segue o alvo da mira (o cursor, um elemento); parado, passeia
    const [mx, my] = alvo.mira ?? [a.x + 260 * Math.sin(T * .5 + a.semente), a.y + 90 * Math.sin(T * .37 + a.semente * 2)]
    const dx = clamp((mx - a.x) / 620, -1, 1) * (1 - v), dy = clamp((my - a.y) / 520, -1, 1) * (1 - v); a.olha[0] = perto(a.olha[0], dx, 9, dt); a.olha[1] = perto(a.olha[1], dy, 9, dt)
    const quer = OLHO[v > .55 ? 'bravo' : alvo.olho ?? 'feliz']; for (let i = 0; i < 3; i++) a.olho[i] = perto(a.olho[i], quer[i], 14, dt)
    if (T > a.proxima && !calmo) { a.piscou = T; a.proxima = T + 2.2 + Math.random() * 3.6 }
    const pisca = Math.min(1, Math.abs((T - a.piscou) / .08 - 1)), P = postura(v, vx, vy, T + a.semente, a.abre, reto)
    if (a.aceno > .01) P.bd = P.bd.map((b, i) => lerp(b, [-.3, 0, 2.02 + .3 * Math.sin(T * 9), 1.7][i], a.aceno * (1 - v)))
    if (alvo.senta) { const k = alvo.senta * (1 - v); P.pe = lerp(P.pe, -1.25 + .12 * Math.sin(T * 2.2), k); P.pd = lerp(P.pd, -1.25 + .12 * Math.sin(T * 2.2 + 2.4), k); P.be[2] = lerp(P.be[2], -.3, k); P.bd[2] = lerp(P.bd[2], a.aceno > .2 ? P.bd[2] : .3, k) }
    a.volta = perto(a.volta, 0, 4.5, dt); const boia = calmo || alvo.senta ? 0 : a.lado * .42 * Math.sin(T * 1.7 + a.semente) * (1 - v) * a.vol, giro = P.rot[1]
    a.r.pose({ x: a.x, y: a.y - boia, z: 0, lado: a.lado, vol: a.vol, m: a.m, cor: alvo.cor ?? a.cor, ...P, kB: alvo.kB,
      rot: [P.rot[0] + .1 * a.olha[1], P.rot[1] + .16 * a.olha[0] - a.volta, P.rot[2]].map(q => q * a.vol), cab: [.3 * a.olha[1], -.45 * giro + .42 * a.olha[0], .03 * Math.sin(T * 1.1 + a.semente) + (alvo.inclina ?? 0) + .15 * a.aceno * (1 - v)],
      olho: a.olho, olhar: [a.olha[0] * .5, -a.olha[1] * .3], pisca: alvo.piscadela ? [1, 1 - .8 * alvo.piscadela] : alvo.dorme ? .1 : pisca, marca: a.marca * (1 - v),
      grade: [a.x * gl.getPixelRatio(), (TELA.h - a.y + boia) * gl.getPixelRatio(), a.lado * CELULA * gl.getPixelRatio()] })
    a.pousa = clamp(1 - v * 1.6 - Math.abs(a.oy) / (a.lado * 12)) * (1 - .22 * boia / (a.lado * .42 || 1)) // quanto a sombra no chão aparece
    // aura
    a.forca = perto(a.forca, calmo ? 0 : Math.max(alvo.ki ?? 0, v), v > .5 ? 14 : 5, dt); const { m, u } = a.ki; m.visible = a.forca > .03 && a.vol > .5; if (!m.visible) return
    const l = Math.hypot(vx, vy) || 1, ex = lerp(0, -vx / l, v), ey = lerp(1, vy / l, v), el = Math.hypot(ex, ey) || 1
    u.p.value.set(a.x, TELA.h - a.y + boia); u.d.value.set(ex / el, ey / el); u.res.value.set(TELA.w, TELA.h); u.s.value = a.lado * 9.6; u.f.value = a.forca * 1.04; u.al.value = v * .75; u.t.value = Math.floor(T * 15) / 15; u.q.value = Math.max(6, Math.round(a.lado * .7)); u.n.value = a.semente
    const [ta, tb] = alvo.tinta ?? a.tinta; u.a.value.set(ta); u.b.value.set(tb)
  }

  let vazio = false, lentos = 0
  return {
    heroi, time, mede,
    gira(a) { if (!calmo) a.volta = Math.PI * 2 },
    decola(a) { if (!calmo && a.fuga < 0 && a.id !== null) a.fuga = 0 },
    // cena: { heroi: alvo, time: [alvos], onda: { x, y, r, cor, brilho } }
    quadro(T, dt, cena) {
      dt = Math.min(dt, .05); atua(heroi, cena.heroi, T, dt); time.forEach((a, i) => atua(a, cena.time?.[i], T, dt))
      const o = cena.onda; onda.visible = !!o; if (o) { ou.p.value.set(o.x, TELA.h - o.y); ou.r.value = o.r; ou.c.value.set(o.cor); ou.e.value = o.brilho ?? 0 }
      const tem = heroi.r.G.visible || time.some(a => a.r.G.visible) || !!o; if (!tem && vazio) return
      vazio = !tem; gl.render(scene, cam)
    },
    // máquina lenta: baixa a resolução do canvas em vez de perder quadro
    ritmo(ms) { lentos = ms > 24 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 45 && qualidade > .5) { qualidade -= .25; lentos = 0; mede() } }
  }
}
