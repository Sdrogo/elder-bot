// Sample people for the mockups (the dev panel's names, plus a few more).
import { CLANS } from './lib.mjs';

const hue = (clan) => CLANS[clan][1];
export const ST = { name: 'Storyteller', st: true, sect: 'Camarilla', clan: 'caitiff', hue: '#c9a45c', player: 'Dev Narratore', cam: 'on' };
export const PEOPLE = [
  { name: 'Bruno', clan: 'brujah', hue: hue('brujah'), player: 'Andrea', cam: 'on', trackers: { h: [6, 8], w: [4, 5], v: [7, 10], hu: 2, m: 6 } },
  { name: 'Lucrezia', clan: 'toreador', hue: hue('toreador'), player: 'Giulia', cam: 'on', trackers: { h: [8, 8], w: [5, 5], v: [10, 10], hu: 1, m: 7 } },
  { name: 'Ilario', clan: 'nosferatu', hue: hue('nosferatu'), player: 'Marco', cam: 'off', trackers: { h: [5, 7], w: [3, 6], v: [6, 10], hu: 3, m: 5 } },
  { name: 'Teodora Vasquez-Albescu', clan: 'tremere', hue: hue('tremere'), player: 'Sara', cam: 'on', trackers: { h: [7, 7], w: [6, 6], v: [9, 10], hu: 1, m: 6 } },
  { name: 'Marta', clan: 'gangrel', hue: hue('gangrel'), player: null, cam: 'on', trackers: { h: [9, 9], w: [4, 4], v: [8, 10], hu: 2, m: 8 } },
  { name: 'Ottavio', clan: 'ventrue', hue: hue('ventrue'), player: 'Luca', cam: 'on', trackers: { h: [7, 8], w: [5, 6], v: [10, 10], hu: 0, m: 7 } },
  { name: 'Selin', clan: 'banuhaqim', hue: hue('banuhaqim'), player: 'Elif', cam: 'off', trackers: { h: [8, 8], w: [5, 5], v: [6, 10], hu: 3, m: 6 } },
  { name: 'Corvo', clan: 'lasombra', hue: hue('lasombra'), player: 'Pietro', cam: 'on', trackers: { h: [6, 7], w: [5, 5], v: [8, 10], hu: 2, m: 5 } },
];
export const person = (name) => PEOPLE.find((p) => p.name === name);
