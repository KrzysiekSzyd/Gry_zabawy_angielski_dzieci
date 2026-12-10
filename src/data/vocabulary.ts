import {
  BoardNodeKind,
  CarOption,
  EnglishLevel,
  QuizQuestion,
  SpiderWebQuestion,
  WordItem,
} from '../types/game';

export const CAR_OPTIONS: CarOption[] = [
  {
    id: 'buggy',
    namePl: 'Leśny Łazik',
    nameEn: 'Forest Buggy',
    colorHex: '#10b981',
    accentHex: '#fef08a',
    emoji: '🚙',
    taglinePl: 'Świetna przyczepność w górkach',
    maxSpeed: 0.44,
    jumpPower: 10.6,
    suspensionStiffness: 0.30,
  },
  {
    id: 'fox',
    namePl: 'Turbo Lis',
    nameEn: 'Turbo Fox',
    colorHex: '#f97316',
    accentHex: '#fed7aa',
    emoji: '🏎️',
    taglinePl: 'Najszybszy na prostej i rampach!',
    maxSpeed: 0.50,
    jumpPower: 10.2,
    suspensionStiffness: 0.34,
  },
  {
    id: 'thunder',
    namePl: 'Błękitny Grom',
    nameEn: 'Blue Thunder',
    colorHex: '#3b82f6',
    accentHex: '#bae6fd',
    emoji: '🚐',
    taglinePl: 'Sprężysty skok nad przeszkodami!',
    maxSpeed: 0.42,
    jumpPower: 11.8,
    suspensionStiffness: 0.26,
  },
];

// Części auta do Etapu 1 (Faza 1: 5 opisowych pytań przed wyborem auta)
export const CAR_PARTS_POOL: WordItem[] = [
  {
    id: 'car_wheels',
    en: 'wheels',
    pl: 'koła',
    emoji: '🛞',
    category: 'car_parts',
    level: 1,
    descriptionPl: 'Są okrągłe, czarne i kręcą się, żeby auto mogło jechać po drodze!',
  },
  {
    id: 'car_door',
    en: 'door',
    pl: 'drzwi',
    emoji: '🚪',
    category: 'car_parts',
    level: 1,
    descriptionPl: 'Otwierasz je, żeby wsiąść do środka samochodu.',
  },
  {
    id: 'car_window',
    en: 'window',
    pl: 'okno',
    emoji: '🪟',
    category: 'car_parts',
    level: 1,
    descriptionPl: 'Przez tę szybę kierowca i pasażerowie patrzą na las.',
  },
  {
    id: 'car_lights',
    en: 'lights',
    pl: 'światła',
    emoji: '💡',
    category: 'car_parts',
    level: 1,
    descriptionPl: 'Świecą z przodu auta, kiedy robi się ciemno w lesie!',
  },
  {
    id: 'car_roof',
    en: 'roof',
    pl: 'dach',
    emoji: '⛺',
    category: 'car_parts',
    level: 2,
    descriptionPl: 'Jest na samej górze samochodu i chroni przed deszczem.',
  },
  {
    id: 'car_steering_wheel',
    en: 'steering wheel',
    pl: 'kierownica',
    emoji: '🎡',
    category: 'car_parts',
    level: 2,
    descriptionPl: 'Trzymasz ją w rękach, żeby skręcać w lewo i w prawo.',
  },
  {
    id: 'car_horn',
    en: 'horn',
    pl: 'klakson',
    emoji: '📯',
    category: 'car_parts',
    level: 2,
    descriptionPl: 'Robi głośne „BEEP! BEEP!”, kiedy ostrzegasz przed przeszkodą.',
  },
];

// Baza słówek zgodna z zakresem Tiger & Friends 1–3
export const VOCABULARY_POOL: WordItem[] = [
  // Kolory (Poziom 1)
  { id: 'col_red', en: 'red', pl: 'czerwony', emoji: '🔴', category: 'colors', level: 1 },
  { id: 'col_blue', en: 'blue', pl: 'niebieski', emoji: '🔵', category: 'colors', level: 1 },
  { id: 'col_green', en: 'green', pl: 'zielony', emoji: '🟢', category: 'colors', level: 1 },
  { id: 'col_yellow', en: 'yellow', pl: 'żółty', emoji: '🟡', category: 'colors', level: 1 },
  { id: 'col_orange', en: 'orange', pl: 'pomarańczowy', emoji: '🟠', category: 'colors', level: 1 },
  { id: 'col_purple', en: 'purple', pl: 'fioletowy', emoji: '🟣', category: 'colors', level: 2 },

  // Liczby (Poziom 1-2)
  { id: 'num_three', en: 'three', pl: 'trzy', emoji: '3️⃣', category: 'numbers', level: 1 },
  { id: 'num_five', en: 'five', pl: 'pięć', emoji: '5️⃣', category: 'numbers', level: 1 },
  { id: 'num_eight', en: 'eight', pl: 'osiem', emoji: '8️⃣', category: 'numbers', level: 1 },
  { id: 'num_ten', en: 'ten', pl: 'dziesięć', emoji: '🔟', category: 'numbers', level: 1 },
  { id: 'num_twelve', en: 'twelve', pl: 'dwanaście', emoji: '🕛', category: 'numbers', level: 2 },
  { id: 'num_fifteen', en: 'fifteen', pl: 'piętnaście', emoji: '1️⃣5️⃣', category: 'numbers', level: 3 },

  // Zwierzęta (Tiger 1 & 2)
  { id: 'ani_cat', en: 'cat', pl: 'kot', emoji: '🐱', category: 'animals', level: 1 },
  { id: 'ani_dog', en: 'dog', pl: 'pies', emoji: '🐶', category: 'animals', level: 1 },
  { id: 'ani_frog', en: 'frog', pl: 'żaba', emoji: '🐸', category: 'animals', level: 1 },
  { id: 'ani_rabbit', en: 'rabbit', pl: 'królik', emoji: '🐰', category: 'animals', level: 2 },
  { id: 'ani_hamster', en: 'hamster', pl: 'chomik', emoji: '🐹', category: 'animals', level: 2 },
  { id: 'ani_parrot', en: 'parrot', pl: 'papuga', emoji: '🦜', category: 'animals', level: 2 },
  { id: 'ani_spider', en: 'spider', pl: 'pająk', emoji: '🕷️', category: 'animals', level: 2 },

  // Ubrania (Tiger 2 - łączy się z awatarem!)
  { id: 'clo_hat', en: 'hat', pl: 'czapka', emoji: '🧢', category: 'clothes', level: 1 },
  { id: 'clo_shoes', en: 'shoes', pl: 'buty', emoji: '👟', category: 'clothes', level: 1 },
  { id: 'clo_tshirt', en: 'T-shirt', pl: 'koszulka', emoji: '👕', category: 'clothes', level: 2 },
  { id: 'clo_jacket', en: 'jacket', pl: 'kurtka', emoji: '🧥', category: 'clothes', level: 2 },
  { id: 'clo_glasses', en: 'glasses', pl: 'okulary', emoji: '👓', category: 'clothes', level: 2 },
  { id: 'clo_scarf', en: 'scarf', pl: 'szalik', emoji: '🧣', category: 'clothes', level: 3 },

  // Jedzenie (Tiger 1 & 2)
  { id: 'foo_apple', en: 'apple', pl: 'jabłko', emoji: '🍎', category: 'food', level: 1 },
  { id: 'foo_banana', en: 'banana', pl: 'banan', emoji: '🍌', category: 'food', level: 1 },
  { id: 'foo_cheese', en: 'cheese', pl: 'ser', emoji: '🧀', category: 'food', level: 2 },
  { id: 'foo_carrot', en: 'carrot', pl: 'marchewka', emoji: '🥕', category: 'food', level: 2 },
  { id: 'foo_cake', en: 'cake', pl: 'ciasto', emoji: '🍰', category: 'food', level: 2 },

  // Dom i przyimki (Tiger 2 & 3)
  { id: 'hou_bed', en: 'bed', pl: 'łóżko', emoji: '🛏️', category: 'house', level: 2 },
  { id: 'hou_table', en: 'table', pl: 'stół', emoji: '🪑', category: 'house', level: 2 },
  { id: 'hou_kitchen', en: 'kitchen', pl: 'kuchnia', emoji: '🍳', category: 'house', level: 3 },
  { id: 'hou_bedroom', en: 'bedroom', pl: 'sypialnia', emoji: '🛌', category: 'house', level: 3 },

  // Przyroda i las (Tiger 1–3, idealne do Etapu 2: Angielska Pajęczyna)
  { id: 'nat_tree', en: 'tree', pl: 'drzewo', emoji: '🌳', category: 'nature', level: 1 },
  { id: 'nat_sun', en: 'sun', pl: 'słońce', emoji: '☀️', category: 'nature', level: 1 },
  { id: 'nat_bird', en: 'bird', pl: 'ptak', emoji: '🐦', category: 'nature', level: 1 },
  { id: 'nat_forest', en: 'forest', pl: 'las', emoji: '🌲', category: 'nature', level: 2 },
  { id: 'nat_river', en: 'river', pl: 'rzeka', emoji: '🏞️', category: 'nature', level: 2 },
  { id: 'nat_rain', en: 'rain', pl: 'deszcz', emoji: '🌧️', category: 'nature', level: 2 },
  { id: 'nat_bear', en: 'bear', pl: 'niedźwiedź', emoji: '🐻', category: 'nature', level: 2 },
  { id: 'nat_fox', en: 'fox', pl: 'lis', emoji: '🦊', category: 'nature', level: 2 },
  { id: 'nat_bridge', en: 'bridge', pl: 'most', emoji: '🌉', category: 'nature', level: 3 },
  { id: 'nat_owl', en: 'owl', pl: 'sowa', emoji: '🦉', category: 'nature', level: 3 },

  // Czynności na dworze (Tiger 1–3)
  { id: 'act_jump', en: 'jump', pl: 'skakać', emoji: '🦘', category: 'actions', level: 1 },
  { id: 'act_run', en: 'run', pl: 'biegać', emoji: '🏃', category: 'actions', level: 1 },
  { id: 'act_swim', en: 'swim', pl: 'pływać', emoji: '🏊', category: 'actions', level: 2 },
  { id: 'act_climb', en: 'climb', pl: 'wspinać się', emoji: '🧗', category: 'actions', level: 2 },
];

export interface SentenceQuestionDef {
  id: string;
  wordId: string;
  level: EnglishLevel;
  emoji: string;
  promptPl: string;
  sentenceBefore: string;
  sentenceAfter: string;
  answer: string;
  distractors: [string, string, string];
  audioText: string;
  hintPl: string;
}

export const SENTENCE_QUESTIONS_POOL: SentenceQuestionDef[] = [
  // Poziom 1 (8 zdań)
  {
    id: 'sent_l1_cat',
    wordId: 'ani_cat',
    level: 1,
    emoji: '🐱',
    promptPl: 'Uzupełnij zdanie patrząc na obrazek:',
    sentenceBefore: 'I have got a cute',
    sentenceAfter: '.',
    answer: 'cat',
    distractors: ['dog', 'frog', 'hat'],
    audioText: 'I have got a cute cat.',
    hintPl: 'Cute oznacza słodki, a na obrazku jest kot (cat).',
  },
  {
    id: 'sent_l1_frog',
    wordId: 'ani_frog',
    level: 1,
    emoji: '🐸',
    promptPl: 'Uzupełnij zdanie odpowiednim kolorem:',
    sentenceBefore: 'The frog is',
    sentenceAfter: '.',
    answer: 'green',
    distractors: ['red', 'blue', 'yellow'],
    audioText: 'The frog is green.',
    hintPl: 'Żaba na obrazku jest zielona — green.',
  },
  {
    id: 'sent_l1_apple',
    wordId: 'foo_apple',
    level: 1,
    emoji: '🍎',
    promptPl: 'Wstaw brakujące słowo w zdaniu:',
    sentenceBefore: 'I like eating a red',
    sentenceAfter: '.',
    answer: 'apple',
    distractors: ['banana', 'cake', 'door'],
    audioText: 'I like eating a red apple.',
    hintPl: 'Czerwony owoc na obrazku to jabłko (apple).',
  },
  {
    id: 'sent_l1_hat',
    wordId: 'clo_hat',
    level: 1,
    emoji: '🧢',
    promptPl: 'Uzupełnij zdanie o ubraniu:',
    sentenceBefore: 'Put on your blue',
    sentenceAfter: '!',
    answer: 'hat',
    distractors: ['shoes', 'dog', 'table'],
    audioText: 'Put on your blue hat!',
    hintPl: 'Put on znaczy załóż — na obrazku jest niebieska czapka (hat).',
  },
  {
    id: 'sent_l1_three',
    wordId: 'num_three',
    level: 1,
    emoji: '3️⃣',
    promptPl: 'Wpisz w lukę poprawną liczbę po angielsku:',
    sentenceBefore: 'I can see',
    sentenceAfter: 'yellow stars.',
    answer: 'three',
    distractors: ['five', 'eight', 'ten'],
    audioText: 'I can see three yellow stars.',
    hintPl: 'Liczba 3 po angielsku to three.',
  },
  {
    id: 'sent_l1_wheels',
    wordId: 'car_wheels',
    level: 1,
    emoji: '🛞',
    promptPl: 'Uzupełnij zdanie o samochodzie:',
    sentenceBefore: 'A car has got four round',
    sentenceAfter: '.',
    answer: 'wheels',
    distractors: ['doors', 'windows', 'lights'],
    audioText: 'A car has got four round wheels.',
    hintPl: 'Auto ma cztery okrągłe koła (wheels).',
  },
  {
    id: 'sent_l1_banana',
    wordId: 'foo_banana',
    level: 1,
    emoji: '🍌',
    promptPl: 'Uzupełnij kolor owocu:',
    sentenceBefore: 'The banana is',
    sentenceAfter: '.',
    answer: 'yellow',
    distractors: ['purple', 'blue', 'green'],
    audioText: 'The banana is yellow.',
    hintPl: 'Banan jest żółty — yellow.',
  },
  {
    id: 'sent_l1_dog',
    wordId: 'ani_dog',
    level: 1,
    emoji: '🐶',
    promptPl: 'Wybierz brakujące słowo:',
    sentenceBefore: 'My friendly',
    sentenceAfter: 'likes to play.',
    answer: 'dog',
    distractors: ['cat', 'rabbit', 'carrot'],
    audioText: 'My friendly dog likes to play.',
    hintPl: 'Na obrazku jest piesek — dog.',
  },

  // Poziom 2 (8 zdań)
  {
    id: 'sent_l2_on_table',
    wordId: 'hou_table',
    level: 2,
    emoji: '🍎',
    promptPl: 'Uzupełnij przyimek miejsca (na czym leży jabłko?):',
    sentenceBefore: 'The apple is',
    sentenceAfter: 'the table.',
    answer: 'on',
    distractors: ['under', 'in', 'behind'],
    audioText: 'The apple is on the table.',
    hintPl: 'Kiedy coś leży NA stole, używamy słowa „on”.',
  },
  {
    id: 'sent_l2_under_bed',
    wordId: 'hou_bed',
    level: 2,
    emoji: '🐱',
    promptPl: 'Uzupełnij zdanie z przyimkiem (kot schował się POD łóżkiem):',
    sentenceBefore: 'The cat is',
    sentenceAfter: 'the bed.',
    answer: 'under',
    distractors: ['on', 'in', 'next'],
    audioText: 'The cat is under the bed.',
    hintPl: 'Słowo „pod” po angielsku to under.',
  },
  {
    id: 'sent_l2_jacket',
    wordId: 'clo_jacket',
    level: 2,
    emoji: '🧥',
    promptPl: 'Wybierz brakujące słowo w zdaniu o pogodzie:',
    sentenceBefore: 'It is cold! Wear your warm',
    sentenceAfter: '.',
    answer: 'jacket',
    distractors: ['apple', 'spider', 'cheese'],
    audioText: 'It is cold! Wear your warm jacket.',
    hintPl: 'Gdy jest zimno, zakładamy kurtkę — jacket.',
  },
  {
    id: 'sent_l2_rabbit',
    wordId: 'ani_rabbit',
    level: 2,
    emoji: '🥕',
    promptPl: 'Kto lubi jeść marchewki?',
    sentenceBefore: 'The',
    sentenceAfter: 'loves eating carrots.',
    answer: 'rabbit',
    distractors: ['parrot', 'spider', 'horn'],
    audioText: 'The rabbit loves eating carrots.',
    hintPl: 'Marchewki chrupie królik — rabbit.',
  },
  {
    id: 'sent_l2_lights',
    wordId: 'car_lights',
    level: 2,
    emoji: '💡',
    promptPl: 'Uzupełnij zdanie o wieczornej jeździe:',
    sentenceBefore: 'It is dark, turn on the car',
    sentenceAfter: '!',
    answer: 'lights',
    distractors: ['roof', 'shoes', 'cake'],
    audioText: 'It is dark, turn on the car lights!',
    hintPl: 'Po ciemku włączamy światła — lights.',
  },
  {
    id: 'sent_l2_cheese',
    wordId: 'foo_cheese',
    level: 2,
    emoji: '🧀',
    promptPl: 'Wybierz brakujące jedzenie:',
    sentenceBefore: 'I put yellow',
    sentenceAfter: 'on my sandwich.',
    answer: 'cheese',
    distractors: ['carrot', 'glasses', 'bed'],
    audioText: 'I put yellow cheese on my sandwich.',
    hintPl: 'Na kanapkę kładziemy żółty ser — cheese.',
  },
  {
    id: 'sent_l2_parrot',
    wordId: 'ani_parrot',
    level: 2,
    emoji: '🦜',
    promptPl: 'Wstaw słowo określające umiejętność zwierzęcia:',
    sentenceBefore: 'Look! That colourful parrot can',
    sentenceAfter: 'high!',
    answer: 'fly',
    distractors: ['swim', 'sleep', 'read'],
    audioText: 'Look! That colourful parrot can fly high!',
    hintPl: 'Kolorowa papuga potrafi wysoko latać — fly.',
  },
  {
    id: 'sent_l2_spider',
    wordId: 'ani_spider',
    level: 2,
    emoji: '🕷️',
    promptPl: 'Uzupełnij liczbę nóg pająka:',
    sentenceBefore: 'A big spider has got',
    sentenceAfter: 'legs.',
    answer: 'eight',
    distractors: ['three', 'five', 'twelve'],
    audioText: 'A big spider has got eight legs.',
    hintPl: 'Pająk ma osiem nóg — eight.',
  },

  // Poziom 3 (8 zdań)
  {
    id: 'sent_l3_kitchen',
    wordId: 'hou_kitchen',
    level: 3,
    emoji: '🍳',
    promptPl: 'Uzupełnij zdanie o pomieszczeniu w domu:',
    sentenceBefore: 'Dad is cooking soup in the',
    sentenceAfter: '.',
    answer: 'kitchen',
    distractors: ['bedroom', 'table', 'scarf'],
    audioText: 'Dad is cooking soup in the kitchen.',
    hintPl: 'Zupę gotujemy w kuchni — kitchen.',
  },
  {
    id: 'sent_l3_bedroom',
    wordId: 'hou_bedroom',
    level: 3,
    emoji: '🛌',
    promptPl: 'Wybierz właściwy pokój w domu:',
    sentenceBefore: 'There is a big bed in my',
    sentenceAfter: '.',
    answer: 'bedroom',
    distractors: ['kitchen', 'jacket', 'roof'],
    audioText: 'There is a big bed in my bedroom.',
    hintPl: 'Łóżko stoi w sypialni — bedroom.',
  },
  {
    id: 'sent_l3_scarf',
    wordId: 'clo_scarf',
    level: 3,
    emoji: '🧣',
    promptPl: 'Uzupełnij zdanie o zimowym ubraniu:',
    sentenceBefore: 'In winter I wear a red',
    sentenceAfter: 'around my neck.',
    answer: 'scarf',
    distractors: ['T-shirt', 'glasses', 'window'],
    audioText: 'In winter I wear a red scarf around my neck.',
    hintPl: 'Wokół szyi (around my neck) nosimy szalik — scarf.',
  },
  {
    id: 'sent_l3_steering',
    wordId: 'car_steering_wheel',
    level: 3,
    emoji: '🎡',
    promptPl: 'Uzupełnij zdanie z przygody autem:',
    sentenceBefore: 'The driver holds the',
    sentenceAfter: 'to turn left.',
    answer: 'steering wheel',
    distractors: ['horn', 'door', 'roof'],
    audioText: 'The driver holds the steering wheel to turn left.',
    hintPl: 'Kierowca skręca trzymając kierownicę — steering wheel.',
  },
  {
    id: 'sent_l3_fly_sky',
    wordId: 'col_blue',
    level: 3,
    emoji: '✈️',
    promptPl: 'Uzupełnij zdanie o locie samolotem:',
    sentenceBefore: 'Our plane flies through the',
    sentenceAfter: 'sky.',
    answer: 'blue',
    distractors: ['kitchen', 'table', 'cheese'],
    audioText: 'Our plane flies through the blue sky.',
    hintPl: 'Samolot leci przez niebieskie niebo — blue.',
  },
  {
    id: 'sent_l3_in_box',
    wordId: 'clo_glasses',
    level: 3,
    emoji: '👓',
    promptPl: 'Wybierz właściwy przyimek miejsca (W pudełku):',
    sentenceBefore: 'My glasses are',
    sentenceAfter: 'the green box.',
    answer: 'in',
    distractors: ['on', 'under', 'at'],
    audioText: 'My glasses are in the green box.',
    hintPl: 'Kiedy coś jest W środku pudełka, mówimy „in”.',
  },
  {
    id: 'sent_l3_fifteen',
    wordId: 'num_fifteen',
    level: 3,
    emoji: '1️⃣5️⃣',
    promptPl: 'Uzupełnij wynik prostego działania (10 + 5):',
    sentenceBefore: 'Ten plus five equals',
    sentenceAfter: '.',
    answer: 'fifteen',
    distractors: ['twelve', 'eight', 'three'],
    audioText: 'Ten plus five equals fifteen.',
    hintPl: '10 + 5 to piętnaście — fifteen.',
  },
  {
    id: 'sent_l3_horn',
    wordId: 'car_horn',
    level: 3,
    emoji: '📯',
    promptPl: 'Wstaw brakujące słowo w zdaniu:',
    sentenceBefore: 'Press the',
    sentenceAfter: 'to say beep-beep!',
    answer: 'horn',
    distractors: ['wheel', 'hat', 'cake'],
    audioText: 'Press the horn to say beep-beep!',
    hintPl: 'Dźwięk „beep-beep!” wydaje klakson — horn.',
  },
];

export interface MushroomPreset {
  id: string;
  emoji: string;
  textEn: string;
  textPl: string;
}

export const MUSHROOM_PRESETS: MushroomPreset[] = [
  { id: 'mush_hello', emoji: '👋', textEn: 'Hello, friend!', textPl: 'Cześć, przyjacielu!' },
  { id: 'mush_spider', emoji: '🕷️', textEn: 'Watch out for the spider!', textPl: 'Uważaj na pająka!' },
  { id: 'mush_race', emoji: '🏎️', textEn: "Let's race together!", textPl: 'Pościgajmy się razem!' },
  { id: 'mush_sky', emoji: '✈️', textEn: 'See you in the sky!', textPl: 'Do zobaczenia w chmurach!' },
  { id: 'mush_luck', emoji: '🍀', textEn: 'Good luck on the path!', textPl: 'Powodzenia na ścieżce!' },
  { id: 'mush_secret', emoji: '🗺️', textEn: 'I found a secret path!', textPl: 'Znalazłem tajną ścieżkę!' },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildLetterBank(word: string, extraLettersCount: number): string[] {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  const letters = clean.split('');
  const alphabet = 'abcdefghiklmnoprstuwy';
  for (let i = 0; i < extraLettersCount; i++) {
    const rand = alphabet[Math.floor(Math.random() * alphabet.length)];
    letters.push(rand);
  }
  return shuffle(letters);
}

function makeChoiceWebQuestion(
  word: WordItem,
  level: EnglishLevel,
  isReview: boolean,
  idx: number,
  forceListening = false
): SpiderWebQuestion {
  const pool = [...VOCABULARY_POOL, ...CAR_PARTS_POOL];
  const sameCat = pool.filter((w) => w.id !== word.id && w.category === word.category);
  const otherCat = pool.filter((w) => w.id !== word.id && w.category !== word.category);
  const distractors = shuffle([...sameCat, ...shuffle(otherCat)]).slice(0, 3);
  const allOptions = shuffle([word, ...distractors]);
  const correctIndex = allOptions.findIndex((o) => o.id === word.id);
  const hideText = forceListening || (level >= 3 && idx % 2 === 0);

  return {
    id: `web_ch_${word.id}_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    wordId: word.id,
    type: 'choice',
    promptPl: hideText
      ? `${isReview ? '🔁 Powtórka! ' : ''}Posłuchaj lektora i wskaż pasujące słowo:`
      : `${isReview ? '🔁 Powtórka! ' : ''}Który obrazek pasuje do słowa „${word.en}”?`,
    emoji: hideText ? '🔊' : word.emoji,
    audioText: word.en,
    hideText,
    options: allOptions.map((o) => ({
      label: o.pl,
      emoji: o.emoji,
    })),
    correctIndex,
    hintPl: `„${word.en}” oznacza po polsku „${word.pl}”.`,
  };
}

function makeSentenceWebQuestion(
  sent: SentenceQuestionDef,
  isReview: boolean,
  idx: number
): SpiderWebQuestion {
  const allLabels = shuffle([sent.answer, ...sent.distractors]);
  const correctIndex = allLabels.findIndex((l) => l === sent.answer);

  return {
    id: `web_sn_${sent.id}_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    wordId: sent.wordId,
    type: 'sentence',
    promptPl: `${isReview ? '🔁 Powtórka! ' : ''}${sent.promptPl}`,
    emoji: sent.emoji,
    audioText: sent.audioText,
    sentenceBefore: sent.sentenceBefore,
    sentenceAfter: sent.sentenceAfter,
    options: allLabels.map((label) => ({ label })),
    correctIndex,
    hintPl: sent.hintPl,
  };
}

function makeSpellingWebQuestion(
  word: WordItem,
  level: EnglishLevel,
  isReview: boolean,
  idx: number
): SpiderWebQuestion {
  const clean = word.en.toLowerCase().replace(/[^a-z]/g, '');
  const extraCount = level === 1 ? 0 : level === 2 ? 2 : 3;

  return {
    id: `web_sp_${word.id}_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    wordId: word.id,
    type: 'spelling',
    promptPl:
      level === 1
        ? `${isReview ? '🔁 Powtórka! ' : ''}Ułóż z liter lub wpisz angielską nazwę obrazka:`
        : `${isReview ? '🔁 Powtórka! ' : ''}Wpisz po angielsku nazwę przedmiotu z obrazka:`,
    emoji: word.emoji,
    audioText: word.en,
    expectedAnswer: clean,
    letterBank: buildLetterBank(clean, extraCount),
    meaningPl: word.pl,
    hintPl: `To słowo zaczyna się na literę „${clean[0].toUpperCase()}” (${clean.length} liter) i po polsku znaczy „${word.pl}”.`,
  };
}

export function generateSpiderWebQuestions(
  level: EnglishLevel,
  reviewWordIds: string[],
  count = 5
): SpiderWebQuestion[] {
  const usedWordIds = new Set<string>();
  const questions: SpiderWebQuestion[] = [];

  const vocabEligible = VOCABULARY_POOL.filter((w) => w.level <= level);
  const spellingEligible = [...VOCABULARY_POOL, ...CAR_PARTS_POOL].filter((w) => {
    const cleanLen = w.en.replace(/[^a-zA-Z]/g, '').length;
    if (level === 1) return w.level <= 1 && cleanLen >= 3 && cleanLen <= 6;
    return w.level <= level && cleanLen >= 3 && cleanLen <= 9;
  });
  const sentenceEligible = SENTENCE_QUESTIONS_POOL.filter((s) => s.level <= level);

  // Ile pytań każdego formatu w zależności od poziomu (suma = 5 dla count = 5)
  const formatPlan: ('choice' | 'sentence' | 'spelling')[] =
    level === 1
      ? ['choice', 'sentence', 'choice', 'sentence', 'spelling']
      : ['choice', 'sentence', 'spelling', 'sentence', 'spelling'];

  const targetFormats = shuffle(formatPlan).slice(0, count);
  let reviewBudget = 2;

  targetFormats.forEach((fmt, idx) => {
    if (fmt === 'choice') {
      const reviewPick =
        reviewBudget > 0
          ? shuffle(vocabEligible).find(
              (w) => reviewWordIds.includes(w.id) && !usedWordIds.has(w.id)
            )
          : undefined;
      const picked =
        reviewPick ||
        shuffle(vocabEligible).find((w) => !usedWordIds.has(w.id)) ||
        shuffle(vocabEligible)[0];
      if (reviewPick) reviewBudget -= 1;
      usedWordIds.add(picked.id);
      questions.push(
        makeChoiceWebQuestion(
          picked,
          level,
          reviewWordIds.includes(picked.id),
          idx,
          level >= 3
        )
      );
    } else if (fmt === 'sentence') {
      const reviewPick =
        reviewBudget > 0
          ? shuffle(sentenceEligible).find(
              (s) => reviewWordIds.includes(s.wordId) && !usedWordIds.has(s.wordId)
            )
          : undefined;
      const picked =
        reviewPick ||
        shuffle(sentenceEligible).find((s) => !usedWordIds.has(s.wordId)) ||
        shuffle(sentenceEligible)[0];
      if (reviewPick) reviewBudget -= 1;
      usedWordIds.add(picked.wordId);
      questions.push(
        makeSentenceWebQuestion(picked, reviewWordIds.includes(picked.wordId), idx)
      );
    } else {
      const reviewPick =
        reviewBudget > 0
          ? shuffle(spellingEligible).find(
              (w) => reviewWordIds.includes(w.id) && !usedWordIds.has(w.id)
            )
          : undefined;
      const picked =
        reviewPick ||
        shuffle(spellingEligible).find((w) => !usedWordIds.has(w.id)) ||
        shuffle(spellingEligible)[0];
      if (reviewPick) reviewBudget -= 1;
      usedWordIds.add(picked.id);
      questions.push(
        makeSpellingWebQuestion(picked, level, reviewWordIds.includes(picked.id), idx)
      );
    }
  });

  return questions;
}

export function generateLocationChallengeQuestions(
  kind: BoardNodeKind,
  level: EnglishLevel,
  reviewWordIds: string[]
): SpiderWebQuestion[] {
  const count = kind === 'owl_crossroad' || kind === 'meadow' ? 3 : 4;
  const preferredCategories: Record<BoardNodeKind, string[]> = {
    camp: ['clothes', 'food'],
    car_rally: ['car_parts', 'colors'],
    airport: ['colors', 'numbers', 'clothes'],
    bridge: ['numbers', 'house', 'car_parts'],
    snowballs: ['clothes', 'colors', 'animals'],
    meadow: ['animals', 'food', 'nature', 'actions'],
    owl_crossroad: ['animals', 'numbers', 'nature'],
    castle: ['house', 'clothes', 'colors', 'animals'],
  };

  const cats = preferredCategories[kind] || ['animals', 'colors'];
  const allVocab = [...VOCABULARY_POOL, ...CAR_PARTS_POOL].filter(
    (w) => w.level <= Math.max(level, 1)
  );
  const thematicVocab = allVocab.filter((w) => cats.includes(w.category));
  const vocabPool = thematicVocab.length >= 4 ? thematicVocab : allVocab;
  const sentencePool = SENTENCE_QUESTIONS_POOL.filter((s) => s.level <= level);

  const usedIds = new Set<string>();
  const out: SpiderWebQuestion[] = [];
  const plan: ('choice' | 'sentence' | 'spelling')[] =
    count === 3
      ? ['choice', 'sentence', 'spelling']
      : ['choice', 'sentence', 'spelling', 'choice'];

  plan.forEach((fmt, idx) => {
    if (fmt === 'choice') {
      const pick =
        shuffle(vocabPool).find(
          (w) => reviewWordIds.includes(w.id) && !usedIds.has(w.id)
        ) ||
        shuffle(vocabPool).find((w) => !usedIds.has(w.id)) ||
        shuffle(allVocab)[0];
      usedIds.add(pick.id);
      out.push(
        makeChoiceWebQuestion(
          pick,
          level,
          reviewWordIds.includes(pick.id),
          idx,
          kind === 'owl_crossroad' || level >= 2
        )
      );
    } else if (fmt === 'sentence') {
      const pick =
        shuffle(sentencePool).find((s) => !usedIds.has(s.wordId)) ||
        shuffle(sentencePool)[0];
      usedIds.add(pick.wordId);
      out.push(
        makeSentenceWebQuestion(pick, reviewWordIds.includes(pick.wordId), idx)
      );
    } else {
      const spellCandidates = vocabPool.filter((w) => {
        const len = w.en.replace(/[^a-zA-Z]/g, '').length;
        return len >= 3 && len <= (level === 1 ? 6 : 9);
      });
      const fallbackSpell = allVocab.filter((w) => w.en.length <= 6);
      const pick =
        shuffle(spellCandidates).find((w) => !usedIds.has(w.id)) ||
        shuffle(fallbackSpell)[0];
      usedIds.add(pick.id);
      out.push(
        makeSpellingWebQuestion(pick, level, reviewWordIds.includes(pick.id), idx)
      );
    }
  });

  return out;
}

export function generateCarPartQuestions(level: EnglishLevel, count = 5): QuizQuestion[] {
  const eligible = CAR_PARTS_POOL.filter((w) => w.level <= Math.max(level, 2));
  const picked = shuffle(eligible).slice(0, count);

  return picked.map((word, idx) => {
    const distractors = shuffle(CAR_PARTS_POOL.filter((w) => w.id !== word.id)).slice(0, 3);
    const allOptions = shuffle([word, ...distractors]);
    const correctIndex = allOptions.findIndex((o) => o.id === word.id);

    return {
      id: `cp_${word.id}_${idx}_${Date.now()}`,
      wordId: word.id,
      promptPl: `Zagadka o aucie: ${word.descriptionPl}`,
      promptEn: word.en,
      audioText: word.en,
      hideText: level >= 3,
      options: allOptions.map((o) => ({
        label: o.en,
        emoji: o.emoji,
      })),
      correctIndex,
      hintPl: `Po polsku to: „${word.pl}”.`,
    };
  });
}

export function generateFuelQuestions(
  level: EnglishLevel,
  reviewWordIds: string[],
  count = 4
): QuizQuestion[] {
  const levelPool = VOCABULARY_POOL.filter((w) => w.level <= level);
  const reviewItems = levelPool.filter((w) => reviewWordIds.includes(w.id));
  const freshItems = shuffle(levelPool.filter((w) => !reviewWordIds.includes(w.id)));

  // Priorytet dla słówek do powtórki (max 2 na rundę, reszta świeże)
  const selected = [...shuffle(reviewItems).slice(0, 2), ...freshItems].slice(0, count);

  return selected.map((word, idx) => {
    const sameCat = VOCABULARY_POOL.filter((w) => w.id !== word.id && w.category === word.category);
    const otherCat = VOCABULARY_POOL.filter((w) => w.id !== word.id && w.category !== word.category);
    const distractors = shuffle([...sameCat, ...shuffle(otherCat)]).slice(0, 3);
    const allOptions = shuffle([word, ...distractors]);
    const correctIndex = allOptions.findIndex((o) => o.id === word.id);

    const isListeningMode = level >= 2 && idx % 2 === 1;
    const isReview = reviewWordIds.includes(word.id);

    return {
      id: `fuel_${word.id}_${idx}_${Date.now()}`,
      wordId: word.id,
      promptPl: isListeningMode
        ? `${isReview ? '🔁 Powtórka! ' : ''}Posłuchaj lektora i kliknij pasujący obrazek:`
        : `${isReview ? '🔁 Powtórka! ' : ''}Który obrazek oznacza słowo po angielsku?`,
      promptEn: word.en,
      audioText: word.en,
      hideText: isListeningMode,
      options: allOptions.map((o) => ({
        label: o.pl,
        emoji: o.emoji,
      })),
      correctIndex,
      hintPl: `„${word.en}” znaczy po polsku „${word.pl}”.`,
    };
  });
}

function buildVocabQuizQuestion(
  word: WordItem,
  idx: number,
  level: EnglishLevel,
  isReview: boolean,
  prefix: string
): QuizQuestion {
  const sameCat = VOCABULARY_POOL.filter((w) => w.id !== word.id && w.category === word.category);
  const otherCat = VOCABULARY_POOL.filter((w) => w.id !== word.id && w.category !== word.category);
  const distractors = shuffle([...sameCat, ...shuffle(otherCat)]).slice(0, 3);
  const allOptions = shuffle([word, ...distractors]);
  const correctIndex = allOptions.findIndex((o) => o.id === word.id);

  const isListeningMode = level >= 2 && idx % 2 === 1;

  return {
    id: `${prefix}_${word.id}_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    wordId: word.id,
    promptPl: isListeningMode
      ? `${isReview ? '🔁 Powtórka! ' : ''}Posłuchaj lektora i kliknij właściwe słowo, żeby przeciąć nić:`
      : `${isReview ? '🔁 Powtórka! ' : ''}Przetnij nić pajęczyny! Co znaczy to słowo po angielsku?`,
    promptEn: word.en,
    audioText: word.en,
    hideText: isListeningMode,
    options: allOptions.map((o) => ({
      label: o.pl,
      emoji: o.emoji,
    })),
    correctIndex,
    hintPl: `„${word.en}” znaczy po polsku „${word.pl}”.`,
  };
}

export function generateWebRescueQuestion(
  level: EnglishLevel,
  reviewWordIds: string[],
  excludeWordIds: string[] = [],
  stepIndex = 0
): QuizQuestion {
  const levelPool = VOCABULARY_POOL.filter((w) => w.level <= level);
  const available = levelPool.filter((w) => !excludeWordIds.includes(w.id));
  const pool = available.length > 0 ? available : levelPool;

  const reviewCandidates = shuffle(pool.filter((w) => reviewWordIds.includes(w.id)));
  const forestCandidates = shuffle(
    pool.filter((w) => !reviewWordIds.includes(w.id) && (w.category === 'nature' || w.category === 'actions' || w.category === 'animals'))
  );
  const otherCandidates = shuffle(pool.filter((w) => !reviewWordIds.includes(w.id)));

  const word =
    reviewCandidates[0] ?? forestCandidates[0] ?? otherCandidates[0] ?? levelPool[0];
  const isReview = reviewWordIds.includes(word.id);

  return buildVocabQuizQuestion(word, stepIndex, level, isReview, 'web');
}

export function generateWebRescueQuestions(
  level: EnglishLevel,
  reviewWordIds: string[],
  count = 5
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const usedIds: string[] = [];

  for (let i = 0; i < count; i++) {
    const q = generateWebRescueQuestion(level, reviewWordIds, usedIds, i);
    usedIds.push(q.wordId);
    questions.push(q);
  }
  return questions;
}
