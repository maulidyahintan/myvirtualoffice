import { describe, expect, it } from 'vitest';
import {
  ASLEEP_FRAME,
  BITE_FRAME,
  CLOTH_ON_BED,
  CLOTH_ON_FLOOR,
  DROP_END_FRAME,
  MOUTH_REST,
  REACH_SHIFT_PX,
  SNEEZE_FRAME,
  STARTLE_FRAME,
  TUG_END_FRAME,
  WHISKER_WIGGLE_FRAMES,
  bodyShift,
  clothShape,
  coldCompressPose,
  dripFalls,
  eyesShutForSneeze,
  furFluff,
  headBow,
  isClothCarried,
  mouthPosition,
  sneezeWord,
  standingOpacity,
  startleLift,
  whiskerWiggle,
} from './coldCompress';

const END_FRAME = SNEEZE_FRAME + 120;
const frames = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('reaching for the cloth', () => {
  it('starts standing normally in its place', () => {
    const pose = coldCompressPose(0);
    expect(pose.bodyX).toBeCloseTo(0);
    expect(pose.headBowPx).toBeCloseTo(0);
    expect(pose.standingOpacity).toBe(1);
  });

  it('brings the mouth right to the cloth end on the bed edge when it bites', () => {
    expect(bodyShift(BITE_FRAME)).toBeCloseTo(-REACH_SHIFT_PX);
    const mouth = mouthPosition(BITE_FRAME);
    expect(mouth.x).toBeCloseTo(CLOTH_ON_BED.grip.x);
    expect(mouth.y).toBeCloseTo(CLOTH_ON_BED.grip.y);
  });

  it('leaves the cloth lying on the bed until it bites', () => {
    expect(clothShape(BITE_FRAME - 1)).toEqual(CLOTH_ON_BED);
  });
});

describe('tugging the cloth down', () => {
  it('keeps the cloth end in the mouth while backing away', () => {
    const mid = Math.round((BITE_FRAME + TUG_END_FRAME) / 2);
    expect(clothShape(mid).grip).toEqual(mouthPosition(mid));
  });

  it('walks back to its own place with the head lowered again', () => {
    expect(bodyShift(TUG_END_FRAME)).toBeCloseTo(0);
    expect(headBow(TUG_END_FRAME)).toBeCloseTo(0);
    expect(coldCompressPose(TUG_END_FRAME - 10).step).not.toBeNull();
    expect(coldCompressPose(TUG_END_FRAME).step).toBeNull();
  });

  it('carries the cloth only from the bite until it lies on the floor', () => {
    expect(isClothCarried(BITE_FRAME - 1)).toBe(false);
    expect(isClothCarried(BITE_FRAME)).toBe(true);
    expect(isClothCarried(DROP_END_FRAME)).toBe(false);
  });

  it('lets drops fall from the wet cloth only while carrying it', () => {
    expect(dripFalls(BITE_FRAME - 1)).toEqual([]);
    expect(dripFalls(BITE_FRAME + 5).length).toBeGreaterThan(0);
    expect(dripFalls(DROP_END_FRAME)).toEqual([]);
  });

  it('lays the cloth flat on the floor, the head bowing down and back up', () => {
    expect(clothShape(DROP_END_FRAME)).toEqual(CLOTH_ON_FLOOR);
    expect(headBow(Math.round((TUG_END_FRAME + DROP_END_FRAME) / 2))).toBeGreaterThan(40);
    expect(headBow(DROP_END_FRAME)).toBeCloseTo(0);
  });

  it('moves the cloth smoothly without sudden jumps', () => {
    for (const f of frames(DROP_END_FRAME + 5)) {
      const a = clothShape(f);
      const b = clothShape(f + 1);
      expect(Math.hypot(b.far.x - a.far.x, b.far.y - a.far.y)).toBeLessThan(12);
      expect(Math.hypot(b.grip.x - a.grip.x, b.grip.y - a.grip.y)).toBeLessThan(12);
    }
  });
});

describe('sleeping on the cloth', () => {
  it('softly turns into the curled-up sleeping cat after laying the cloth down', () => {
    expect(standingOpacity(DROP_END_FRAME)).toBe(1);
    expect(standingOpacity(ASLEEP_FRAME)).toBe(0);
    expect(standingOpacity(STARTLE_FRAME - 1)).toBe(0);
  });

  it('never fades faster than a soft step per frame', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(standingOpacity(f + 1) - standingOpacity(f))).toBeLessThan(0.35);
  });

  it('stays calm with smooth fur while asleep', () => {
    const pose = coldCompressPose(STARTLE_FRAME - 1);
    expect(pose.fluff).toBe(0);
    expect(pose.surprised).toBe(false);
  });
});

describe('startling at the cold', () => {
  it('stands up again with a small jump and is surprised', () => {
    expect(standingOpacity(STARTLE_FRAME + 10)).toBe(1);
    expect(startleLift(STARTLE_FRAME + 9)).toBeGreaterThan(20);
    expect(startleLift(STARTLE_FRAME + 30)).toBe(0);
    expect(coldCompressPose(STARTLE_FRAME + 5).surprised).toBe(true);
  });

  it('puffs the fur up through the sneeze and lets it settle afterwards', () => {
    expect(furFluff(STARTLE_FRAME + 10)).toBe(1);
    expect(furFluff(SNEEZE_FRAME)).toBe(1);
    expect(furFluff(END_FRAME)).toBe(0);
  });
});

describe('the little sneeze', () => {
  it('squeezes the eyes shut only around the sneeze', () => {
    expect(eyesShutForSneeze(STARTLE_FRAME + 10)).toBe(false);
    expect(eyesShutForSneeze(SNEEZE_FRAME)).toBe(true);
    expect(eyesShutForSneeze(SNEEZE_FRAME + 30)).toBe(false);
  });

  it('dips the head a little forward with the sneeze and brings it back', () => {
    expect(headBow(SNEEZE_FRAME + 7)).toBeGreaterThan(8);
    expect(headBow(SNEEZE_FRAME + 30)).toBe(0);
  });

  it('wiggles the whiskers both ways after the sneeze, then holds them still', () => {
    const angles = frames(WHISKER_WIGGLE_FRAMES).map((f) => whiskerWiggle(SNEEZE_FRAME + f));
    expect(Math.max(...angles)).toBeGreaterThan(5);
    expect(Math.min(...angles)).toBeLessThan(-5);
    expect(whiskerWiggle(SNEEZE_FRAME - 1)).toBe(0);
    expect(whiskerWiggle(SNEEZE_FRAME + WHISKER_WIGGLE_FRAMES)).toBe(0);
  });

  it('shows the "Hatchi!" word only after the sneeze, floating up as it fades', () => {
    expect(sneezeWord(SNEEZE_FRAME - 1).visible).toBe(false);
    const early = sneezeWord(SNEEZE_FRAME + 5);
    const later = sneezeWord(SNEEZE_FRAME + 25);
    expect(early.visible).toBe(true);
    expect(later.rise).toBeGreaterThan(early.rise);
    expect(sneezeWord(SNEEZE_FRAME + 60).visible).toBe(false);
  });

  it('ends standing calmly in its place, mouth back at rest', () => {
    const pose = coldCompressPose(END_FRAME);
    expect(pose.surprised).toBe(false);
    expect(pose.whiskerDeg).toBe(0);
    expect(mouthPosition(END_FRAME).x).toBeCloseTo(MOUTH_REST.x);
    expect(mouthPosition(END_FRAME).y).toBeCloseTo(MOUTH_REST.y);
  });
});
