import type { PlayerProfile } from '../types/game';

export interface AvatarItemDef {
  id: string;
  slot: 'outfit' | 'hat' | 'accessory' | 'pet';
  labelPl: string;
  labelEn: string;
  emoji: string;
  color: string;
  starter?: boolean;
  shopPrice?: number;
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
  { id: 'outfit_koniczynka', slot: 'outfit', labelPl: 'Sukienka Koniczynki', labelEn: 'Clover Dress', emoji: '🍀', color: '#84cc16', starter: true },
  { id: 'outfit_kotek', slot: 'outfit', labelPl: 'Koszulka z Chmurkami', labelEn: 'Cloudy Rainbow Tee', emoji: '☁️', color: '#7dd3fc', starter: true },
  { id: 'outfit_green', slot: 'outfit', labelPl: 'Koszulka Odkrywcy', labelEn: 'Green T-shirt', emoji: '👕', color: '#10b981', starter: true },
  { id: 'outfit_blue', slot: 'outfit', labelPl: 'Bluza Pilota', labelEn: 'Blue Jacket', emoji: '🧥', color: '#3b82f6', starter: true },
  { id: 'outfit_red', slot: 'outfit', labelPl: 'Kombinezon Rajdowy', labelEn: 'Racing Suit', emoji: '🏎️', color: '#ef4444' },
  { id: 'outfit_purple', slot: 'outfit', labelPl: 'Peleryna Maga', labelEn: 'Magic Cape', emoji: '🧙', color: '#8b5cf6' },
  { id: 'outfit_amber', slot: 'outfit', labelPl: 'Zbroja Rycerza', labelEn: 'Knight Armor', emoji: '🛡️', color: '#f59e0b' },
  { id: 'outfit_rainbow', slot: 'outfit', labelPl: 'Tęczowa Bluza', labelEn: 'Rainbow Hoodie', emoji: '🌈', color: '#ec4899', shopPrice: 12 },
  { id: 'outfit_astronaut', slot: 'outfit', labelPl: 'Skafander Kosmonauty', labelEn: 'Space Suit', emoji: '👨‍🚀', color: '#e2e8f0', shopPrice: 18 },
  { id: 'outfit_forest_cloak', slot: 'outfit', labelPl: 'Peleryna Leśnego Elfa', labelEn: 'Forest Cloak', emoji: '🍃', color: '#15803d', shopPrice: 15 },
  { id: 'outfit_star_dress', slot: 'outfit', labelPl: 'Gwiezdna Sukienka', labelEn: 'Starry Dress', emoji: '✨', color: '#6366f1', shopPrice: 20 },

  // Czapki (hats)
  { id: 'hat_none', slot: 'hat', labelPl: 'Bez czapki', labelEn: 'No hat', emoji: '🚫', color: 'transparent', starter: true },
  { id: 'hat_cap', slot: 'hat', labelPl: 'Czapka z daszkiem', labelEn: 'Cap', emoji: '🧢', color: '#2563eb', starter: true },
  { id: 'hat_helmet', slot: 'hat', labelPl: 'Kask Kierowcy', labelEn: 'Racing Helmet', emoji: '🪖', color: '#ef4444' },
  { id: 'hat_crown', slot: 'hat', labelPl: 'Złota Korona', labelEn: 'Gold Crown', emoji: '👑', color: '#f59e0b' },
  { id: 'hat_winter', slot: 'hat', labelPl: 'Zimowa Czapka', labelEn: 'Winter Hat', emoji: '🧶', color: '#06b6d4' },
  { id: 'hat_wizard', slot: 'hat', labelPl: 'Kapelusz Czarodzieja', labelEn: 'Wizard Hat', emoji: '🧙', color: '#6d28d9', shopPrice: 14 },
  { id: 'hat_pirate', slot: 'hat', labelPl: 'Kapelusz Pirata', labelEn: 'Pirate Hat', emoji: '🏴‍☠️', color: '#1e293b', shopPrice: 12 },
  { id: 'hat_flower_crown', slot: 'hat', labelPl: 'Wianek z Kwiatów', labelEn: 'Flower Crown', emoji: '🌸', color: '#f472b6', shopPrice: 10 },
  { id: 'hat_explorer', slot: 'hat', labelPl: 'Kapelusz Odkrywcy', labelEn: 'Explorer Hat', emoji: '🤠', color: '#b45309', shopPrice: 8 },

  // Dodatki (accessories)
  { id: 'acc_none', slot: 'accessory', labelPl: 'Brak', labelEn: 'None', emoji: '🚫', color: 'transparent', starter: true },
  { id: 'acc_glasses', slot: 'accessory', labelPl: 'Okulary', labelEn: 'Glasses', emoji: '👓', color: '#1e293b', starter: true },
  { id: 'acc_goggles', slot: 'accessory', labelPl: 'Gogle Rajdowe', labelEn: 'Goggles', emoji: '🥽', color: '#f97316' },
  { id: 'acc_scarf', slot: 'accessory', labelPl: 'Czerwony Szalik', labelEn: 'Red Scarf', emoji: '🧣', color: '#e11d48' },
  { id: 'acc_sunglasses', slot: 'accessory', labelPl: 'Okulary Przeciwsłoneczne', labelEn: 'Sunglasses', emoji: '🕶️', color: '#0f172a', shopPrice: 6 },
  { id: 'acc_star_glasses', slot: 'accessory', labelPl: 'Gwiazdkowe Okulary', labelEn: 'Star Glasses', emoji: '🤩', color: '#f59e0b', shopPrice: 10 },
  { id: 'acc_bowtie', slot: 'accessory', labelPl: 'Czerwona Muszka', labelEn: 'Red Bow Tie', emoji: '🎀', color: '#e11d48', shopPrice: 6 },
  { id: 'acc_wings', slot: 'accessory', labelPl: 'Skrzydła Wróżki', labelEn: 'Fairy Wings', emoji: '🧚', color: '#38bdf8', shopPrice: 22 },

  // Zwierzaki (pets)
  { id: 'pet_none', slot: 'pet', labelPl: 'Bez zwierzaka', labelEn: 'No pet', emoji: '🚫', color: 'transparent', starter: true },
  { id: 'pet_cat', slot: 'pet', labelPl: 'Kotek', labelEn: 'Cat', emoji: '🐱', color: '#fbbf24', starter: true },
  { id: 'pet_dog', slot: 'pet', labelPl: 'Piesek', labelEn: 'Dog', emoji: '🐶', color: '#b45309' },
  { id: 'pet_dragon', slot: 'pet', labelPl: 'Mały Smok', labelEn: 'Baby Dragon', emoji: '🐲', color: '#10b981' },
  { id: 'pet_owl', slot: 'pet', labelPl: 'Mądra Sowa', labelEn: 'Owl', emoji: '🦉', color: '#7c3aed' },
  { id: 'pet_fox', slot: 'pet', labelPl: 'Leśny Lisek', labelEn: 'Forest Fox', emoji: '🦊', color: '#ea580c', shopPrice: 12 },
  { id: 'pet_unicorn', slot: 'pet', labelPl: 'Jednorożec', labelEn: 'Unicorn', emoji: '🦄', color: '#d946ef', shopPrice: 25 },
  { id: 'pet_bunny', slot: 'pet', labelPl: 'Króliczek', labelEn: 'Bunny', emoji: '🐰', color: '#f472b6', shopPrice: 8 },
  { id: 'pet_butterfly', slot: 'pet', labelPl: 'Złoty Motylek', labelEn: 'Butterfly', emoji: '🦋', color: '#0ea5e9', shopPrice: 10 },
];

export const STARTER_ITEMS = AVATAR_ITEMS.filter((i) => i.starter).map((i) => i.id);

export function getRewardableItems(unlockedItems: string[]): AvatarItemDef[] {
  return AVATAR_ITEMS.filter(
    (i) => !i.starter && !i.shopPrice && !unlockedItems.includes(i.id)
  );
}

export function getShopItems(): AvatarItemDef[] {
  return AVATAR_ITEMS.filter(
    (i) => typeof i.shopPrice === 'number' && i.shopPrice > 0
  );
}

export type PurchaseShopResult =
  | { ok: true; profile: PlayerProfile; item: AvatarItemDef }
  | {
      ok: false;
      reason: 'not_found' | 'not_for_sale' | 'already_owned' | 'insufficient_stars';
    };

export function purchaseShopItem(
  profile: PlayerProfile,
  itemId: string
): PurchaseShopResult {
  const item = AVATAR_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'not_found' };
  if (!item.shopPrice || item.shopPrice <= 0) {
    return { ok: false, reason: 'not_for_sale' };
  }
  if (profile.unlockedItems.includes(item.id)) {
    return { ok: false, reason: 'already_owned' };
  }
  if (profile.stars < item.shopPrice) {
    return { ok: false, reason: 'insufficient_stars' };
  }

  return {
    ok: true,
    item,
    profile: {
      ...profile,
      stars: profile.stars - item.shopPrice,
      unlockedItems: [...profile.unlockedItems, item.id],
      avatar: {
        ...profile.avatar,
        [item.slot]: item.id,
      },
    },
  };
}
