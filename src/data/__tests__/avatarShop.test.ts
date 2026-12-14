import { describe, expect, it } from 'vitest';
import { PlayerProfile } from '../../types/game';
import { DEFAULT_AVATAR } from '../../utils/storage';
import {
  AVATAR_ITEMS,
  STARTER_ITEMS,
  getRewardableItems,
  getShopItems,
  purchaseShopItem,
} from '../avatarItems';

function makeProfile(stars: number, unlocked: string[] = STARTER_ITEMS): PlayerProfile {
  return {
    id: 'test_hero',
    name: 'Lili',
    englishLevel: 2,
    avatar: { ...DEFAULT_AVATAR },
    unlockedItems: [...unlocked],
    stars,
    reviewWords: [],
    wordStats: {},
    missionsCompleted: 0,
  };
}

describe('avatarItems & Sklepik Leśnego Kupca', () => {
  it('zawiera 16 przedmiotów sklepowych po 4 w każdej kategorii', () => {
    const shop = getShopItems();
    expect(shop).toHaveLength(16);

    const bySlot = {
      outfit: shop.filter((i) => i.slot === 'outfit'),
      hat: shop.filter((i) => i.slot === 'hat'),
      accessory: shop.filter((i) => i.slot === 'accessory'),
      pet: shop.filter((i) => i.slot === 'pet'),
    };

    expect(bySlot.outfit).toHaveLength(4);
    expect(bySlot.hat).toHaveLength(4);
    expect(bySlot.accessory).toHaveLength(4);
    expect(bySlot.pet).toHaveLength(4);

    for (const item of shop) {
      expect(item.shopPrice).toBeGreaterThan(0);
      expect(item.starter).toBeFalsy();
      expect(item.labelEn.trim().length).toBeGreaterThan(0);
    }
  });

  it('izoluje przedmioty ze sklepiku od nagród ze skrzyń (getRewardableItems)', () => {
    const chestItems = getRewardableItems(STARTER_ITEMS);
    expect(chestItems).toHaveLength(11);
    expect(chestItems.every((i) => !i.starter && !i.shopPrice)).toBe(true);

    const shopIds = new Set(getShopItems().map((i) => i.id));
    expect(chestItems.some((i) => shopIds.has(i.id))).toBe(false);

    // Odblokowanie wszystkich 11 nagród ze skrzyni wyczerpuje skrzynie (nie wpada sklepik)
    const allChestIds = chestItems.map((i) => i.id);
    expect(getRewardableItems([...STARTER_ITEMS, ...allChestIds])).toEqual([]);

    // Łącznie 10 startowych + 11 ze skrzyń + 16 ze sklepiku = 37 elementów
    expect(AVATAR_ITEMS).toHaveLength(37);
  });

  it('kupuje przedmiot ze sklepiku, odejmuje gwiazdki, odblokowuje i od razu zakłada', () => {
    const profile = makeProfile(30);
    const res = purchaseShopItem(profile, 'acc_sunglasses');

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.profile.stars).toBe(24);
      expect(res.profile.unlockedItems).toContain('acc_sunglasses');
      expect(res.profile.avatar.accessory).toBe('acc_sunglasses');
    }
  });

  it('odrzuca zakup przy braku gwiazdek, duplikacie, przedmiocie nie-sklepowym i nieznanym ID', () => {
    const poor = makeProfile(5);
    expect(purchaseShopItem(poor, 'acc_sunglasses')).toEqual({
      ok: false,
      reason: 'insufficient_stars',
    });

    const richOwned = makeProfile(40, [...STARTER_ITEMS, 'hat_wizard']);
    expect(purchaseShopItem(richOwned, 'hat_wizard')).toEqual({
      ok: false,
      reason: 'already_owned',
    });

    const rich = makeProfile(40);
    expect(purchaseShopItem(rich, 'hat_crown')).toEqual({
      ok: false,
      reason: 'not_for_sale',
    });
    expect(purchaseShopItem(rich, 'outfit_green')).toEqual({
      ok: false,
      reason: 'not_for_sale',
    });
    expect(purchaseShopItem(rich, 'nonexistent_item')).toEqual({
      ok: false,
      reason: 'not_found',
    });
  });
});
