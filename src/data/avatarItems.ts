export interface AvatarItemDef {
  id: string;
  slot: 'outfit' | 'hat' | 'accessory' | 'pet';
  labelPl: string;
  labelEn: string;
  emoji: string;
  color: string;
  starter?: boolean;
}

export const SKIN_COLORS = [
  { id: 'skin_1', label: 'Jasna', color: '#fde68a' },
  { id: 'skin_2', label: 'Brzoskwiniowa', color: '#fed7aa' },
  { id: 'skin_3', label: 'Oliwkowa', color: '#d9a066' },
  { id: 'skin_4', label: 'Brązowa', color: '#a16207' },
];

export const HAIR_STYLES: { id: 'short' | 'long' | 'spiky' | 'pigtails'; label: string }[] = [
  { id: 'short', label: 'Krótkie' },
  { id: 'spiky', label: 'Kolce' },
  { id: 'long', label: 'Długie' },
  { id: 'pigtails', label: 'Kucyki' },
];

export const HAIR_COLORS = [
  { id: 'hair_brown', color: '#78350f' },
  { id: 'hair_blonde', color: '#eab308' },
  { id: 'hair_black', color: '#1e293b' },
  { id: 'hair_red', color: '#c2410c' },
  { id: 'hair_blue', color: '#2563eb' },
];

export const AVATAR_ITEMS: AvatarItemDef[] = [
  // Stroje (outfits)
  { id: 'outfit_lili', slot: 'outfit', labelPl: 'Sweterek Lili', labelEn: 'Purple Sweater', emoji: '👚', color: '#b084cc', starter: true },
  { id: 'outfit_laura', slot: 'outfit', labelPl: 'Sweterek ze Słońcem', labelEn: 'Sun Sweater', emoji: '☀️', color: '#fbbf24', starter: true },
  { id: 'outfit_green', slot: 'outfit', labelPl: 'Koszulka Odkrywcy', labelEn: 'Green T-shirt', emoji: '👕', color: '#10b981', starter: true },
  { id: 'outfit_blue', slot: 'outfit', labelPl: 'Bluza Pilota', labelEn: 'Blue Jacket', emoji: '🧥', color: '#3b82f6', starter: true },
  { id: 'outfit_red', slot: 'outfit', labelPl: 'Kombinezon Rajdowy', labelEn: 'Racing Suit', emoji: '🏎️', color: '#ef4444' },
  { id: 'outfit_purple', slot: 'outfit', labelPl: 'Peleryna Maga', labelEn: 'Magic Cape', emoji: '🧙', color: '#8b5cf6' },
  { id: 'outfit_amber', slot: 'outfit', labelPl: 'Zbroja Rycerza', labelEn: 'Knight Armor', emoji: '🛡️', color: '#f59e0b' },

  // Czapki (hats)
  { id: 'hat_none', slot: 'hat', labelPl: 'Bez czapki', labelEn: 'No hat', emoji: '🚫', color: 'transparent', starter: true },
  { id: 'hat_cap', slot: 'hat', labelPl: 'Czapka z daszkiem', labelEn: 'Cap', emoji: '🧢', color: '#2563eb', starter: true },
  { id: 'hat_helmet', slot: 'hat', labelPl: 'Kask Kierowcy', labelEn: 'Racing Helmet', emoji: '🪖', color: '#ef4444' },
  { id: 'hat_crown', slot: 'hat', labelPl: 'Złota Korona', labelEn: 'Gold Crown', emoji: '👑', color: '#f59e0b' },
  { id: 'hat_winter', slot: 'hat', labelPl: 'Zimowa Czapka', labelEn: 'Winter Hat', emoji: '🧶', color: '#06b6d4' },

  // Dodatki (accessories)
  { id: 'acc_none', slot: 'accessory', labelPl: 'Brak', labelEn: 'None', emoji: '🚫', color: 'transparent', starter: true },
  { id: 'acc_glasses', slot: 'accessory', labelPl: 'Okulary', labelEn: 'Glasses', emoji: '👓', color: '#1e293b', starter: true },
  { id: 'acc_goggles', slot: 'accessory', labelPl: 'Gogle Rajdowe', labelEn: 'Goggles', emoji: '🥽', color: '#f97316' },
  { id: 'acc_scarf', slot: 'accessory', labelPl: 'Czerwony Szalik', labelEn: 'Red Scarf', emoji: '🧣', color: '#e11d48' },

  // Zwierzaki (pets)
  { id: 'pet_none', slot: 'pet', labelPl: 'Bez zwierzaka', labelEn: 'No pet', emoji: '🚫', color: 'transparent', starter: true },
  { id: 'pet_cat', slot: 'pet', labelPl: 'Kotek', labelEn: 'Cat', emoji: '🐱', color: '#fbbf24', starter: true },
  { id: 'pet_dog', slot: 'pet', labelPl: 'Piesek', labelEn: 'Dog', emoji: '🐶', color: '#b45309' },
  { id: 'pet_dragon', slot: 'pet', labelPl: 'Mały Smok', labelEn: 'Baby Dragon', emoji: '🐲', color: '#10b981' },
  { id: 'pet_owl', slot: 'pet', labelPl: 'Mądra Sowa', labelEn: 'Owl', emoji: '🦉', color: '#7c3aed' },
];

export const STARTER_ITEMS = AVATAR_ITEMS.filter((i) => i.starter).map((i) => i.id);

export function getRewardableItems(unlockedItems: string[]): AvatarItemDef[] {
  return AVATAR_ITEMS.filter((i) => !i.starter && !unlockedItems.includes(i.id));
}
