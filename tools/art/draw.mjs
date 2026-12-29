// Draws the site's artwork: the danfo poster (scene and bus layers), the adire cloth, the paper and the grain.
// Only needed to change the drawings. Run `mkdir -p art && node tools/art/draw.mjs` in an empty folder: it writes
// art/*.html, which are then captured in Chrome (transparent background) and saved as webp in assets/art/.
import { writeFileSync } from 'node:fs';
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const r = (a, b) => a + R() * (b - a);
const f = n => +n.toFixed(1);
/* ---------- adire eleko tile: a cassava-paste resist cloth, 4 x 4 squares, each with its own drawing ---------- */
const S = 240, N = 4, L = '#5b6fd0', out = [];
const wob = (pts, close) => { // hand-drawn line through points
  const p = pts.map(([x, y]) => [x + r(-1.4, 1.4), y + r(-1.4, 1.4)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; d += `Q${f((a[0] + b[0]) / 2 + r(-1.5, 1.5))} ${f((a[1] + b[1]) / 2 + r(-1.5, 1.5))} ${f(b[0])} ${f(b[1])}`; }
  return d + (close ? 'Z' : '');
};
const line = (pts, w = 4, c) => `<path d="${wob(pts, c)}" stroke-width="${w}"/>`;
const ring = (cx, cy, rad, w = 4) => line(Array.from({ length: 25 }, (_, i) => [cx + rad * Math.cos(i / 24 * 6.283), cy + rad * Math.sin(i / 24 * 6.283)]), w);
const dot = (x, y, s = 4) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * r(.85, 1.15))}" ry="${f(s * r(.85, 1.15))}" fill="${L}" stroke="none"/>`;
const motifs = [
  () => [18, 36, 54, 72, 90].map((q, i) => ring(120, 120, q, i % 2 ? 7 : 3.5)).join('') + dot(120, 120, 7),           // drum rings
  () => { let s = ''; for (let i = 0; i < 9; i++) s += line([[28 + i * 23, 28], [28 + i * 23, 212]], i % 3 ? 3 : 9); return s; }, // comb strokes
  () => { let s = ''; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, c = Math.cos(a), n = Math.sin(a), q = (t, o) => [120 + c * t - n * o, 120 + n * t + c * o]; s += line([q(18, 0), q(50, 17), q(94, 0), q(50, -17), q(18, 0)], 4) + line([q(30, 0), q(80, 0)], 2.5); } return s + ring(120, 120, 12, 4); }, // cassava leaf
  () => { let s = ''; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) s += (x + y) % 2 ? dot(35 + x * 34, 35 + y * 34, 9) : ring(35 + x * 34, 35 + y * 34, 11, 3); return s; }, // guinea fowl
  () => { let s = ''; for (let k = 0; k < 6; k++) s += line(Array.from({ length: 9 }, (_, i) => [26 + i * 23.5, 36 + k * 30 + (i % 2 ? 18 : 0)]), k % 2 ? 7 : 3.5); return s; }, // zigzag water
  () => { const p = []; for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283 * 3.6; p.push([120 + (8 + i * 1.3) * Math.cos(a), 120 + (8 + i * 1.3) * Math.sin(a)]); } return line(p, 7) + [[34, 34], [206, 34], [34, 206], [206, 206]].map(q => dot(...q, 8)).join(''); }, // snail
  () => { let s = ''; for (const [x, y] of [[74, 74], [166, 74], [74, 166], [166, 166]]) s += line([[x - 34, y], [x, y - 24], [x + 34, y], [x, y + 24], [x - 34, y]], 5) + ring(x, y, 9, 4) + [-12, 0, 12].map(o => line([[x + o * 1.4, y - 34], [x + o * 1.4, y - 27]], 3)).join(''); return s; }, // eyes
  () => line([[36, 66], [118, 50], [118, 186], [36, 200], [36, 66]], 5) + line([[204, 66], [122, 50], [122, 186], [204, 200], [204, 66]], 5) + [0, 1, 2, 3, 4].map(i => line([[50, 88 + i * 21], [104, 78 + i * 21]], 3) + line([[190, 88 + i * 21], [136, 78 + i * 21]], 3)).join(''), // the open book
];
const order = [0, 4, 7, 1, 3, 5, 2, 6, 7, 1, 0, 4, 2, 6, 3, 5];
order.forEach((m, i) => { const x = (i % N) * S, y = Math.floor(i / N) * S;
  let e = ''; for (let k = 0; k < 16; k++) { const t = 7.5 + k * 15; e += dot(t, 7, 2.6) + dot(7, t, 2.6); }
  out.push(`<g transform="translate(${x} ${y})">${e}<g transform="translate(16 16) scale(.93)">${motifs[m]()}</g></g>`); });
writeFileSync('art/adire.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${S * N}" height="${S * N}" viewBox="0 0 ${S * N} ${S * N}"><g fill="none" stroke="${L}" stroke-linecap="round" stroke-linejoin="round">${out.join('')}</g></svg>`);

/* ---------- the poster: a danfo full of readers, a library on its roof, crossing the lagoon ---------- */
const C = { y: '#fdb515', y2: '#e79a05', ink: '#14261f', green: '#0b5a3c', leaf: '#1a936f', red: '#df4327', red2: '#b9301a', blue: '#232c78', blue2: '#3b479f', cream: '#fdf1cf', pink: '#f08a9b', sky: '#8fcbd0' };
const W = 2400, H = 1000;
const rect = (x, y, w, h, c, rx = 0, o = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}" rx="${rx}" ${o}/>`;
const path = (d, c, o = '') => `<path d="${d}" fill="${c}" ${o}/>`;
const str = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
let g = '';
// sun with cloth rays
const cx = 1200, cy = 610;
for (let i = 0; i < 40; i++) { const a = Math.PI + (i + .5) / 40 * Math.PI, b = .028; g += path(`M${f(cx + 470 * Math.cos(a - b))} ${f(cy + 470 * Math.sin(a - b))}L${f(cx + 560 * Math.cos(a))} ${f(cy + 560 * Math.sin(a))}L${f(cx + 470 * Math.cos(a + b))} ${f(cy + 470 * Math.sin(a + b))}Z`, i % 2 ? C.y : C.red); }
g += `<circle cx="${cx}" cy="${cy}" r="440" fill="${C.red}"/>`;
// far skyline of the island
const far = '#e9b277';
[[90, 330, 80], [180, 260, 60], [250, 390, 95], [355, 300, 70], [435, 210, 110], [1660, 250, 90], [1760, 340, 70], [1840, 420, 90], [1940, 280, 120], [2070, 360, 66], [2146, 230, 130], [2290, 310, 80]].forEach(([x, h, w], i) => { g += rect(x, 700 - h, w, h, far, 3); for (let yy = 700 - h + 22; yy < 670; yy += 30) g += rect(x + 12, yy, w - 24, 9, '#dc9c5c'); if (i % 3 === 2) g += rect(x + w / 2 - 3, 700 - h - 56, 6, 60, far); });
// the National Theatre's curved roof
g += path('M560 700L548 560Q700 640 852 560L840 700Z', '#d98f4f') + path('M548 560Q700 640 852 560L852 584Q700 664 548 584Z', C.cream) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => rect(578 + i * 32, 640, 12, 60, '#b9713a')).join('');
// lagoon
g += rect(0, 700, W, 300, C.blue);
for (let y = 0; y < 5; y++) { let d = `M-40 ${726 + y * 22}`; for (let x = -40; x < W + 40; x += 60) d += `q15 ${y % 2 ? 9 : -9} 30 0t30 0`; g += str(d, y % 2 ? C.blue2 : C.sky, y % 2 ? 6 : 3, 'opacity=".75"'); }
// the link bridge: one tall pylon and its fan of cables
const px = 1905;
for (let i = 0; i < 9; i++) { g += str(`M${px} ${170 + i * 24}L${px - 90 - i * 62} 796`, C.cream, 3.5) + str(`M${px} ${170 + i * 24}L${px + 90 + i * 62} 796`, C.cream, 3.5); }
g += path(`M${px - 16} 110h32l12 330 58 380h-44l-42-300-42 300h-44l58-380z`, C.green) + path(`M${px} 110h16l12 330 58 380h-44l-42-300z`, '#07402a');
// canoe
g += `<g transform="translate(330 772)">${path('M-150 0Q0 44 170 -6Q150 42 20 48Q-110 46 -150 0Z', C.ink)}${str('M-96 -150L-36 60', C.y2, 7)}${path('M-14 2q-8-58 16-70q30-6 38 22l10 50z', C.red)}<circle cx="18" cy="-90" r="21" fill="#5b2f1c"/>${path('M-14 -98q30 -34 66 2q-34 10 -66 -2z', C.y)}${str('M8 -52L-52 -30L-66 -46', '#5b2f1c', 11)}</g>`;
// road
g += rect(0, 868, W, 132, C.ink) + rect(0, 850, W, 26, C.cream) + rect(0, 876, W, 8, C.leaf);
for (let x = 20; x < W; x += 150) g += rect(x, 940, 86, 11, C.y, 2);
for (let x = 0; x < W; x += 48) g += rect(x, 806, 10, 46, C.cream); g += rect(0, 800, W, 11, C.cream);
// palms
const palm = (x, y, s, flip = 1) => { let p = str(`M0 0Q${30 * flip} -200 ${10 * flip} -430`, '#7b4a26', 26) + ''; for (let i = 1; i < 13; i++) p += str(`M${flip * (i < 7 ? i * 2.6 : 26 - i) - 11} ${-i * 32}l22 -6`, '#5c3419', 5);
  for (let k = 0; k < 11; k++) { const a = -3.35 + k * .36, l = 205 + (k % 3) * 22, ex = Math.cos(a) * l, ey = Math.sin(a) * l * .72 + 60, mx = Math.cos(a) * l * .62, my = Math.sin(a) * l * .9 - 36, c = k % 2 ? C.leaf : C.green; p += path(`M${10 * flip} -430Q${f(mx)} ${f(-430 + my)} ${f(ex)} ${f(-430 + ey)}Q${f(mx * .8)} ${f(-430 + my + 56)} ${10 * flip} -430Z`, c); p += str(`M${10 * flip} -430Q${f(mx * .92)} ${f(-430 + my + 22)} ${f(ex)} ${f(-430 + ey)}`, C.cream, 2.5, 'opacity=".55"'); }
  return `<g transform="translate(${x} ${y}) scale(${s})">${p}<circle cx="-4" cy="-412" r="17" fill="${C.y2}"/><circle cx="24" cy="-406" r="17" fill="${C.red2}"/></g>`; };
g += palm(130, 860, 1.25) + palm(2270, 860, 1.42, -1) + palm(2120, 860, .92, 1);
// ---- the bus, drawn 1000 wide, front to the right
let b = '';
const body = 'M20 330Q8 90 62 62Q90 48 160 46L770 46Q838 48 868 92L926 214Q986 226 990 268L992 352Q990 372 966 372L46 372Q22 372 20 330Z';
b += path(body, C.y) + `<clipPath id="bd"><path d="${body}"/></clipPath><g clip-path="url(#bd)">${rect(0, 236, 1000, 22, C.ink)}${rect(0, 272, 1000, 22, C.ink)}${rect(0, 330, 1000, 60, C.y2)}${rect(0, 40, 1000, 22, '#ffd35c')}</g>`;
// windows with readers
const skins = ['#5b2f1c', '#7a4326', '#472313', '#8a5230'];
const reader = (x, w, i) => { const cxx = x + w / 2, sk = skins[i % 4], cl = [C.red, C.leaf, C.pink, C.sky][i % 4], bk = [C.cream, C.y, C.red, C.cream][i % 4];
  let s = path(`M${cxx - 48} 222Q${cxx - 44} 168 ${cxx} 164Q${cxx + 44} 168 ${cxx + 48} 222Z`, cl) + rect(cxx - 10, 146, 20, 26, sk) + `<ellipse cx="${cxx}" cy="126" rx="25" ry="29" fill="${sk}"/>`;
  s += [path(`M${cxx - 40} 108Q${cxx - 34} 66 ${cxx + 6} 70Q${cxx + 48} 72 ${cxx + 34} 110Q${cxx} 92 ${cxx - 40} 108Z`, C.y) + str(`M${cxx - 34} 100Q${cxx} 82 ${cxx + 32} 100`, C.red, 5), // gele
    path(`M${cxx - 27} 116Q${cxx - 30} 80 ${cxx + 4} 84L${cxx + 30} 92L${cxx + 26} 112Q${cxx} 100 ${cxx - 27} 116Z`, C.red), // fila
    `<circle cx="${cxx}" cy="98" r="30" fill="#1a0f0a"/><ellipse cx="${cxx}" cy="130" rx="22" ry="24" fill="${sk}"/>`, // afro
    path(`M${cxx - 28} 122Q${cxx - 30} 88 ${cxx} 88Q${cxx + 30} 88 ${cxx + 28} 122Q${cxx} 104 ${cxx - 28} 122Z`, '#1a0f0a') + str(`M${cxx - 26} 116L${cxx - 32} 156M${cxx + 26} 116L${cxx + 32} 156`, '#1a0f0a', 8)][i % 4];
  s += str(`M${cxx - 14} 128q5 5 10 0M${cxx + 5} 128q5 5 10 0`, C.cream, 2.5);
  s += path(`M${cxx - 42} 172L${cxx} 182L${cxx + 42} 172L${cxx + 42} 214L${cxx} 224L${cxx - 42} 214Z`, bk) + str(`M${cxx} 182V224`, C.ink, 3) + str(`M${cxx - 32} 186l22 5M${cxx - 32} 197l22 5M${cxx + 32} 186l-22 5M${cxx + 32} 197l-22 5`, C.ink, 2.4) + `<circle cx="${cxx - 43}" cy="196" r="8" fill="${sk}"/><circle cx="${cxx + 43}" cy="196" r="8" fill="${sk}"/>`; return s; };
[[66, 146], [230, 146], [394, 146], [558, 146]].forEach(([x, w], i) => { b += `<clipPath id="w${i}"><rect x="${x}" y="82" width="${w}" height="132" rx="16"/></clipPath>` + rect(x - 7, 75, w + 14, 146, C.ink, 20) + rect(x, 82, w, 132, C.sky, 16) + `<g clip-path="url(#w${i})">${path(`M${x + w * .55} 82h34l-70 140h-34z`, '#c3e6e4')}${reader(x, w, i)}</g>`; });
// front window with the driver
b += path('M726 74H782Q816 78 834 108L886 220H726Z', C.ink) + path('M734 82H780Q808 86 826 114L872 212H734Z', C.sky) + `<clipPath id="wd"><path d="M734 82H780Q808 86 826 114L872 212H734Z"/></clipPath><g clip-path="url(#wd)">${path('M734 222Q738 168 776 164Q812 168 818 222Z', C.green)}<ellipse cx="778" cy="134" rx="23" ry="27" fill="#5b2f1c"/>${path('M752 126Q752 98 780 100Q802 102 806 120L820 124L806 129Q780 116 752 126Z', C.ink)}</g>` + str('M836 220L820 178', C.ink, 7);
// doors, handles, lights, bumper, lettering
b += str('M222 66V340M550 66V340M716 66V340', C.y2, 4) + rect(736, 300, 34, 8, C.ink, 4);
b += `<circle cx="952" cy="262" r="24" fill="${C.ink}"/><circle cx="952" cy="262" r="17" fill="${C.cream}"/>` + rect(952, 318, 46, 24, C.ink, 8) + rect(10, 340, 60, 26, C.ink, 8) + rect(14, 250, 14, 44, C.red, 4);
b += `<text x="510" y="327" font-family="Noto Serif Display" font-weight="800" font-size="31" fill="${C.red2}" stroke="${C.red2}" stroke-width="1" text-anchor="middle" letter-spacing="1.5">LAGOS LIBRARY CLUB</text>`;
[220, 800].forEach(x => { b += path(`M${x - 84} 374Q${x - 80} 284 ${x} 284Q${x + 80} 284 ${x + 84} 374Z`, C.ink) + `<circle cx="${x}" cy="374" r="62" fill="#0b1511"/><circle cx="${x}" cy="374" r="34" fill="${C.cream}"/><circle cx="${x}" cy="374" r="21" fill="${C.red}"/><circle cx="${x}" cy="374" r="7" fill="${C.cream}"/>`; });
// roof rack and the library
b += rect(90, 26, 640, 10, C.ink, 4) + [110, 260, 410, 560, 700].map(x => rect(x, 30, 9, 20, C.ink)).join('');
const spine = (x, y, w, h, c, c2, k) => { let s = rect(x, y, w, h, c, 5) + rect(x, y + h - 6, w, 6, '#000', 0, 'opacity=".18"');
  if (k === 0) s += rect(x + 22, y, 10, h, c2) + rect(x + w - 32, y, 10, h, c2) + rect(x + 60, y + h / 2 - 3, w - 120, 6, c2);
  if (k === 1) for (let q = x + 18; q < x + w - 22; q += 24) s += path(`M${q} ${y + h - 9}l12 ${-(h - 18)}l12 ${h - 18}z`, c2);
  if (k === 2) for (let q = x + 22; q < x + w - 10; q += 26) s += `<circle cx="${q}" cy="${y + h / 2}" r="${h * .22}" fill="${c2}"/>`;
  if (k === 3) s += rect(x, y + 6, w - 16, h - 12, C.cream) + [1, 2, 3].map(q => rect(x, y + 6 + q * (h - 12) / 4 - 1, w - 16, 2, '#d8c49a')).join('') + rect(x + w - 20, y, 20, h, c, 5); // page edges
  return s; };
const stacks = [[104, 210, [[C.green, C.y, 1], [C.red, C.cream, 3], [C.blue, C.sky, 2], [C.pink, C.red2, 0], [C.y2, C.ink, 3], [C.leaf, C.cream, 0]]],
  [322, 232, [[C.blue, C.y, 0], [C.leaf, C.cream, 3], [C.red, C.y, 1], [C.cream, C.blue, 2], [C.green, C.pink, 0], [C.y, C.ink, 1], [C.blue2, C.cream, 3], [C.red, C.cream, 0], [C.pink, C.blue, 2]]],
  [562, 160, [[C.red, C.y, 2], [C.cream, C.leaf, 1], [C.blue, C.cream, 3], [C.y, C.red, 0], [C.green, C.cream, 2]]]];
stacks.forEach(([x, w, l]) => { let y = 26; l.forEach(([c, c2, k], i) => { const h = 30 + (i * 7 + x) % 14, ww = w - (i * 23 + x) % 46, dx = (i * 31 + x) % 26; y -= h; b += spine(x + dx, y, ww, h, c, c2, k); }); if (x === 322) b += path(`M${x + 38} ${y}L${x + 116} ${y - 22}L${x + 194} ${y}L${x + 200} ${y - 66}Q${x + 150} ${y - 84} ${x + 116} ${y - 66}Q${x + 82} ${y - 84} ${x + 32} ${y - 66}Z`, C.cream) + str(`M${x + 116} ${y - 66}V${y - 20}M${x + 50} ${y - 56}l48 -4M${x + 50} ${y - 40}l48 -2M${x + 184} ${y - 56}l-48 -4M${x + 184} ${y - 40}l-48 -2`, C.ink, 4); });
b += str('M96 30Q90 -196 210 -192Q300 -190 318 30M318 30Q330 -120 562 -100M556 30Q560 -168 660 -160Q730 -150 728 30', C.cream, 5, 'opacity=".9"');
const bus = `<ellipse cx="1210" cy="972" rx="520" ry="15" fill="#000" opacity=".4"/><g transform="translate(700 528)">${b}</g>`;
const mk = g => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>
<filter id="print" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 .08  0 0 0 0 .06  0 0 0 0 .04  0 0 0 -3 1.35" result="gd"/><feComposite in="gd" in2="d" operator="in" result="gd2"/>
<feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" seed="31" result="s"/><feColorMatrix in="s" type="matrix" values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .8  0 0 0 6 -4.15" result="sl"/><feComposite in="sl" in2="d" operator="in" result="sl2"/>
<feMerge><feMergeNode in="d"/><feMergeNode in="gd2"/><feMergeNode in="sl2"/></feMerge></filter></defs><g filter="url(#print)">${g}</g></svg>`;
for (const [n, x] of [['scene', g], ['bus', bus], ['poster', g + bus]]) writeFileSync(`art/${n}.html`, `<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Display:wdth,wght@75,800&display=block" rel="stylesheet"><style>body{margin:0;background:transparent}svg{display:block}</style><span style="font:800 16px Noto Serif Display;position:absolute;opacity:0">a</span>${mk(x)}`);
/* ---------- paper: periodic noise and fibres, drawn on canvas ---------- */
writeFileSync('art/paper.html', `<style>body{margin:0}canvas{display:block}</style><canvas id=c width=800 height=800></canvas><script>
let s=11;const R=()=>(s=(s*16807)%2147483647)/2147483647,r=(a,b)=>a+R()*(b-a),T=800,x=c.getContext('2d');
const grid=(gx,gy)=>{const v=Array.from({length:gx*gy},R);return(px,py)=>{const u=px/T*gx,w=py/T*gy,i=Math.floor(u),j=Math.floor(w),a=u-i,b=w-j,e=t=>t*t*(3-2*t),q=(m,n)=>v[(n%gy)*gx+(m%gx)];const A=q(i,j)+(q(i+1,j)-q(i,j))*e(a),B=q(i,j+1)+(q(i+1,j+1)-q(i,j+1))*e(a);return A+(B-A)*e(b)-.5}};
const n1=grid(7,5),n2=grid(90,26),n3=grid(260,70),n4=grid(20,14),I=x.createImageData(T,T);
for(let y=0;y<T;y++)for(let X=0;X<T;X++){const k=n1(X,y)*7+n4(X,y)*6+n2(X,y)*11+n3(X,y)*9+(R()-.5)*9,o=(y*T+X)*4;I.data[o]=250+k*.8;I.data[o+1]=233+k;I.data[o+2]=190+k*1.35;I.data[o+3]=255}
x.putImageData(I,0,0);x.lineCap='round';
for(let i=0;i<420;i++){const X=r(0,T),y=r(0,T),a=r(-.5,.5)+(R()<.6?1.57:0),l=r(3,17),d=R()<.45;x.strokeStyle=d?'rgba(140,96,40,'+r(.08,.26)+')':'rgba(255,250,230,'+r(.25,.6)+')';x.lineWidth=r(.5,1.2);for(const ox of[-T,0,T])for(const oy of[-T,0,T]){x.beginPath();x.moveTo(X+ox,y+oy);x.quadraticCurveTo(X+ox+Math.cos(a)*l/2+4*Math.sin(i),y+oy+Math.sin(a)*l/2,X+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);x.stroke()}}
</script>`);
writeFileSync('art/grain.html', `<style>body{margin:0}canvas{display:block}</style><canvas id=c width=400 height=400></canvas><script>let s=5;const R=()=>(s=(s*16807)%2147483647)/2147483647,x=c.getContext('2d'),I=x.createImageData(400,400);for(let i=0;i<160000;i++){const v=R(),w=R();const o=i*4;I.data[o]=I.data[o+1]=I.data[o+2]=v>.5?255:0;I.data[o+3]=w>.5?R()*(v>.5?26:52):0}x.putImageData(I,0,0)</script>`);
writeFileSync('art/adire.html', `<style>body{margin:0;background:transparent}svg{display:block}</style>${`<img src="adire.svg">`}`);
