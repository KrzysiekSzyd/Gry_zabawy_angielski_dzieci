import { describe, expect, it } from 'vitest';
import {
  KITCHEN_PROPS,
  TRACK_FEATURES,
  TRACK_HALF_WIDTH,
  TRACK_LENGTH,
  TRACK_POINTS,
  WORLD_H,
  WORLD_W,
  createStarSpawns,
  findNearestTrackPoint,
} from '../kitchenTrack';

describe('kitchenTrack', () => {
  it('generates a closed, non-degenerate track loop inside world bounds', () => {
    expect(TRACK_POINTS.length).toBeGreaterThan(100);
    expect(TRACK_LENGTH).toBeGreaterThan(2500);

    for (const p of TRACK_POINTS) {
      expect(p.x).toBeGreaterThan(TRACK_HALF_WIDTH);
      expect(p.x).toBeLessThan(WORLD_W - TRACK_HALF_WIDTH);
      expect(p.y).toBeGreaterThan(TRACK_HALF_WIDTH);
      expect(p.y).toBeLessThan(WORLD_H - TRACK_HALF_WIDTH);
      expect(Math.hypot(p.tx, p.ty)).toBeCloseTo(1, 3);
      expect(Math.hypot(p.nx, p.ny)).toBeCloseTo(1, 3);
    }
  });

  it('keeps solid kitchen props off the playable road surface', () => {
    for (const prop of KITCHEN_PROPS) {
      if (!prop.solid) continue;
      const nearest = findNearestTrackPoint(prop.x, prop.y);
      // Co najmniej promień rekwizytu + bezpieczny pas jezdni od osi toru
      expect(nearest.dist, `prop ${prop.id} overlaps track`).toBeGreaterThan(
        prop.radius + TRACK_HALF_WIDTH - 10
      );
    }
  });

  it('places track features and collectible stars inside the road bounds', () => {
    for (const feat of TRACK_FEATURES) {
      const nearest = findNearestTrackPoint(feat.x, feat.y, feat.segIndex);
      expect(nearest.dist).toBeLessThan(TRACK_HALF_WIDTH);
    }

    const stars = createStarSpawns();
    expect(stars.length).toBeGreaterThanOrEqual(8);
    for (const star of stars) {
      const nearest = findNearestTrackPoint(star.x, star.y, star.segIndex);
      expect(nearest.dist).toBeLessThan(TRACK_HALF_WIDTH);
    }
  });
});
