import {
  BoardNodeKind,
  CarOption,
  EnglishLevel,
  QuizQuestion,
  SpiderWebQuestion,
  WordCategory,
  WordItem,
  WordMasteryStat,
} from '../types/game';
import { selectAdaptiveWords } from '../utils/wordMastery';
import { shuffleArray as shuffle } from '../utils/shuffle';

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
    emoji: '🏠',
    category: 'car_parts',
    level: 2,
    descriptionPl: 'Jest na samej górze samochodu i chroni przed deszczem.',
    showPolishInSpelling: true,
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

// Baza słówek zgodna z zakresem Tiger & Friends 1–3 (~167 słów)
export const VOCABULARY_POOL: WordItem[] = [
  // Kolory (Poziom 1-2)
  { id: 'col_red', en: 'red', pl: 'czerwony', emoji: '🔴', category: 'colors', level: 1 },
  { id: 'col_blue', en: 'blue', pl: 'niebieski', emoji: '🔵', category: 'colors', level: 1 },
  { id: 'col_green', en: 'green', pl: 'zielony', emoji: '🟢', category: 'colors', level: 1 },
  { id: 'col_yellow', en: 'yellow', pl: 'żółty', emoji: '🟡', category: 'colors', level: 1 },
  { id: 'col_orange', en: 'orange', pl: 'pomarańczowy', emoji: '🟠', category: 'colors', level: 1 },
  { id: 'col_pink', en: 'pink', pl: 'różowy', emoji: '🩷', category: 'colors', level: 1 },
  { id: 'col_brown', en: 'brown', pl: 'brązowy', emoji: '🟤', category: 'colors', level: 2 },
  { id: 'col_black', en: 'black', pl: 'czarny', emoji: '⚫', category: 'colors', level: 2 },
  { id: 'col_white', en: 'white', pl: 'biały', emoji: '⚪', category: 'colors', level: 2 },
  { id: 'col_purple', en: 'purple', pl: 'fioletowy', emoji: '🟣', category: 'colors', level: 2 },

  // Liczby (Poziom 1-3)
  { id: 'num_one', en: 'one', pl: 'jeden', emoji: '1️⃣', category: 'numbers', level: 1 },
  { id: 'num_two', en: 'two', pl: 'dwa', emoji: '2️⃣', category: 'numbers', level: 1 },
  { id: 'num_three', en: 'three', pl: 'trzy', emoji: '3️⃣', category: 'numbers', level: 1 },
  { id: 'num_four', en: 'four', pl: 'cztery', emoji: '4️⃣', category: 'numbers', level: 1 },
  { id: 'num_five', en: 'five', pl: 'pięć', emoji: '5️⃣', category: 'numbers', level: 1 },
  { id: 'num_six', en: 'six', pl: 'sześć', emoji: '6️⃣', category: 'numbers', level: 1 },
  { id: 'num_seven', en: 'seven', pl: 'siedem', emoji: '7️⃣', category: 'numbers', level: 1 },
  { id: 'num_eight', en: 'eight', pl: 'osiem', emoji: '8️⃣', category: 'numbers', level: 1 },
  { id: 'num_nine', en: 'nine', pl: 'dziewięć', emoji: '9️⃣', category: 'numbers', level: 1 },
  { id: 'num_ten', en: 'ten', pl: 'dziesięć', emoji: '🔟', category: 'numbers', level: 1 },
  { id: 'num_twelve', en: 'twelve', pl: 'dwanaście', emoji: '🕛', category: 'numbers', level: 2 },
  { id: 'num_eleven', en: 'eleven', pl: 'jedenaście', emoji: '1️⃣1️⃣', category: 'numbers', level: 3 },
  { id: 'num_fifteen', en: 'fifteen', pl: 'piętnaście', emoji: '1️⃣5️⃣', category: 'numbers', level: 3 },
  { id: 'num_twenty', en: 'twenty', pl: 'dwadzieścia', emoji: '2️⃣0️⃣', category: 'numbers', level: 3 },
  { id: 'num_hundred', en: 'hundred', pl: 'sto', emoji: '💯', category: 'numbers', level: 3 },

  // Zwierzęta (Tiger 1–3)
  { id: 'ani_cat', en: 'cat', pl: 'kot', emoji: '🐱', category: 'animals', level: 1 },
  { id: 'ani_dog', en: 'dog', pl: 'pies', emoji: '🐶', category: 'animals', level: 1 },
  { id: 'ani_frog', en: 'frog', pl: 'żaba', emoji: '🐸', category: 'animals', level: 1 },
  { id: 'ani_duck', en: 'duck', pl: 'kaczka', emoji: '🦆', category: 'animals', level: 1 },
  { id: 'ani_fish', en: 'fish', pl: 'ryba', emoji: '🐟', category: 'animals', level: 1 },
  { id: 'ani_pig', en: 'pig', pl: 'świnka', emoji: '🐷', category: 'animals', level: 1 },
  { id: 'ani_cow', en: 'cow', pl: 'krowa', emoji: '🐮', category: 'animals', level: 1 },
  { id: 'ani_bee', en: 'bee', pl: 'pszczoła', emoji: '🐝', category: 'animals', level: 1 },
  { id: 'ani_rabbit', en: 'rabbit', pl: 'królik', emoji: '🐰', category: 'animals', level: 2 },
  { id: 'ani_hamster', en: 'hamster', pl: 'chomik', emoji: '🐹', category: 'animals', level: 2 },
  { id: 'ani_parrot', en: 'parrot', pl: 'papuga', emoji: '🦜', category: 'animals', level: 2 },
  { id: 'ani_spider', en: 'spider', pl: 'pająk', emoji: '🕷️', category: 'animals', level: 2 },
  { id: 'ani_lion', en: 'lion', pl: 'lew', emoji: '🦁', category: 'animals', level: 2 },
  { id: 'ani_tiger', en: 'tiger', pl: 'tygrys', emoji: '🐯', category: 'animals', level: 2 },
  { id: 'ani_monkey', en: 'monkey', pl: 'małpa', emoji: '🐵', category: 'animals', level: 2 },
  { id: 'ani_horse', en: 'horse', pl: 'koń', emoji: '🐴', category: 'animals', level: 2 },
  { id: 'ani_sheep', en: 'sheep', pl: 'owca', emoji: '🐑', category: 'animals', level: 2 },
  { id: 'ani_elephant', en: 'elephant', pl: 'słoń', emoji: '🐘', category: 'animals', level: 3 },
  { id: 'ani_giraffe', en: 'giraffe', pl: 'żyrafa', emoji: '🦒', category: 'animals', level: 3 },
  { id: 'ani_butterfly', en: 'butterfly', pl: 'motyl', emoji: '🦋', category: 'animals', level: 3 },
  { id: 'ani_dolphin', en: 'dolphin', pl: 'delfin', emoji: '🐬', category: 'animals', level: 3 },
  { id: 'ani_penguin', en: 'penguin', pl: 'pingwin', emoji: '🐧', category: 'animals', level: 3 },
  { id: 'ani_turtle', en: 'turtle', pl: 'żółw', emoji: '🐢', category: 'animals', level: 3 },
  { id: 'ani_crocodile', en: 'crocodile', pl: 'krokodyl', emoji: '🐊', category: 'animals', level: 3 },
  { id: 'ani_zebra', en: 'zebra', pl: 'zebra', emoji: '🦓', category: 'animals', level: 3 },

  // Ubrania (Tiger 2–3 - łączy się z awatarem!)
  { id: 'clo_hat', en: 'hat', pl: 'kapelusz / czapka', emoji: '🎩', category: 'clothes', level: 1 },
  { id: 'clo_cap', en: 'cap', pl: 'czapka z daszkiem', emoji: '🧢', category: 'clothes', level: 1 },
  { id: 'clo_shoes', en: 'shoes', pl: 'buty', emoji: '👟', category: 'clothes', level: 1 },
  { id: 'clo_socks', en: 'socks', pl: 'skarpetki', emoji: '🧦', category: 'clothes', level: 1 },
  { id: 'clo_tshirt', en: 'T-shirt', pl: 'koszulka', emoji: '👕', category: 'clothes', level: 2 },
  { id: 'clo_jacket', en: 'jacket', pl: 'kurtka', emoji: '🧥', category: 'clothes', level: 2 },
  { id: 'clo_glasses', en: 'glasses', pl: 'okulary', emoji: '👓', category: 'clothes', level: 2 },
  { id: 'clo_dress', en: 'dress', pl: 'sukienka', emoji: '👗', category: 'clothes', level: 2 },
  { id: 'clo_boots', en: 'boots', pl: 'kozaki', emoji: '🥾', category: 'clothes', level: 2 },
  {
    id: 'clo_coat',
    en: 'coat',
    pl: 'płaszcz',
    emoji: '🥼',
    category: 'clothes',
    level: 3,
    showPolishInSpelling: true,
  },
  { id: 'clo_scarf', en: 'scarf', pl: 'szalik', emoji: '🧣', category: 'clothes', level: 3 },
  { id: 'clo_gloves', en: 'gloves', pl: 'rękawiczki', emoji: '🧤', category: 'clothes', level: 3 },
  { id: 'clo_jeans', en: 'jeans', pl: 'dżinsy', emoji: '👖', category: 'clothes', level: 3 },
  { id: 'clo_shorts', en: 'shorts', pl: 'szorty', emoji: '🩳', category: 'clothes', level: 3 },

  // Jedzenie (Tiger 1–3)
  { id: 'foo_apple', en: 'apple', pl: 'jabłko', emoji: '🍎', category: 'food', level: 1 },
  { id: 'foo_banana', en: 'banana', pl: 'banan', emoji: '🍌', category: 'food', level: 1 },
  { id: 'foo_milk', en: 'milk', pl: 'mleko', emoji: '🥛', category: 'food', level: 1 },
  { id: 'foo_egg', en: 'egg', pl: 'jajko', emoji: '🥚', category: 'food', level: 1 },
  { id: 'foo_pear', en: 'pear', pl: 'gruszka', emoji: '🍐', category: 'food', level: 1 },
  { id: 'foo_cheese', en: 'cheese', pl: 'ser', emoji: '🧀', category: 'food', level: 2 },
  { id: 'foo_carrot', en: 'carrot', pl: 'marchewka', emoji: '🥕', category: 'food', level: 2 },
  { id: 'foo_cake', en: 'cake', pl: 'ciasto', emoji: '🍰', category: 'food', level: 2 },
  { id: 'foo_bread', en: 'bread', pl: 'chleb', emoji: '🍞', category: 'food', level: 2 },
  { id: 'foo_pizza', en: 'pizza', pl: 'pizza', emoji: '🍕', category: 'food', level: 2 },
  { id: 'foo_juice', en: 'juice', pl: 'sok', emoji: '🧃', category: 'food', level: 2 },
  { id: 'foo_melon', en: 'melon', pl: 'melon', emoji: '🍈', category: 'food', level: 3 },
  { id: 'foo_soup', en: 'soup', pl: 'zupa', emoji: '🍲', category: 'food', level: 3 },
  { id: 'foo_strawberry', en: 'strawberry', pl: 'truskawka', emoji: '🍓', category: 'food', level: 3 },
  { id: 'foo_sandwich', en: 'sandwich', pl: 'kanapka', emoji: '🥪', category: 'food', level: 3 },
  { id: 'foo_salad', en: 'salad', pl: 'sałatka', emoji: '🥗', category: 'food', level: 3 },
  { id: 'foo_honey', en: 'honey', pl: 'miód', emoji: '🍯', category: 'food', level: 3 },

  // Dom (Tiger 2 & 3)
  { id: 'hou_bed', en: 'bed', pl: 'łóżko', emoji: '🛏️', category: 'house', level: 2 },
  {
    id: 'hou_table',
    en: 'table',
    pl: 'stół',
    emoji: '🍽️',
    category: 'house',
    level: 2,
    showPolishInSpelling: true,
  },
  { id: 'hou_chair', en: 'chair', pl: 'krzesło', emoji: '🪑', category: 'house', level: 2 },
  { id: 'hou_sofa', en: 'sofa', pl: 'kanapa', emoji: '🛋️', category: 'house', level: 2 },
  { id: 'hou_bath', en: 'bath', pl: 'wanna', emoji: '🛁', category: 'house', level: 2 },
  { id: 'hou_garden', en: 'garden', pl: 'ogród', emoji: '🏡', category: 'house', level: 3 },
  {
    id: 'hou_kitchen',
    en: 'kitchen',
    pl: 'kuchnia',
    emoji: '🍳',
    category: 'house',
    level: 3,
    showPolishInSpelling: true,
  },
  {
    id: 'hou_bedroom',
    en: 'bedroom',
    pl: 'sypialnia',
    emoji: '🛌',
    category: 'house',
    level: 3,
    showPolishInSpelling: true,
  },
  {
    id: 'hou_bathroom',
    en: 'bathroom',
    pl: 'łazienka',
    emoji: '🚿',
    category: 'house',
    level: 3,
    showPolishInSpelling: true,
  },
  { id: 'hou_clock', en: 'clock', pl: 'zegar', emoji: '⏰', category: 'house', level: 3 },
  { id: 'hou_mirror', en: 'mirror', pl: 'lustro', emoji: '🪞', category: 'house', level: 3 },

  // Przyroda i las (Tiger 1–3)
  { id: 'nat_tree', en: 'tree', pl: 'drzewo', emoji: '🌳', category: 'nature', level: 1 },
  { id: 'nat_sun', en: 'sun', pl: 'słońce', emoji: '☀️', category: 'nature', level: 1 },
  { id: 'nat_bird', en: 'bird', pl: 'ptak', emoji: '🐦', category: 'nature', level: 1 },
  { id: 'nat_flower', en: 'flower', pl: 'kwiat', emoji: '🌸', category: 'nature', level: 1 },
  { id: 'nat_star', en: 'star', pl: 'gwiazda', emoji: '⭐', category: 'nature', level: 1 },
  { id: 'nat_moon', en: 'moon', pl: 'księżyc', emoji: '🌙', category: 'nature', level: 1 },
  { id: 'nat_forest', en: 'forest', pl: 'las', emoji: '🌲', category: 'nature', level: 2 },
  {
    id: 'nat_river',
    en: 'river',
    pl: 'rzeka',
    emoji: '🌊',
    category: 'nature',
    level: 2,
    showPolishInSpelling: true,
  },
  { id: 'nat_rain', en: 'rain', pl: 'deszcz', emoji: '🌧️', category: 'nature', level: 2 },
  { id: 'nat_bear', en: 'bear', pl: 'niedźwiedź', emoji: '🐻', category: 'nature', level: 2 },
  { id: 'nat_fox', en: 'fox', pl: 'lis', emoji: '🦊', category: 'nature', level: 2 },
  { id: 'nat_cloud', en: 'cloud', pl: 'chmura', emoji: '☁️', category: 'nature', level: 2 },
  {
    id: 'nat_lake',
    en: 'lake',
    pl: 'jezioro',
    emoji: '🏞️',
    category: 'nature',
    level: 2,
    showPolishInSpelling: true,
  },
  { id: 'nat_bridge', en: 'bridge', pl: 'most', emoji: '🌉', category: 'nature', level: 3 },
  { id: 'nat_owl', en: 'owl', pl: 'sowa', emoji: '🦉', category: 'nature', level: 3 },
  { id: 'nat_mountain', en: 'mountain', pl: 'góra', emoji: '⛰️', category: 'nature', level: 3 },
  { id: 'nat_island', en: 'island', pl: 'wyspa', emoji: '🏝️', category: 'nature', level: 3 },
  { id: 'nat_volcano', en: 'volcano', pl: 'wulkan', emoji: '🌋', category: 'nature', level: 3 },
  { id: 'nat_rainbow', en: 'rainbow', pl: 'tęcza', emoji: '🌈', category: 'nature', level: 3 },

  // Czynności na dworze (Tiger 1–3)
  { id: 'act_jump', en: 'jump', pl: 'skakać', emoji: '🦘', category: 'actions', level: 1, showPolishInSpelling: true },
  { id: 'act_run', en: 'run', pl: 'biegać', emoji: '🏃', category: 'actions', level: 1, showPolishInSpelling: true },
  { id: 'act_sing', en: 'sing', pl: 'śpiewać', emoji: '🎤', category: 'actions', level: 1, showPolishInSpelling: true },
  { id: 'act_fly', en: 'fly', pl: 'latać', emoji: '🕊️', category: 'actions', level: 1, showPolishInSpelling: true },
  { id: 'act_swim', en: 'swim', pl: 'pływać', emoji: '🏊', category: 'actions', level: 2, showPolishInSpelling: true },
  { id: 'act_climb', en: 'climb', pl: 'wspinać się', emoji: '🧗', category: 'actions', level: 2, showPolishInSpelling: true },
  { id: 'act_dance', en: 'dance', pl: 'tańczyć', emoji: '💃', category: 'actions', level: 2, showPolishInSpelling: true },
  { id: 'act_draw', en: 'draw', pl: 'rysować', emoji: '🎨', category: 'actions', level: 2, showPolishInSpelling: true },
  { id: 'act_read', en: 'read', pl: 'czytać', emoji: '📖', category: 'actions', level: 2, showPolishInSpelling: true },
  { id: 'act_sleep', en: 'sleep', pl: 'spać', emoji: '😴', category: 'actions', level: 2, showPolishInSpelling: true },
  { id: 'act_write', en: 'write', pl: 'pisać', emoji: '✍️', category: 'actions', level: 3, showPolishInSpelling: true },
  { id: 'act_cook', en: 'cook', pl: 'gotować', emoji: '👨‍🍳', category: 'actions', level: 3, showPolishInSpelling: true },
  { id: 'act_skate', en: 'skate', pl: 'jeździć na łyżwach', emoji: '⛸️', category: 'actions', level: 3, showPolishInSpelling: true },

  // Szkoła i przybory (Tiger 1–3)
  { id: 'sch_book', en: 'book', pl: 'książka', emoji: '📘', category: 'school', level: 1 },
  { id: 'sch_pen', en: 'pen', pl: 'długopis', emoji: '🖊️', category: 'school', level: 1 },
  { id: 'sch_bag', en: 'bag', pl: 'plecak', emoji: '🎒', category: 'school', level: 1 },
  { id: 'sch_pencil', en: 'pencil', pl: 'ołówek', emoji: '✏️', category: 'school', level: 1 },
  {
    id: 'sch_desk',
    en: 'desk',
    pl: 'biurko / ławka',
    emoji: '🖥️',
    category: 'school',
    level: 2,
    showPolishInSpelling: true,
  },
  { id: 'sch_ruler', en: 'ruler', pl: 'linijka', emoji: '📏', category: 'school', level: 2 },
  {
    id: 'sch_rubber',
    en: 'rubber',
    pl: 'gumka',
    emoji: '🧼',
    category: 'school',
    level: 2,
    showPolishInSpelling: true,
  },
  { id: 'sch_crayon', en: 'crayon', pl: 'kredka', emoji: '🖍️', category: 'school', level: 2 },
  { id: 'sch_school', en: 'school', pl: 'szkoła', emoji: '🏫', category: 'school', level: 2 },
  { id: 'sch_scissors', en: 'scissors', pl: 'nożyczki', emoji: '✂️', category: 'school', level: 3 },
  { id: 'sch_notebook', en: 'notebook', pl: 'zeszyt', emoji: '📓', category: 'school', level: 3 },
  {
    id: 'sch_library',
    en: 'library',
    pl: 'biblioteka',
    emoji: '📚',
    category: 'school',
    level: 3,
    showPolishInSpelling: true,
  },

  // Części ciała (Tiger 1–3)
  { id: 'bod_eyes', en: 'eyes', pl: 'oczy', emoji: '👀', category: 'body', level: 1 },
  { id: 'bod_nose', en: 'nose', pl: 'nos', emoji: '👃', category: 'body', level: 1 },
  { id: 'bod_ears', en: 'ears', pl: 'uszy', emoji: '👂', category: 'body', level: 1 },
  { id: 'bod_mouth', en: 'mouth', pl: 'usta', emoji: '👄', category: 'body', level: 1 },
  { id: 'bod_hands', en: 'hands', pl: 'dłonie', emoji: '🙌', category: 'body', level: 1 },
  {
    id: 'bod_head',
    en: 'head',
    pl: 'głowa',
    emoji: '🗣️',
    category: 'body',
    level: 2,
    showPolishInSpelling: true,
  },
  { id: 'bod_legs', en: 'legs', pl: 'nogi', emoji: '🦵', category: 'body', level: 2 },
  {
    id: 'bod_hair',
    en: 'hair',
    pl: 'włosy',
    emoji: '💇',
    category: 'body',
    level: 2,
    showPolishInSpelling: true,
  },
  { id: 'bod_teeth', en: 'teeth', pl: 'zęby', emoji: '🦷', category: 'body', level: 3 },
  { id: 'bod_foot', en: 'foot', pl: 'stopa', emoji: '🦶', category: 'body', level: 3 },

  // Zabawki (Tiger 1–3)
  { id: 'toy_ball', en: 'ball', pl: 'piłka', emoji: '⚽', category: 'toys', level: 1 },
  { id: 'toy_bike', en: 'bike', pl: 'rower', emoji: '🚲', category: 'toys', level: 1 },
  { id: 'toy_doll', en: 'doll', pl: 'lalka', emoji: '🪆', category: 'toys', level: 1 },
  { id: 'toy_kite', en: 'kite', pl: 'latawiec', emoji: '🪁', category: 'toys', level: 2 },
  { id: 'toy_train', en: 'train', pl: 'pociąg', emoji: '🚂', category: 'toys', level: 2 },
  { id: 'toy_robot', en: 'robot', pl: 'robot', emoji: '🤖', category: 'toys', level: 2 },
  { id: 'toy_teddy', en: 'teddy', pl: 'miś', emoji: '🧸', category: 'toys', level: 2 },
  { id: 'toy_drum', en: 'drum', pl: 'bębenek', emoji: '🥁', category: 'toys', level: 2 },
  { id: 'toy_rocket', en: 'rocket', pl: 'rakieta', emoji: '🚀', category: 'toys', level: 3 },

  // Pogoda (Tiger 2–3)
  { id: 'wea_snow', en: 'snow', pl: 'śnieg', emoji: '❄️', category: 'weather', level: 1 },
  {
    id: 'wea_sunny',
    en: 'sunny',
    pl: 'słonecznie',
    emoji: '🌤️',
    category: 'weather',
    level: 2,
    showPolishInSpelling: true,
  },
  {
    id: 'wea_windy',
    en: 'windy',
    pl: 'wietrznie',
    emoji: '💨',
    category: 'weather',
    level: 2,
    showPolishInSpelling: true,
  },
  {
    id: 'wea_cloudy',
    en: 'cloudy',
    pl: 'pochmurnie',
    emoji: '⛅',
    category: 'weather',
    level: 2,
    showPolishInSpelling: true,
  },
  {
    id: 'wea_snowy',
    en: 'snowy',
    pl: 'śnieżnie',
    emoji: '🌨️',
    category: 'weather',
    level: 3,
    showPolishInSpelling: true,
  },
  { id: 'wea_storm', en: 'storm', pl: 'burza', emoji: '⛈️', category: 'weather', level: 3 },
  {
    id: 'wea_foggy',
    en: 'foggy',
    pl: 'mgliście',
    emoji: '🌫️',
    category: 'weather',
    level: 3,
    showPolishInSpelling: true,
  },

  // Przyimki miejsca (Tiger 2–3)
  {
    id: 'prep_in',
    en: 'in',
    pl: 'w (w środku)',
    emoji: '📥',
    category: 'prepositions',
    level: 2,
    showPolishInSpelling: true,
  },
  {
    id: 'prep_on',
    en: 'on',
    pl: 'na',
    emoji: '⬆️',
    category: 'prepositions',
    level: 2,
    showPolishInSpelling: true,
  },
  {
    id: 'prep_under',
    en: 'under',
    pl: 'pod',
    emoji: '⬇️',
    category: 'prepositions',
    level: 2,
    showPolishInSpelling: true,
  },
  {
    id: 'prep_behind',
    en: 'behind',
    pl: 'za',
    emoji: '🔙',
    category: 'prepositions',
    level: 3,
    showPolishInSpelling: true,
  },
  {
    id: 'prep_next_to',
    en: 'next to',
    pl: 'obok',
    emoji: '↔️',
    category: 'prepositions',
    level: 3,
    showPolishInSpelling: true,
  },
];

export const ALL_DICTIONARY_WORDS: WordItem[] = [...VOCABULARY_POOL, ...CAR_PARTS_POOL];

export const CATEGORY_LABELS_PL: Record<WordCategory, { label: string; emoji: string }> = {
  colors: { label: 'Kolory', emoji: '🎨' },
  numbers: { label: 'Liczby', emoji: '🔢' },
  animals: { label: 'Zwierzęta', emoji: '🐾' },
  clothes: { label: 'Ubrania', emoji: '👕' },
  food: { label: 'Jedzenie', emoji: '🍎' },
  house: { label: 'Dom', emoji: '🏠' },
  nature: { label: 'Przyroda', emoji: '🌲' },
  actions: { label: 'Czynności', emoji: '🏃' },
  school: { label: 'Szkoła', emoji: '🎒' },
  body: { label: 'Ciało', emoji: '👀' },
  toys: { label: 'Zabawki', emoji: '🧸' },
  weather: { label: 'Pogoda', emoji: '⛅' },
  prepositions: { label: 'Przyimki', emoji: '📍' },
  car_parts: { label: 'Auto', emoji: '🚗' },
};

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
    wordId: 'col_green',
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
    emoji: '🎩',
    promptPl: 'Uzupełnij zdanie o ubraniu:',
    sentenceBefore: 'Put on your magic',
    sentenceAfter: '!',
    answer: 'hat',
    distractors: ['shoes', 'dog', 'table'],
    audioText: 'Put on your magic hat!',
    hintPl: 'Put on znaczy załóż — na obrazku jest magiczny kapelusz (hat).',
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
    wordId: 'col_yellow',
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
    wordId: 'prep_on',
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
    wordId: 'prep_under',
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
    wordId: 'act_fly',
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
    wordId: 'num_eight',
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
    wordId: 'prep_in',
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
  // Nowe zdania: szkoła, zabawki, pogoda, zwierzęta
  {
    id: 'sent_l1_book',
    wordId: 'sch_book',
    level: 1,
    emoji: '📘',
    promptPl: 'Wstaw brakujący przybór szkolny:',
    sentenceBefore: 'Open your',
    sentenceAfter: 'and read a story!',
    answer: 'book',
    distractors: ['ball', 'egg', 'hat'],
    audioText: 'Open your book and read a story!',
    hintPl: 'Otwieramy do czytania książkę — book.',
  },
  {
    id: 'sent_l1_pencil',
    wordId: 'sch_pencil',
    level: 1,
    emoji: '✏️',
    promptPl: 'Czym rysujemy w zeszycie?',
    sentenceBefore: 'I draw a sun with my',
    sentenceAfter: '.',
    answer: 'pencil',
    distractors: ['cake', 'fish', 'bike'],
    audioText: 'I draw a sun with my pencil.',
    hintPl: 'Rysujemy ołówkiem — pencil.',
  },
  {
    id: 'sent_l1_ball',
    wordId: 'toy_ball',
    level: 1,
    emoji: '⚽',
    promptPl: 'Wybierz zabawkę ze zdania:',
    sentenceBefore: 'Kick the big',
    sentenceAfter: 'in the park!',
    answer: 'ball',
    distractors: ['doll', 'book', 'duck'],
    audioText: 'Kick the big ball in the park!',
    hintPl: 'Kopnąć (kick) możemy piłkę — ball.',
  },
  {
    id: 'sent_l1_bike',
    wordId: 'toy_bike',
    level: 1,
    emoji: '🚲',
    promptPl: 'Uzupełnij zdanie o przejażdżce:',
    sentenceBefore: 'I can ride my red',
    sentenceAfter: 'fast!',
    answer: 'bike',
    distractors: ['drum', 'kite', 'sofa'],
    audioText: 'I can ride my red bike fast!',
    hintPl: 'Jeździmy na rowerze — bike.',
  },
  {
    id: 'sent_l2_sunny',
    wordId: 'wea_sunny',
    level: 2,
    emoji: '🌤️',
    promptPl: 'Wybierz słowo opisujące pogodę:',
    sentenceBefore: 'Look at the bright sky, it is',
    sentenceAfter: 'today!',
    answer: 'sunny',
    distractors: ['snowy', 'storm', 'bath'],
    audioText: 'Look at the bright sky, it is sunny today!',
    hintPl: 'Gdy świeci słońce, mówimy sunny.',
  },
  {
    id: 'sent_l2_lion',
    wordId: 'ani_lion',
    level: 2,
    emoji: '🦁',
    promptPl: 'Kto jest królem sawanny?',
    sentenceBefore: 'The',
    sentenceAfter: 'is big and strong.',
    answer: 'lion',
    distractors: ['fish', 'bee', 'mouse'],
    audioText: 'The lion is big and strong.',
    hintPl: 'Duży i silny król zwierząt to lew — lion.',
  },
  {
    id: 'sent_l2_windy',
    wordId: 'wea_windy',
    level: 2,
    emoji: '🪁',
    promptPl: 'Jaka pogoda pomaga puszczać latawiec?',
    sentenceBefore: 'Let us fly a kite because it is',
    sentenceAfter: '!',
    answer: 'windy',
    distractors: ['sleep', 'cloudy', 'milk'],
    audioText: 'Let us fly a kite because it is windy!',
    hintPl: 'Kiedy wieje wiatr, jest wietrznie — windy.',
  },
  {
    id: 'sent_l3_elephant',
    wordId: 'ani_elephant',
    level: 3,
    emoji: '🐘',
    promptPl: 'Które zwierzę ma długą trąbę?',
    sentenceBefore: 'An',
    sentenceAfter: 'has got big ears and a long trunk.',
    answer: 'elephant',
    distractors: ['giraffe', 'monkey', 'parrot'],
    audioText: 'An elephant has got big ears and a long trunk.',
    hintPl: 'Duże uszy i długa trąba należą do słonia — elephant.',
  },
  {
    id: 'sent_l3_behind',
    wordId: 'prep_behind',
    level: 3,
    emoji: '🔙',
    promptPl: 'Uzupełnij przyimek miejsca (za dużym drzewem):',
    sentenceBefore: 'The little fox is hiding',
    sentenceAfter: 'the big tree.',
    answer: 'behind',
    distractors: ['on', 'in', 'under'],
    audioText: 'The little fox is hiding behind the big tree.',
    hintPl: 'Kiedy ktoś chowa się ZA drzewem, mówimy „behind”.',
  },
  {
    id: 'sent_l3_next_to',
    wordId: 'prep_next_to',
    level: 3,
    emoji: '↔️',
    promptPl: 'Uzupełnij przyimek miejsca (obok stołu):',
    sentenceBefore: 'The wooden chair stands',
    sentenceAfter: 'the table.',
    answer: 'next to',
    distractors: ['under', 'behind', 'in'],
    audioText: 'The wooden chair stands next to the table.',
    hintPl: 'Wyrażenie „obok” po angielsku to „next to”.',
  },
  {
    id: 'sent_l3_rainbow',
    wordId: 'nat_rainbow',
    level: 3,
    emoji: '🌈',
    promptPl: 'Co pojawia się na niebie po deszczu?',
    sentenceBefore: 'Look up! There is a colourful',
    sentenceAfter: 'in the sky.',
    answer: 'rainbow',
    distractors: ['volcano', 'island', 'storm'],
    audioText: 'Look up! There is a colourful rainbow in the sky.',
    hintPl: 'Kolorowa tęcza po angielsku to rainbow.',
  },
  {
    id: 'sent_l3_penguin',
    wordId: 'ani_penguin',
    level: 3,
    emoji: '🐧',
    promptPl: 'Które zwierzę świetnie pływa w lodowatej wodzie?',
    sentenceBefore: 'A black and white',
    sentenceAfter: 'loves cold snow and ice.',
    answer: 'penguin',
    distractors: ['crocodile', 'zebra', 'dolphin'],
    audioText: 'A black and white penguin loves cold snow and ice.',
    hintPl: 'Czarno-biały ptak lubiący śnieg i lód to pingwin — penguin.',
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

function pickUniqueEmojiDistractors(
  target: WordItem,
  pool: WordItem[],
  count: number,
  excludeIds: Set<string> = new Set()
): WordItem[] {
  const usedEmojis = new Set<string>([target.emoji]);
  const sameCat = shuffle(
    pool.filter((w) => w.id !== target.id && w.category === target.category)
  );
  const otherCat = shuffle(
    pool.filter((w) => w.id !== target.id && w.category !== target.category)
  );

  const out: WordItem[] = [];
  for (const cand of [...sameCat, ...otherCat]) {
    if (out.length >= count) break;
    if (excludeIds.has(cand.id)) continue;
    if (usedEmojis.has(cand.emoji)) continue;
    usedEmojis.add(cand.emoji);
    out.push(cand);
  }
  return out;
}

function makeChoiceWebQuestion(
  word: WordItem,
  level: EnglishLevel,
  isReview: boolean,
  idx: number,
  forceListening = false
): SpiderWebQuestion {
  const pool = [...VOCABULARY_POOL, ...CAR_PARTS_POOL];
  const distractors = pickUniqueEmojiDistractors(word, pool, 3);
  const allOptions = shuffle([word, ...distractors]);
  const correctIndex = allOptions.findIndex((o) => o.id === word.id);
  const hideText = forceListening || (level >= 3 && idx % 2 === 0);

  return {
    id: `web_ch_${word.id}_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    wordId: word.id,
    type: 'choice',
    promptPl: hideText
      ? `${isReview ? '🔁 Powtórka! ' : ''}Posłuchaj lektora i wskaż pasujący obrazek:`
      : `${isReview ? '🔁 Powtórka! ' : ''}Który obrazek pasuje do tego słowa po angielsku?`,
    promptEn: word.en,
    emoji: '🔊',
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
    showPolishInSpelling: word.showPolishInSpelling,
    hintPl: `To słowo zaczyna się na literę „${clean[0].toUpperCase()}” (${clean.length} liter) i po polsku znaczy „${word.pl}”.`,
  };
}

function mergeReviewWordStats(
  reviewWordIds: string[],
  wordStats?: Record<string, WordMasteryStat>
): Record<string, WordMasteryStat> {
  const merged: Record<string, WordMasteryStat> = { ...(wordStats || {}) };
  for (const id of reviewWordIds) {
    if (!merged[id]) {
      merged[id] = {
        wordId: id,
        seen: 1,
        correct: 0,
        firstTryCorrect: 0,
        mistakes: 1,
        spellingMistakes: 0,
        streak: 0,
        mastery: 30,
        lastSeenAt: 0,
      };
    }
  }
  return merged;
}

function isWordWeak(
  wordId: string,
  reviewWordIds: string[],
  statsMap: Record<string, WordMasteryStat>
): boolean {
  const st = statsMap[wordId];
  if (st && (st.seen > 0 || st.mistakes > 0) && st.mastery < 70) return true;
  return reviewWordIds.includes(wordId);
}

export function selectMiniGameWords(
  level: EnglishLevel,
  wordStats: Record<string, WordMasteryStat> | undefined,
  count: number,
  preferredCategories?: WordCategory[],
  excludeIds: Set<string> = new Set()
): WordItem[] {
  const levelPool = VOCABULARY_POOL.filter((w) => w.level <= level);
  const preferredPool =
    preferredCategories && preferredCategories.length > 0
      ? levelPool.filter((w) => preferredCategories.includes(w.category))
      : levelPool;

  const candidatePool =
    preferredPool.length >= Math.max(count + 4, 8) ? preferredPool : levelPool;

  const picked = selectAdaptiveWords(candidatePool, wordStats, count, excludeIds, {
    preferredLevel: level,
  }).map((item) => item.word);

  // Gdyby preferowana pula była za mała, dopełnij z całej puli poziomu
  if (picked.length < count) {
    const used = new Set([...excludeIds, ...picked.map((w) => w.id)]);
    const extra = selectAdaptiveWords(levelPool, wordStats, count - picked.length, used, {
      preferredLevel: level,
    }).map((item) => item.word);
    return [...picked, ...extra];
  }

  return picked;
}

export function getMiniGameDistractors(
  target: WordItem,
  level: EnglishLevel,
  count = 3,
  excludeIds: Set<string> = new Set()
): WordItem[] {
  const levelPool = VOCABULARY_POOL.filter((w) => w.level <= Math.max(level, 2));
  return pickUniqueEmojiDistractors(target, levelPool, count, excludeIds);
}

export function generateSpiderWebQuestions(
  level: EnglishLevel,
  reviewWordIds: string[],
  count = 5,
  wordStats?: Record<string, WordMasteryStat>
): SpiderWebQuestion[] {
  const statsMap = mergeReviewWordStats(reviewWordIds, wordStats);
  const usedWordIds = new Set<string>();
  const questions: SpiderWebQuestion[] = [];

  const vocabEligible = VOCABULARY_POOL.filter((w) => w.level <= level);
  const spellingEligible = [...VOCABULARY_POOL, ...CAR_PARTS_POOL].filter((w) => {
    if (/[\s-]/.test(w.en)) return false;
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

  const spellingCount = targetFormats.filter((f) => f === 'spelling').length;
  const sentenceCount = targetFormats.filter((f) => f === 'sentence').length;
  const choiceCount = targetFormats.filter((f) => f === 'choice').length;

  const pickedSpellings = selectAdaptiveWords(
    spellingEligible,
    statsMap,
    spellingCount,
    usedWordIds,
    { preferredLevel: level }
  ).map((x) => x.word);
  pickedSpellings.forEach((w) => usedWordIds.add(w.id));

  const sentenceAsWords: WordItem[] = sentenceEligible.map((s) => ({
    id: s.wordId,
    en: s.answer,
    pl: s.answer,
    emoji: s.emoji,
    category: 'actions',
    level: s.level,
  }));
  const pickedSentenceWords = selectAdaptiveWords(
    sentenceAsWords,
    statsMap,
    sentenceCount,
    usedWordIds,
    { preferredLevel: level }
  );
  const pickedSentences = pickedSentenceWords
    .map((sw) => sentenceEligible.find((s) => s.wordId === sw.word.id))
    .filter((s): s is SentenceQuestionDef => Boolean(s));
  pickedSentences.forEach((s) => usedWordIds.add(s.wordId));

  const pickedChoices = selectAdaptiveWords(
    vocabEligible,
    statsMap,
    choiceCount,
    usedWordIds,
    { preferredLevel: level }
  ).map((x) => x.word);
  pickedChoices.forEach((w) => usedWordIds.add(w.id));

  let sIdx = 0;
  let snIdx = 0;
  let chIdx = 0;

  targetFormats.forEach((fmt, idx) => {
    if (fmt === 'choice') {
      const picked = pickedChoices[chIdx++] || shuffle(vocabEligible)[0];
      questions.push(
        makeChoiceWebQuestion(
          picked,
          level,
          isWordWeak(picked.id, reviewWordIds, statsMap),
          idx,
          level >= 3
        )
      );
    } else if (fmt === 'sentence') {
      const picked = pickedSentences[snIdx++] || shuffle(sentenceEligible)[0];
      questions.push(
        makeSentenceWebQuestion(
          picked,
          isWordWeak(picked.wordId, reviewWordIds, statsMap),
          idx
        )
      );
    } else {
      const picked = pickedSpellings[sIdx++] || shuffle(spellingEligible)[0];
      questions.push(
        makeSpellingWebQuestion(
          picked,
          level,
          isWordWeak(picked.id, reviewWordIds, statsMap),
          idx
        )
      );
    }
  });

  return questions;
}

export function generateLocationChallengeQuestions(
  kind: BoardNodeKind,
  level: EnglishLevel,
  reviewWordIds: string[],
  wordStats?: Record<string, WordMasteryStat>,
  countOverride?: number
): SpiderWebQuestion[] {
  const statsMap = mergeReviewWordStats(reviewWordIds, wordStats);
  const count = countOverride ?? (kind === 'owl_crossroad' || kind === 'meadow' ? 3 : 4);
  const preferredCategories: Record<BoardNodeKind, string[]> = {
    camp: ['clothes', 'food'],
    car_rally: ['car_parts', 'colors'],
    airport: ['colors', 'numbers', 'clothes', 'weather'],
    bridge: ['numbers', 'house', 'car_parts', 'school'],
    snowballs: ['clothes', 'colors', 'animals', 'weather'],
    meadow: ['animals', 'food', 'nature', 'actions'],
    owl_crossroad: ['animals', 'numbers', 'nature'],
    castle: ['house', 'clothes', 'colors', 'animals', 'toys', 'prepositions'],
  };

  const cats = preferredCategories[kind] || ['animals', 'colors'];
  const allVocab = [...VOCABULARY_POOL, ...CAR_PARTS_POOL].filter(
    (w) => w.level <= Math.max(level, 1)
  );
  const thematicVocab = allVocab.filter((w) => cats.includes(w.category));
  const vocabPool = thematicVocab.length >= 6 ? thematicVocab : allVocab;
  const sentencePool = SENTENCE_QUESTIONS_POOL.filter((s) => s.level <= level);

  const usedIds = new Set<string>();
  const out: SpiderWebQuestion[] = [];
  const basePlan: ('choice' | 'sentence' | 'spelling')[] =
    count === 3
      ? ['choice', 'sentence', 'spelling']
      : count === 2
        ? ['choice', 'spelling']
        : count === 1
          ? ['choice']
          : ['choice', 'sentence', 'spelling', 'choice'];
  const plan = shuffle(basePlan);

  const spellCandidates = vocabPool.filter((w) => {
    if (/[\s-]/.test(w.en)) return false;
    const len = w.en.replace(/[^a-zA-Z]/g, '').length;
    return len >= 3 && len <= (level === 1 ? 6 : 9);
  });
  const fallbackSpell = allVocab.filter((w) => !/[\s-]/.test(w.en) && w.en.length <= 6);
  const pickedSpell = selectAdaptiveWords(
    spellCandidates.length > 0 ? spellCandidates : fallbackSpell,
    statsMap,
    1,
    usedIds,
    { preferredLevel: level }
  )[0]?.word;
  if (pickedSpell) usedIds.add(pickedSpell.id);

  const sentAsWords: WordItem[] = sentencePool.map((s) => ({
    id: s.wordId,
    en: s.answer,
    pl: s.answer,
    emoji: s.emoji,
    category: 'actions',
    level: s.level,
  }));
  const pickedSentWord = selectAdaptiveWords(sentAsWords, statsMap, 1, usedIds, {
    preferredLevel: level,
  })[0]?.word;
  const pickedSent =
    sentencePool.find((s) => s.wordId === pickedSentWord?.id) || shuffle(sentencePool)[0];
  if (pickedSent) usedIds.add(pickedSent.wordId);

  const choiceCount = plan.filter((f) => f === 'choice').length;
  const pickedChoices = selectAdaptiveWords(vocabPool, statsMap, choiceCount, usedIds, {
    preferredLevel: level,
  }).map((x) => x.word);

  let chIdx = 0;

  plan.forEach((fmt, idx) => {
    if (fmt === 'choice') {
      const pick = pickedChoices[chIdx++] || shuffle(allVocab)[0];
      out.push(
        makeChoiceWebQuestion(
          pick,
          level,
          isWordWeak(pick.id, reviewWordIds, statsMap),
          idx,
          kind === 'owl_crossroad' || level >= 2
        )
      );
    } else if (fmt === 'sentence') {
      out.push(
        makeSentenceWebQuestion(
          pickedSent,
          isWordWeak(pickedSent.wordId, reviewWordIds, statsMap),
          idx
        )
      );
    } else {
      const pick = pickedSpell || shuffle(fallbackSpell)[0];
      out.push(
        makeSpellingWebQuestion(
          pick,
          level,
          isWordWeak(pick.id, reviewWordIds, statsMap),
          idx
        )
      );
    }
  });

  return out;
}

export function generateCarPartQuestions(level: EnglishLevel, count = 5): QuizQuestion[] {
  const eligible = CAR_PARTS_POOL.filter((w) => w.level <= Math.max(level, 2));
  const picked = shuffle(eligible).slice(0, count);

  return picked.map((word, idx) => {
    const distractors = pickUniqueEmojiDistractors(word, CAR_PARTS_POOL, 3);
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
  count = 4,
  wordStats?: Record<string, WordMasteryStat>,
  preferredCategories?: WordCategory[]
): QuizQuestion[] {
  const statsMap = mergeReviewWordStats(reviewWordIds, wordStats);
  const levelPool = VOCABULARY_POOL.filter((w) => w.level <= level);
  let selected: WordItem[];

  if (preferredCategories && preferredCategories.length > 0) {
    const catPool = levelPool.filter((w) => preferredCategories.includes(w.category));
    const fromPreferred = selectAdaptiveWords(catPool, statsMap, count, new Set(), {
      preferredLevel: level,
    }).map((x) => x.word);
    selected = [...fromPreferred];

    if (selected.length < count) {
      const usedIds = new Set(selected.map((w) => w.id));
      const fallback = selectAdaptiveWords(
        levelPool,
        statsMap,
        count - selected.length,
        usedIds,
        { preferredLevel: level }
      ).map((x) => x.word);
      selected.push(...fallback);
    }
  } else {
    selected = selectAdaptiveWords(levelPool, statsMap, count, new Set(), {
      preferredLevel: level,
    }).map((x) => x.word);
  }

  return selected.map((word, idx) => {
    const distractors = pickUniqueEmojiDistractors(word, VOCABULARY_POOL, 3);
    const allOptions = shuffle([word, ...distractors]);
    const correctIndex = allOptions.findIndex((o) => o.id === word.id);

    const isListeningMode = level >= 2 && idx % 2 === 1;
    const isReview = isWordWeak(word.id, reviewWordIds, statsMap);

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
  const distractors = pickUniqueEmojiDistractors(word, VOCABULARY_POOL, 3);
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
  stepIndex = 0,
  wordStats?: Record<string, WordMasteryStat>
): QuizQuestion {
  const statsMap = mergeReviewWordStats(reviewWordIds, wordStats);
  const levelPool = VOCABULARY_POOL.filter((w) => w.level <= level);
  const exclude = new Set(excludeWordIds);
  const picked =
    selectAdaptiveWords(levelPool, statsMap, 1, exclude, {
      preferredLevel: level,
    })[0]?.word ?? levelPool[0];
  const isReview = isWordWeak(picked.id, reviewWordIds, statsMap);

  return buildVocabQuizQuestion(picked, stepIndex, level, isReview, 'web');
}

export function generateWebRescueQuestions(
  level: EnglishLevel,
  reviewWordIds: string[],
  count = 5,
  wordStats?: Record<string, WordMasteryStat>
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const usedIds: string[] = [];

  for (let i = 0; i < count; i++) {
    const q = generateWebRescueQuestion(level, reviewWordIds, usedIds, i, wordStats);
    usedIds.push(q.wordId);
    questions.push(q);
  }
  return questions;
}
