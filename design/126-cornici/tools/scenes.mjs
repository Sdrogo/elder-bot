// The OBS scene: 6 frames in the Grid layout, at 1080p and 1440p (AC4, AC6, AC9, AC14).
import { frame, lookOf, theme, FONTS_HREF, FRAME_CSS, FIT_JS } from './lib.mjs';
import { ST, person } from './people.mjs';

export function sceneHtml(themeId, people, width, over = {}) {
  const height = (width * 9) / 16;
  const cq = width / 100;
  const cols = 3;
  const sw = width / cols;
  const sh = height / 2;
  const look = lookOf(themeId, over);
  const frames = people
    .map((who, i) => {
      const w = sw - 0.4 * cq;
      const cw = w - 1.7 * cq;
      const fh = (cw * 9) / 16 + 6.6 * cq;
      const x = (i % cols) * sw + 0.2 * cq;
      const y = Math.floor(i / cols) * sh + (sh - fh) / 2;
      return frame(look, who, { x, y, w, h: fh }, cq, { compact: false });
    })
    .join('');
  return `<div class="scene" style="width:${width}px;height:${height}px">${frames}</div>`;
}

const page = (title, scene, width) => `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=${width}" />
<title>${title} · #126 Cornici</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="stylesheet" href="${FONTS_HREF}" />
<style>
*{box-sizing:border-box}
html,body{margin:0;background:#000}
.scene{position:relative;overflow:hidden;background:
 radial-gradient(ellipse at 15% 20%,rgba(140,30,40,.45),transparent 50%),
 radial-gradient(ellipse at 80% 85%,rgba(50,60,130,.4),transparent 55%),
 radial-gradient(ellipse at 55% 45%,rgba(200,160,90,.12),transparent 40%),
 linear-gradient(170deg,#2b2430,#100d12 75%)}
${FRAME_CSS}
</style>
</head>
<body>
${scene}
<script>
${FIT_JS}
</script>
</body>
</html>
`;

export const SCENES = [
  {
    file: 'scena-1080-gotico', width: 1920, theme: 'gotico',
    who: [ST, person('Bruno'), person('Lucrezia'), person('Ilario'), person('Teodora Vasquez-Albescu'), person('Corvo')],
    note: 'Gotico a 1080p: Ilario con la webcam spenta (ritratto), Teodora col nome lungo che si rimpicciolisce.',
  },
  {
    file: 'scena-1440-corte', width: 2560, theme: 'corte',
    who: [ST, person('Ottavio'), person('Lucrezia'), person('Selin'), person('Teodora Vasquez-Albescu'), person('Bruno')],
    note: 'Corte a 1440p: stesse proporzioni (1 cqw = 25,6 px), Selin con la webcam spenta.',
  },
  {
    file: 'scena-1080-anarch', width: 1920, theme: 'anarch',
    who: [ST, person('Bruno'), person('Marta'), person('Ilario'), person('Teodora Vasquez-Albescu'), person('Corvo')].map((p) => ({ ...p, cam: 'off' })),
    note: 'Anarch a 1080p, targhetta «nome e giocatore», tutte le webcam spente: i ritratti riempiono la cornice. Marta: giocatore non noto, solo il nome (AC6).',
  },
  {
    file: 'scena-1440-vetrata', width: 2560, theme: 'vetrata',
    who: [ST, person('Lucrezia'), person('Marta'), person('Selin'), person('Teodora Vasquez-Albescu'), person('Ottavio')],
    note: 'Vetrata a 1440p, fascia vetro sopra lo sfondo della scena.',
  },
  {
    file: 'scena-1080-pergamena', width: 1920, theme: 'pergamena',
    who: [ST, person('Bruno'), person('Lucrezia'), person('Ilario'), { ...person('Teodora Vasquez-Albescu'), name: 'Teodora Vasquez-Albescu di Montefeltro' }, person('Marta')],
    note: 'Pergamena a 1080p: la fascia chiara, i tracciati su un riquadro scuro per restare leggibili; nome lunghissimo che si rimpicciolisce (v4: «Rimpicciolisci» su tutti i temi nuovi). Il Narratore con la targhetta di sempre.',
  },
];

export function scenePages({ write }) {
  for (const s of SCENES) {
    const t = theme(s.theme);
    write(`${s.file}.html`, page(`Scena OBS ${s.width === 1920 ? '1080p' : '1440p'}: ${t.it} (${t.code})`, sceneHtml(s.theme, s.who, s.width), s.width));
  }
}
