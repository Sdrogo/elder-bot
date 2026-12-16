// The option boards: name, ornaments, textures (AC4-AC9), at 1080p scale unless said.
import { frame, lookOf, FONT_NAMES, ORNAMENTS, TEXTURES } from './lib.mjs';
import { ST, person } from './people.mjs';

const PAD = 14;
/** A frame on a canvas; `crop` shows only the top `crop` px (the band and the plate). */
export function canvas(look, who, w, cq = 19.2, { crop = 0, compact } = {}) {
  const W = w - 0.6 * cq;
  const cw = W - 1.1 * cq;
  const ch = (cw * 9) / 16;
  const h = Math.round(ch + 6 * cq + 0.6 * cq);
  const html = frame(look, who, { x: PAD, y: PAD, w, h }, cq, compact === undefined ? {} : { compact });
  const H = crop ? crop : h + 2 * PAD;
  return `<div class="canvas" style="width:${w + 2 * PAD}px;height:${H}px">${html}</div>`;
}
const cell = (title, note, body, extra = '') =>
  `<figure class="cell"${extra}><figcaption><b>${title}</b>${note ? ` <span class="quiet">${note}</span>` : ''}</figcaption>${body}</figure>`;
const section = (id, title, intro, cols, cells) =>
  `<section class="group" id="${id}"><div class="group-head"><h2>${title}</h2><p>${intro}</p></div><div class="cells" style="grid-template-columns:${cols}">${cells}</div></section>`;
const CSS = `.cells{display:grid;gap:18px 20px;align-items:start}
.cell{margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 10px 12px}
.cell figcaption{margin:0 0 8px;font-size:14px}
.cell .canvas{border-radius:6px}
.cell .note{font-size:13px;color:var(--quiet);margin-top:8px}
.cell .note.warn{color:var(--warn)}
code{font-size:13px;color:#e8d9a8}`;

export function optionPages({ obsPage, write }) {
  const cq = 19.2;
  const L = person('Lucrezia');
  const T = person('Teodora Vasquez-Albescu');
  const M = person('Marta');

  /* ---------- Nome ---------- */
  const fonts = FONT_NAMES.map(([id, nm], i) =>
    cell(`${nm}`, `<code>nameFont: '${id}'</code>${i === 0 ? ' · oggi, il valore di partenza' : ''}`, canvas(lookOf('passe', { nameFont: id }), L, 560, cq, { crop: 120 })),
  ).join('');
  const sizes = [1, 2, 3, 4, 5]
    .map((n) => cell(`Grandezza ${n}`, `<code>nameSize: ${n}</code>${n === 3 ? ' · oggi' : ''}`, canvas(lookOf('corte', { nameSize: n }), L, 560, cq, { crop: 120 })))
    .join('');
  const plates = [
    ['name', 'Solo il nome', ''],
    ['clan', 'Nome e clan', '· oggi, il valore di partenza'],
    ['player', 'Nome e giocatore', '· il nome che Discord mostra su quel server'],
  ]
    .map(([v, t, n]) => cell(t, `<code>plate: '${v}'</code> ${n}`, canvas(lookOf('industriale', { plate: v }), L, 560, cq, { crop: 120 })))
    .join('');
  const ac6 =
    cell('Nome e giocatore, giocatore non noto', 'AC6: Discord non risponde', canvas(lookOf('industriale', { plate: 'player' }), M, 560, cq, { crop: 120 }) + '<p class="note">Marta ha solo il nome: niente «—», niente «Sconosciuto», niente spazio vuoto.</p>') +
    cell('Il Narratore, nome e giocatore', 'il suo nome Discord', canvas(lookOf('industriale', { plate: 'player' }), ST, 560, cq, { crop: 120 }) + '<p class="note">Deciso (v4): per il Narratore «giocatore» è il suo nome su Discord; «clan» resta la setta, come oggi.</p>');
  const longOne = { ...T, name: 'Teodora Vasquez-Albescu di Montefeltro' };
  const longs =
    [
      ['fit', 'Rimpicciolisci', 'fino al 70%, poi i puntini', 'Sopra (3 colonne): il clan si accorcia per primo, poi il nome scende al 70% e finisce coi puntini. Sotto (Griglia a 4): il clan ha già ceduto tutto il suo spazio.'],
      ['wrap', 'Va a capo', 'due righe a 0,98 cqw, poi i puntini', 'Sopra: a 0,98 cqw il nome ci sta in una riga, quindi resta su una. Sotto (Griglia a 4): due righe, il clan ha ceduto il suo spazio.'],
      ['cut', 'Taglia', 'i puntini, come oggi', 'Come oggi: il clan cede per primo, poi i puntini.'],
    ]
      .map(([v, t, n, note]) =>
        cell(`${t}`, `<code>longName: '${v}'</code> · ${n}`, canvas(lookOf('gotico', { longName: v, name: 'left', symbol: 'plate' }), longOne, 560, cq, { crop: 120 }) + '<div style="height:6px"></div>' + canvas(lookOf('gotico', { longName: v, name: 'left', symbol: 'plate' }), longOne, 420, cq, { crop: 110 }) + `<p class="note">${note}</p>`),
      )
      .join('') +
    cell('Va a capo, due righe a 1080p', 'Occulto con «Va a capo» scelto in Personalizza, nome al centro', canvas(lookOf('occulto', { longName: 'wrap' }), longOne, 560, cq, { crop: 125 }) + '<p class="note">Con il nome al centro lo spazio è più stretto: il nome va davvero su due righe da 0,98 cqw, dentro la fascia alta. Il clan, a destra, ha ceduto per primo.</p>') +
    cell('Lo stesso nome, «Rimpicciolisci»', 'Occulto com’è (v4: tutti i temi nuovi partono da «Rimpicciolisci»)', canvas(lookOf('occulto'), longOne, 560, cq, { crop: 125 }) + '<p class="note">Una riga al 70%, poi i puntini.</p>');
  const scale =
    cell('1080p', 'Cinzel, grandezza 4', canvas(lookOf('camarilla', { nameSize: 4 }), L, 560, 19.2, { crop: 120 })) +
    cell('1440p', 'stesso tema: tutto cresce con la scena (1 cqw = 25,6 px)', canvas(lookOf('camarilla', { nameSize: 4 }), L, 747, 25.6, { crop: 156 }));
  write(
    'opzioni-nome.html',
    obsPage(
      'Opzioni del nome: font, grandezza, targhetta, nome lungo',
      '<p class="quiet">AC4, AC5, AC6. Ogni riquadro è la parte alta di una cornice vera a 1080p. Un font si vede uguale nell’anteprima del pannello e su <code>/overlay/scena</code>: sono gli stessi 7 font, caricati dalla scena e dalla pagina Scena OBS.</p>',
      section('n-font', 'Font del nome', 'I 7 font che la scena carica già. Il primo è quello di oggi (<code>--display</code>).', 'repeat(3,600px)', fonts) +
        section('n-size', 'Grandezza del nome', '5 passi; il 3 è quello di oggi (1,45 cqw). Il 5 sta ancora nella fascia alta.', 'repeat(3,600px)', sizes) +
        section('n-plate', 'Cosa dice la targhetta', 'Tema Industriale. Il nome del giocatore compare solo se il Narratore lo sceglie (P-09).', 'repeat(3,600px)', plates + ac6) +
        section('n-long', 'Nome lungo', 'Un nome non esce mai dalla cornice. L’ordine: (1) il clan (o il giocatore) cede per primo, si accorcia coi puntini e può sparire, come oggi; (2) poi il nome si rimpicciolisce o va a capo; (3) poi i puntini. Nome di 38 lettere (il massimo è 40). Deciso (v4): «Rimpicciolisci» per tutti i 12 temi nuovi; i temi di oggi e quelli salvati restano su «Taglia».', 'repeat(3,600px)', longs) +
        section('n-scale', 'Stesso font a 1080p e 1440p', 'AC4: la grandezza è in cqw, quindi la proporzione non cambia.', '600px 790px', scale),
      { extraCss: CSS },
    ),
  );

  /* ---------- Ornamenti ---------- */
  const B = person('Bruno');
  const orns = ORNAMENTS.map(([id, it, en]) => {
    const look = lookOf('passe', { ornament: id, colorFrom: 'clan', accent: 'gradient' });
    return cell(`${it}`, `<span class="quiet">${en}</span> · <code>${id}</code>${id === 'theme' ? ' (Passe-partout non ne ha: nessuno)' : ''}`, canvas(look, B, 560, cq, { crop: 150 }));
  }).join('');
  const ornSizes = [1, 2, 3, 4, 5]
    .map((n) => cell(`Grandezza ${n}`, `<code>ornamentSize: ${n}</code>${n === 3 ? ' · di partenza' : ''}`, canvas(lookOf('corte', { ornamentSize: n }), L, 560, cq, { crop: 150 })))
    .join('');
  const shapes = [
    ['round', 2, 'Tondi, 2'],
    ['round', 9, 'Tondi, 9'],
    ['chamfer', 6, 'Smussati, 6'],
    ['notch', 7, 'Rientranti, 7'],
    ['square', 0, 'Netti'],
    ['chamfer', 10, 'Smussati, 10'],
  ]
    .map(([c, r, t]) => cell(t, 'Acanto', canvas(lookOf('barocco', { corners: c, radius: r }), L, 560, cq, { crop: 150 })))
    .join('');
  const accent = [
    ['Brujah', person('Bruno'), 'clan', 'solid'],
    ['Ventrue', person('Ottavio'), 'clan', 'solid'],
    ['Malkavian', { ...person('Selin'), clan: 'malkavian', hue: '#6f9c3d' }, 'clan', 'gradient'],
  ]
    .map(([t, who, from, acc]) => cell(`${t}`, 'Artigli, colore del clan', canvas(lookOf('bestiale', { colorFrom: from, accent: acc }), who, 560, cq, { crop: 150 })))
    .join('');
  write(
    'opzioni-ornamenti.html',
    obsPage(
      'Ornamenti agli angoli',
      '<p class="quiet">AC7 e AC9. Si scelgono a parte dal tema: «Nessuno», «Del tema» e 14 disegni. Ogni ornamento è SVG nella stessa cornice di oggi: segue il colore d’accento (anche il gradiente), si specchia sui 4 angoli, rientra oltre l’angolo smussato o tondo, si rimpicciolisce sulle cornici piccole e non supera mai la fascia alta. La targhetta si sposta per non coprirlo. Qui sopra Passe-partout con l’accento del clan (Brujah) e gradiente.</p>',
      section('o-all', 'Gli ornamenti', 'Parte alta della cornice; in basso lo stesso disegno, capovolto.', 'repeat(3,600px)', orns) +
        section('o-size', 'Grandezza', 'Alloro sul tema Corte. 5 passi, come il ritratto.', 'repeat(3,600px)', ornSizes) +
        section('o-shape', 'Si adatta agli angoli', 'Lo stesso Acanto con angoli e raggio diversi.', 'repeat(3,600px)', shapes) +
        section('o-accent', 'Segue il colore d’accento', 'Bestiale prende il colore del clan: gli artigli lo seguono.', 'repeat(3,600px)', accent) +
        section(
          'o-sizes',
          'Cornice singola e cornici piccole',
          'A sinistra la cornice singola (<code>/overlay/frame?pg=…</code>, a tutta pagina); a destra 4 cornici del layout Griglia a 4 colonne (sotto i 540 px diventano «compact»: ornamenti al 75%).',
          '900px 900px',
          cell('Cornice singola', 'Gotico', canvas(lookOf('gotico'), person('Corvo'), 840, cq)) +
            cell('Griglia piccola', 'Gotico, 4 colonne', `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px">${['Bruno', 'Lucrezia', 'Ilario', 'Marta'].map((n) => canvas(lookOf('gotico'), person(n), 400, cq)).join('')}</div>`),
        ),
      { extraCss: CSS },
    ),
  );

  /* ---------- Trame ---------- */
  const rows = TEXTURES.map(([id, it, en]) =>
    cell(`${it} <span class="quiet">· ${en}</span>`, `<code>texture: '${id}'</code>${id === 'none' ? ' · di partenza' : ''}`,
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${canvas(lookOf('passe', { texture: id, colorFrom: 'clan' }), B, 416, cq)}${canvas(lookOf('passe', { texture: id, band: 'glass', colorFrom: 'clan' }), B, 416, cq)}</div><p class="note">A sinistra fascia «Piena», a destra «Vetro» (la trama al 60%).</p>`),
  ).join('');
  const tint = [
    ['#c0262d', 'Rosso'],
    ['#3d63b0', 'Blu'],
    ['#c9a45c', 'Oro'],
  ]
    .map(([c, t]) => cell(`Damasco, accento ${t}`, '', canvas(lookOf('corte', { colors: [c], accent: 'solid', texture: 'damask' }), L, 560, cq, { crop: 150 })))
    .join('');
  const shapesT = [
    ['chamfer', 8, 'stone', 'Pietra, smussati 8'],
    ['notch', 6, 'leather', 'Cuoio, rientranti 6 (cuciture)'],
    ['square', 0, 'metal', 'Metallo, netti'],
  ]
    .map(([c, r, tx, t]) => cell(t, '', canvas(lookOf('passe', { corners: c, radius: r, texture: tx, colorFrom: 'clan' }), L, 560, cq)))
    .join('');
  const none =
    cell('Filo con Archi', 'fascia «Nessuna», trama Cuoio salvata', canvas(lookOf('filo', { texture: 'leather', ornament: 'arch' }), L, 560, cq) + '<p class="note warn">Senza fascia la trama non c’è (AC8): nella scheda Cornici la sua scelta lascia il posto a una nota, il valore salvato resta e torna con una fascia. Gli ornamenti invece restano (AC7): v4, stanno agli angoli esterni della cornice (dove sarebbe la fascia), tutti e quattro, così ritratto e medaglione ne coprono quanto con la fascia; l’etichetta del nome e il riquadro dei tracciati si spostano per non coprirli.</p>') +
    cell('Gotico senza fascia', 'i suoi archi agli angoli esterni', canvas(lookOf('gotico', { band: 'none' }), person('Corvo'), 560, cq) + '<p class="note">Lo stesso tema con Fascia «Nessuna»: niente pietra, gli archi restano.</p>');
  const side = TEXTURES.filter(([id]) => id !== 'none')
    .map(([id, it]) => cell(`${it}`, `<code>${id}</code> · piena e vetro`, `<div style="display:grid;gap:6px">${canvas(lookOf('passe', { texture: id, colorFrom: 'clan' }), B, 472, cq, { compact: true })}${canvas(lookOf('passe', { texture: id, band: 'glass', colorFrom: 'clan' }), B, 472, cq, { compact: true })}</div>`))
    .join('');
  write(
    'opzioni-trame.html',
    obsPage(
      'Trame della fascia',
      '<p class="quiet">AC8 e AC9. 6 trame più «Nessuna». Ognuna è un <code>&lt;pattern&gt;</code> SVG fatto di poche forme, dentro lo stesso SVG della fascia: niente immagini, niente filtri, niente servizi esterni, e la CSP di <code>/overlay</code> (<code>img-src \'self\'</code>) non cambia. La trama riempie la stessa forma della fascia, quindi segue angoli e raggio; prende una velatura del colore d’accento (il Damasco è disegnato proprio nell’accento). Il Cuoio porta le sue cuciture.</p>',
      section('t-all', 'Le trame, su fascia piena e vetro', 'Passe-partout, Brujah. Cornici della Griglia a 4 (compact).', 'repeat(2,920px)', rows) +
        section('t-tint', 'Segue il colore d’accento', 'Corte con il Damasco e tre accenti diversi.', 'repeat(3,600px)', tint) +
        section('t-shape', 'Segue angoli e raggio', '', 'repeat(3,600px)', shapesT) +
        section('t-side', 'Le 6 trame affiancate, Griglia a 4', 'Cornici «compact» a 1080p, larghe come nella Griglia a 4 (480 px), sopra fascia piena, sotto vetro al 60%. Sulle cornici piccole Pietra e Grana hanno un po’ più di contrasto, per non confondersi col Cuoio (che ha le cuciture). La Pergamena è fatta per le fasce chiare (Pergamena, A3): su una fascia scura è una carta vecchia, con fibre e bordo consumato.', 'repeat(3,520px)', side) +
        section('t-none', 'Senza fascia', '', 'repeat(2,600px)', none),
      { extraCss: CSS },
    ),
  );
}
