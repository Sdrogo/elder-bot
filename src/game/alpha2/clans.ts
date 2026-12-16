// Clans and clan traits (Player Packet ch. 3). Names are game terms; `it` lines are our own summaries.
// Seven clans are still "in development" in Alpha 2.0 (no curse, frenzy or traits): they are listed
// but not selectable until the playtest completes them (Andrea, 2026-11-23).

import type { Discipline } from './disciplines.js';
import { need, type Prereq } from './prereq.js';

export const ALPHA2_CLANS = [
  'banuhaqim',
  'brujah',
  'gangrel',
  'giovanni',
  'lasombra',
  'malkavian',
  'ministry',
  'nosferatu',
  'ravnos',
  'salubri',
  'toreador',
  'tremere',
  'tzimisce',
  'ventrue',
  'caitiff',
] as const;
export type Alpha2Clan = (typeof ALPHA2_CLANS)[number];

export interface ClanInfo {
  name: string;
  it: string;
  /** The same summary in English, for a panel in English (#119, AC21). */
  en: string;
  /** Clan Disciplines; Tzimisce chooses its third one from `choice`. */
  disciplines: readonly Discipline[];
  choice?: readonly Discipline[];
  /** False while the packet marks the clan "in development". */
  complete: boolean;
  beast?: string;
  curse?: string;
  frenzy?: string;
}

export const CLAN_INFO: Record<Alpha2Clan, ClanInfo> = {
  banuhaqim: {
    name: 'Banu Haqim',
    it: 'Giudici e carnefici tra i vampiri.',
    en: 'Judges and executioners among vampires.',
    disciplines: ['bloodsorcery', 'celerity', 'obfuscate'],
    complete: false,
  },
  brujah: {
    name: 'Brujah',
    it: 'Ribelli e rivoluzionari dal sangue che ribolle.',
    en: 'Rebels and revolutionaries whose blood runs hot.',
    disciplines: ['celerity', 'potence', 'presence'],
    complete: true,
    beast: 'Anti-Authority',
    curse: 'Boiling Passion',
    frenzy: 'Rebellion',
  },
  gangrel: {
    name: 'Gangrel',
    it: 'Sopravvissuti solitari, più vicini alle bestie che agli uomini.',
    en: 'Lone survivors, closer to beasts than to people.',
    disciplines: ['animalism', 'celerity', 'fortitude'],
    complete: true,
    beast: 'Animalistic',
    curse: 'Embraced Beast',
    frenzy: 'Feral Impulses',
  },
  giovanni: {
    name: 'Giovanni',
    it: 'Ossessionati dalla morte e dai suoi segreti.',
    en: 'Obsessed with death and its secrets.',
    disciplines: ['auspex', 'necromancy', 'potence'],
    complete: false,
  },
  lasombra: {
    name: 'Lasombra',
    it: 'La mano nascosta nell’ombra che muove le pedine.',
    en: 'The hidden hand in the shadows that moves the pieces.',
    disciplines: ['dominate', 'oblivion', 'potence'],
    complete: true,
    beast: 'Punisher',
    curse: 'Shadow Presence',
    frenzy: 'Ruthlessness',
  },
  malkavian: {
    name: 'Malkavian',
    it: 'Menti che vedono oltre la realtà, unite in una rete di visioni.',
    en: 'Minds that see beyond reality, joined in a web of visions.',
    disciplines: ['auspex', 'dominate', 'obfuscate'],
    complete: false,
  },
  ministry: {
    name: 'Ministry',
    it: 'Liberatori e corruttori che predicano la scoperta di sé.',
    en: 'Liberators and corrupters who preach self-discovery.',
    disciplines: ['corruption', 'fortitude', 'obfuscate'],
    complete: true,
    beast: 'Enticer',
    curse: 'Sunlight Bane',
    frenzy: 'Transgression',
  },
  nosferatu: {
    name: 'Nosferatu',
    it: 'Il clan dei segreti e della furtività, dall’aspetto mostruoso.',
    en: 'The clan of secrets and stealth, monstrous to look at.',
    disciplines: ['animalism', 'obfuscate', 'potence'],
    complete: true,
    beast: 'Secretive',
    curse: 'External Beast',
    frenzy: 'Cryptophilia',
  },
  ravnos: {
    name: 'Ravnos',
    it: 'Viandanti e signori dei crocevia.',
    en: 'Wanderers and lords of the crossroads.',
    disciplines: ['obfuscate', 'presence', 'tellurgy'],
    complete: false,
  },
  salubri: {
    name: 'Salubri',
    it: 'Guaritori in cerca di redenzione e guerrieri in cerca di vendetta.',
    en: 'Healers seeking redemption and warriors seeking revenge.',
    disciplines: ['auspex', 'fortitude', 'obfuscate'],
    complete: false,
  },
  toreador: {
    name: 'Toreador',
    it: 'Artisti e esteti ossessionati dalla bellezza.',
    en: 'Artists and aesthetes obsessed with beauty.',
    disciplines: ['auspex', 'celerity', 'presence'],
    complete: true,
    beast: 'Idol',
    curse: 'Starved for Beauty',
    frenzy: 'Obsession',
  },
  tremere: {
    name: 'Tremere',
    it: 'Ex maghi la cui stregoneria ora è legata al sangue.',
    en: 'Former mages whose sorcery is now bound to blood.',
    disciplines: ['auspex', 'bloodsorcery', 'dominate'],
    complete: false,
  },
  tzimisce: {
    name: 'Tzimisce',
    it: 'Ossessionati dal possesso e dalla trasformazione della carne.',
    en: 'Obsessed with possession and with shaping flesh.',
    disciplines: ['animalism', 'dominate'],
    choice: ['tellurgy', 'vicissitude'],
    complete: true,
    beast: 'Possessive',
    curse: 'Grounded Slumber',
    frenzy: 'Covetousness',
  },
  ventrue: {
    name: 'Ventrue',
    it: 'Il sedicente Clan dei Re, da sempre vicino al potere.',
    en: 'The self-styled Clan of Kings, always close to power.',
    disciplines: ['dominate', 'fortitude', 'presence'],
    complete: true,
    beast: 'Superior',
    curse: 'Rarefied Palate',
    frenzy: 'Arrogance',
  },
  caitiff: {
    name: 'Caitiff',
    it: 'Senza clan: tre Discipline casuali, spesso disprezzati.',
    en: 'Clanless: three random Disciplines, often scorned.',
    disciplines: [],
    complete: false,
  },
};

/** The clan's Disciplines for a character, counting Tzimisce's chosen third one. */
export function clanDisciplines(clan: Alpha2Clan, choice?: Discipline): Discipline[] {
  const info = CLAN_INFO[clan];
  const extra = choice && info.choice?.includes(choice) ? [choice] : [];
  return [...info.disciplines, ...extra];
}

export interface ClanTrait {
  id: string;
  clan: Alpha2Clan;
  name: string;
  prereq: Prereq;
  it: string;
  /** The same summary in English, for a panel in English (#119, AC21). */
  en: string;
}

const N: Prereq['minTier'] = 'neonate';
const A: Prereq['minTier'] = 'ancilla';

/** Clan [traits]: five from Neonate and three from Ancilla for each complete clan. */
export const CLAN_TRAITS: readonly ClanTrait[] = [
  // Brujah
  {
    id: 'bloody-ballet',
    clan: 'brujah',
    name: 'Bloody Ballet',
    prereq: { minTier: N, dots: [need('celerity')] },
    it: 'Bonus all’attacco contro un bersaglio diverso dal turno prima.',
    en: 'A bonus to attack a different target than last turn.',
  },
  {
    id: 'inspired-defiance',
    clan: 'brujah',
    name: 'Inspired Defiance',
    prereq: { minTier: N },
    it: 'Bonus quando sfidi un’autorità o infrangi una regola.',
    en: 'A bonus when you defy an authority or break a rule.',
  },
  {
    id: 'might-of-the-ages',
    clan: 'brujah',
    name: 'Might of the Ages',
    prereq: { minTier: N, dots: [need('potence')] },
    it: 'Più danni con attacchi senz’armi o in mischia.',
    en: 'More damage with unarmed or melee attacks.',
  },
  {
    id: 'spark-of-rage',
    clan: 'brujah',
    name: 'Spark of Rage',
    prereq: { minTier: N, dots: [need('presence')] },
    it: 'Bonus per aizzare rabbia e violenza negli altri.',
    en: 'A bonus to stir up anger and violence in others.',
  },
  {
    id: 'wrestler',
    clan: 'brujah',
    name: 'Wrestler',
    prereq: { minTier: N, dots: [need('potence')] },
    it: 'Bonus nella lotta; schiacciare fa danni pieni.',
    en: 'A bonus to grapple; crushing deals full damage.',
  },
  {
    id: 'combat-reflexes',
    clan: 'brujah',
    name: 'Combat Reflexes',
    prereq: { minTier: A, dots: [need('celerity', 2)] },
    it: 'Bonus per evitare i colpi; ti rialzi senza perdere il movimento.',
    en: 'A bonus to dodge blows; you get up without losing your move.',
  },
  {
    id: 'living-weapon',
    clan: 'brujah',
    name: 'Living Weapon',
    prereq: { minTier: A, dots: [need('potence', 2)] },
    it: 'Usi chi stai lottando come un’arma pesante.',
    en: 'You use whoever you are grappling as a heavy weapon.',
  },
  {
    id: 'words-of-power',
    clan: 'brujah',
    name: 'Words of Power',
    prereq: { minTier: A, dots: [need('potence'), need('presence')] },
    it: 'Con un discorso dai bonus agli alleati per la scena.',
    en: 'A speech gives your allies a bonus for the scene.',
  },
  // Gangrel
  {
    id: 'animal-succor',
    clan: 'gangrel',
    name: 'Animal Succor',
    prereq: { minTier: N, dots: [need('animalism')] },
    it: 'Ricavi il doppio della Vitae dagli animali.',
    en: 'You get twice the Vitae from animals.',
  },
  {
    id: 'enduring-beasts',
    clan: 'gangrel',
    name: 'Enduring Beasts',
    prereq: { minTier: N, dots: [need('animalism'), need('fortitude')] },
    it: 'Gli animali che influenzi guadagnano Health.',
    en: 'Animals you influence gain Health.',
  },
  {
    id: 'feral-whispers-gangrel',
    clan: 'gangrel',
    name: 'Feral Whispers',
    prereq: { minTier: N, dots: [need('animalism')] },
    it: 'Parli con gli animali, che non ti temono.',
    en: 'You speak with animals, and they do not fear you.',
  },
  {
    id: 'safety-of-the-earth-gangrel',
    clan: 'gangrel',
    name: 'Safety of the Earth',
    prereq: { minTier: N },
    it: 'Ti fondi con la terra durante il riposo diurno.',
    en: 'You sink into the earth during the daytime rest.',
  },
  {
    id: 'urban-instincts',
    clan: 'gangrel',
    name: 'Urban Instincts',
    prereq: { minTier: N, dots: [need('celerity')] },
    it: 'Ti muovi più lontano nelle città che conosci.',
    en: 'You move farther in cities you know.',
  },
  {
    id: 'quick-and-tough',
    clan: 'gangrel',
    name: 'Quick and Tough',
    prereq: { minTier: A, dots: [need('celerity'), need('fortitude')] },
    it: 'Con Celerity attiva, i poteri di Fortitude sono azioni minori.',
    en: 'With Celerity active, Fortitude powers are minor actions.',
  },
  {
    id: 'surrounded-prey',
    clan: 'gangrel',
    name: 'Surrounded Prey',
    prereq: { minTier: A, dots: [need('animalism', 2)] },
    it: 'Bonus all’attacco con un animale alleato vicino.',
    en: 'A bonus to attack with an allied animal nearby.',
  },
  {
    id: 'swift-animals',
    clan: 'gangrel',
    name: 'Swift Animals',
    prereq: { minTier: A, dots: [need('celerity', 2)] },
    it: 'I tuoi animali ghoul diventano più rapidi.',
    en: 'Your ghoul animals become faster.',
  },
  // Lasombra
  {
    id: 'controlling-shadows',
    clan: 'lasombra',
    name: 'Controlling Shadows',
    prereq: { minTier: N, dots: [need('dominate')] },
    it: 'Bonus a Dominate su chi è nell’ombra.',
    en: 'A bonus to Dominate on whoever stands in shadow.',
  },
  {
    id: 'eyes-of-the-night',
    clan: 'lasombra',
    name: 'Eyes of the Night',
    prereq: { minTier: N, dots: [need('oblivion')] },
    it: 'Vedi nel buio naturale e nel tuo.',
    en: 'You see in natural darkness and in your own.',
  },
  {
    id: 'shroud-of-darkness',
    clan: 'lasombra',
    name: 'Shroud of Darkness',
    prereq: { minTier: N, dots: [need('oblivion')] },
    it: 'Bonus per nasconderti e spaventare i mortali.',
    en: 'A bonus to hide and to frighten mortals.',
  },
  {
    id: 'shadow-empowerment',
    clan: 'lasombra',
    name: 'Shadow Empowerment',
    prereq: { minTier: N, dots: [need('potence')] },
    it: 'Più danni a chi è nell’ombra.',
    en: 'More damage to whoever stands in shadow.',
  },
  {
    id: 'tenebrous-reach',
    clan: 'lasombra',
    name: 'Tenebrous Reach',
    prereq: { minTier: N, dots: [need('oblivion')] },
    it: 'Le ombre vicine compiono piccole azioni per te.',
    en: 'Nearby shadows carry out small actions for you.',
  },
  {
    id: 'night-blood',
    clan: 'lasombra',
    name: 'Night Blood',
    prereq: { minTier: A, dots: [need('oblivion', 2)] },
    it: 'I tuoi ghoul vedono al buio e intimidiscono meglio.',
    en: 'Your ghouls see in the dark and intimidate better.',
  },
  {
    id: 'oppressing-dominance',
    clan: 'lasombra',
    name: 'Oppressing Dominance',
    prereq: { minTier: A, dots: [need('dominate', 2)] },
    it: 'Chi esce dal tuo Dominate resta spossato.',
    en: 'Whoever comes out of your Dominate is left drained.',
  },
  {
    id: 'shadow-familiar',
    clan: 'lasombra',
    name: 'Shadow Familiar',
    prereq: { minTier: A },
    it: 'Stacchi un pezzo d’ombra che agisce da solo.',
    en: 'You tear off a piece of shadow that acts on its own.',
  },
  // Ministry
  {
    id: 'beguiling-words',
    clan: 'ministry',
    name: 'Beguiling Words',
    prereq: { minTier: N, dots: [need('corruption')] },
    it: 'Bonus per mentire e per smascherare chi nasconde qualcosa.',
    en: 'A bonus to lie and to unmask whoever hides something.',
  },
  {
    id: 'eyes-of-the-serpent',
    clan: 'ministry',
    name: 'Eyes of the Serpent',
    prereq: { minTier: N },
    it: 'Occhi da serpente che catturano lo sguardo dei mortali.',
    en: 'Serpent eyes that catch the gaze of mortals.',
  },
  {
    id: 'scaled-hide',
    clan: 'ministry',
    name: 'Scaled Hide',
    prereq: { minTier: N, dots: [need('fortitude')] },
    it: 'Squame che riducono i danni non baneful.',
    en: 'Scales that reduce non-baneful damage.',
  },
  {
    id: 'serpent-speech',
    clan: 'ministry',
    name: 'Serpent Speech',
    prereq: { minTier: N },
    it: 'Parli con serpenti e rettili.',
    en: 'You speak with snakes and reptiles.',
  },
  {
    id: 'serpents-speed',
    clan: 'ministry',
    name: 'Serpent’s Speed',
    prereq: { minTier: N },
    it: 'Le gambe diventano coda: ti muovi più lontano.',
    en: 'Your legs become a tail: you move farther.',
  },
  {
    id: 'blood-of-the-serpent',
    clan: 'ministry',
    name: 'Blood of the Serpent',
    prereq: { minTier: A, dots: [need('fortitude', 2)] },
    it: 'I tuoi ghoul resistono a veleni e poteri mentali e sociali.',
    en: 'Your ghouls resist poisons and mental and social powers.',
  },
  {
    id: 'divine-image',
    clan: 'ministry',
    name: 'Divine Image',
    prereq: { minTier: A, dots: [need('corruption', 2)] },
    it: 'Una volta per notte assumi una forma divina.',
    en: 'Once a night you take on a divine form.',
  },
  {
    id: 'heart-of-darkness',
    clan: 'ministry',
    name: 'Heart of Darkness',
    prereq: { minTier: A, dots: [need('fortitude', 3)] },
    it: 'Ti togli il cuore e lo custodisci in un vaso.',
    en: 'You take out your heart and keep it in a jar.',
  },
  // Nosferatu
  {
    id: 'feral-whispers-nosferatu',
    clan: 'nosferatu',
    name: 'Feral Whispers',
    prereq: { minTier: N, dots: [need('animalism')] },
    it: 'Parli con gli animali, che non ti temono.',
    en: 'You speak with animals, and they do not fear you.',
  },
  {
    id: 'ghost-in-the-machine',
    clan: 'nosferatu',
    name: 'Ghost in the Machine',
    prereq: { minTier: N, dots: [need('obfuscate')] },
    it: 'Obfuscate inganna anche i dispositivi elettronici.',
    en: 'Obfuscate fools electronic devices too.',
  },
  {
    id: 'lingering-obscurement',
    clan: 'nosferatu',
    name: 'Lingering Obscurement',
    prereq: { minTier: N, dots: [need('obfuscate')] },
    it: 'Mantieni Obfuscate anche andandotene.',
    en: 'You keep Obfuscate up even as you leave.',
  },
  {
    id: 'nose-for-secrets',
    clan: 'nosferatu',
    name: 'Nose for Secrets',
    prereq: { minTier: N },
    it: 'Bonus per scoprire segreti e ottenere confidenze.',
    en: 'A bonus to uncover secrets and win confidences.',
  },
  {
    id: 'strengthened-beasts',
    clan: 'nosferatu',
    name: 'Strengthened Beasts',
    prereq: { minTier: N, dots: [need('animalism'), need('potence')] },
    it: 'Gli animali che influenzi fanno più danni.',
    en: 'Animals you influence deal more damage.',
  },
  {
    id: 'obscured-power',
    clan: 'nosferatu',
    name: 'Obscured Power',
    prereq: { minTier: A, dots: [need('obfuscate'), need('potence')] },
    it: 'Chiudi Obfuscate per potenziare un potere di Potence.',
    en: 'You end Obfuscate to boost a Potence power.',
  },
  {
    id: 'shared-shadows',
    clan: 'nosferatu',
    name: 'Shared Shadows',
    prereq: { minTier: A, dots: [need('obfuscate', 2)] },
    it: 'Il tuo Obfuscate copre anche i tuoi animali.',
    en: 'Your Obfuscate covers your animals too.',
  },
  {
    id: 'watchful-blood',
    clan: 'nosferatu',
    name: 'Watchful Blood',
    prereq: { minTier: A },
    it: 'I tuoi ghoul hanno bonus a Subterfuge e Awareness.',
    en: 'Your ghouls get a bonus to Subterfuge and Awareness.',
  },
  // Toreador
  {
    id: 'addictive-kiss',
    clan: 'toreador',
    name: 'Addictive Kiss',
    prereq: { minTier: N },
    it: 'Il tuo morso dà piacere e dipendenza.',
    en: 'Your bite brings pleasure and addiction.',
  },
  {
    id: 'emotional-history',
    clan: 'toreador',
    name: 'Emotional History',
    prereq: { minTier: N, dots: [need('auspex')] },
    it: 'Percepisci le emozioni rimaste in un luogo.',
    en: 'You sense the emotions left behind in a place.',
  },
  {
    id: 'instinctive-insight',
    clan: 'toreador',
    name: 'Instinctive Insight',
    prereq: { minTier: N, dots: [need('celerity')] },
    it: 'In un conflitto sociale ritenti subito cambiando approccio.',
    en: 'In a social conflict you try again at once with another approach.',
  },
  {
    id: 'star-magnetism',
    clan: 'toreador',
    name: 'Star Magnetism',
    prereq: { minTier: N, dots: [need('presence')] },
    it: 'Presence funziona anche in diretta video.',
    en: 'Presence works over live video too.',
  },
  {
    id: 'throw-voice',
    clan: 'toreador',
    name: 'Throw Voice',
    prereq: { minTier: N, dots: [need('presence'), need('auspex')] },
    it: 'Proietti la voce e Presence da un altro punto.',
    en: 'You throw your voice and your Presence from another spot.',
  },
  {
    id: 'artists-blood',
    clan: 'toreador',
    name: 'Artist’s Blood',
    prereq: { minTier: A },
    it: 'I tuoi ghoul hanno bonus a Expression e Persuasion.',
    en: 'Your ghouls get a bonus to Expression and Persuasion.',
  },
  {
    id: 'entrancing-object',
    clan: 'toreador',
    name: 'Entrancing Object',
    prereq: { minTier: A, dots: [need('presence'), need('auspex')] },
    it: 'Infondi un potere di Presence in un oggetto.',
    en: 'You infuse a Presence power into an object.',
  },
  {
    id: 'powerful-presence',
    clan: 'toreador',
    name: 'Powerful Presence',
    prereq: { minTier: A, dots: [need('presence', 2)] },
    it: 'Presence arriva più lontano e su più bersagli.',
    en: 'Presence reaches farther and more targets.',
  },
  // Tzimisce
  {
    id: 'monstrous-mien',
    clan: 'tzimisce',
    name: 'Monstrous Mien',
    prereq: { minTier: N, dots: [need('vicissitude')] },
    it: 'Alcune modifiche di Vicissitude su di te diventano permanenti.',
    en: 'Some Vicissitude changes on you become permanent.',
  },
  {
    id: 'mutant-beasts',
    clan: 'tzimisce',
    name: 'Mutant Beasts',
    prereq: { minTier: N, dots: [need('animalism')] },
    it: 'Modifichi il corpo dei tuoi animali ghoul.',
    en: 'You reshape the bodies of your ghoul animals.',
  },
  {
    id: 'safety-of-the-earth-tzimisce',
    clan: 'tzimisce',
    name: 'Safety of the Earth',
    prereq: { minTier: N },
    it: 'Ti fondi con la terra durante il riposo diurno.',
    en: 'You sink into the earth during the daytime rest.',
  },
  {
    id: 'strength-of-dominion',
    clan: 'tzimisce',
    name: 'Strength of Dominion',
    prereq: { minTier: N, dots: [need('dominate')] },
    it: 'Bonus a influenzare gli altri nel tuo dominio.',
    en: 'A bonus to sway others in your domain.',
  },
  {
    id: 'whispering-land',
    clan: 'tzimisce',
    name: 'Whispering Land',
    prereq: { minTier: N, dots: [need('tellurgy')] },
    it: 'Bonus a Awareness e Investigation nel tuo dominio.',
    en: 'A bonus to Awareness and Investigation in your domain.',
  },
  {
    id: 'malleable-blood',
    clan: 'tzimisce',
    name: 'Malleable Blood',
    prereq: { minTier: A },
    it: 'I tuoi ghoul umani possono modificare il proprio corpo.',
    en: 'Your human ghouls can reshape their own bodies.',
  },
  {
    id: 'slippery-heart',
    clan: 'tzimisce',
    name: 'Slippery Heart',
    prereq: { minTier: A, dots: [need('vicissitude', 2)] },
    it: 'Il tuo cuore cambia posto ogni notte.',
    en: 'Your heart moves to a new place every night.',
  },
  {
    id: 'treacherous-domain',
    clan: 'tzimisce',
    name: 'Treacherous Domain',
    prereq: { minTier: A },
    it: 'Gli intrusi nel tuo dominio subiscono penalità.',
    en: 'Intruders in your domain take penalties.',
  },
  // Ventrue
  {
    id: 'court-instinct',
    clan: 'ventrue',
    name: 'Court Instinct',
    prereq: { minTier: N },
    it: 'Capisci al volo chi comanda in un gruppo.',
    en: 'You see at once who is in charge in a group.',
  },
  {
    id: 'obedience',
    clan: 'ventrue',
    name: 'Obedience',
    prereq: { minTier: N, dots: [need('dominate')] },
    it: 'Dominate con sguardo, tocco o voce, anche via dispositivi.',
    en: 'Dominate by gaze, touch or voice, even through devices.',
  },
  {
    id: 'rationalize',
    clan: 'ventrue',
    name: 'Rationalize',
    prereq: { minTier: N, dots: [need('dominate')] },
    it: 'Le vittime di Dominate credono di aver agito di loro volontà.',
    en: 'Victims of Dominate believe they acted of their own will.',
  },
  {
    id: 'rarefied-smell',
    clan: 'ventrue',
    name: 'Rarefied Smell',
    prereq: { minTier: N, curse: 'Rarefied Palate' },
    it: 'Fiuti i mortali adatti al tuo palato.',
    en: 'You can smell the mortals that suit your palate.',
  },
  {
    id: 'unwavering-devotion',
    clan: 'ventrue',
    name: 'Unwavering Devotion',
    prereq: {
      minTier: N,
      dots: [
        [
          { discipline: 'dominate', dots: 1 },
          { discipline: 'presence', dots: 1 },
        ],
      ],
    },
    it: 'Chi è sotto i tuoi poteri resiste a quelli altrui.',
    en: 'Whoever is under your powers resists other people’s.',
  },
  {
    id: 'commanding-leader',
    clan: 'ventrue',
    name: 'Commanding Leader',
    prereq: {
      minTier: A,
      dots: [
        need('fortitude'),
        [
          { discipline: 'dominate', dots: 1 },
          { discipline: 'presence', dots: 1 },
        ],
      ],
    },
    it: 'Estendi Fortitude agli alleati vicini.',
    en: 'You extend Fortitude to nearby allies.',
  },
  {
    id: 'impressive-physique',
    clan: 'ventrue',
    name: 'Impressive Physique',
    prereq: { minTier: A, dots: [need('fortitude'), need('presence')] },
    it: 'Chiudi Fortitude per potenziare un potere di Presence.',
    en: 'You end Fortitude to boost a Presence power.',
  },
  {
    id: 'obedient-blood',
    clan: 'ventrue',
    name: 'Obedient Blood',
    prereq: { minTier: A },
    it: 'Dominate e Presence costano meno sui tuoi ghoul umani.',
    en: 'Dominate and Presence cost less on your human ghouls.',
  },
];

export const CLAN_TRAITS_BY_ID: ReadonlyMap<string, ClanTrait> = new Map(
  CLAN_TRAITS.map((t) => [t.id, t]),
);

export function isAlpha2Clan(v: unknown): v is Alpha2Clan {
  return typeof v === 'string' && (ALPHA2_CLANS as readonly string[]).includes(v);
}
