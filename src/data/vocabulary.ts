import { CarOption, EnglishLevel, QuizQuestion, WordItem } from '../types/game';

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

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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
