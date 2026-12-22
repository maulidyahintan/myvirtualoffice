import { describe, expect, it } from 'vitest';
import { frontPalm } from './scratchingHead';
import {
  PHASE_FRAMES,
  TAP_WATER_X,
  cleanSparkle,
  palmTargets,
  phaseStart,
  proudAmount,
  sudsAmount,
  tapFlow,
  washingHandsMotion,
  washingPhase,
} from './washingHands';

const FRONT_SHOULDER = { x: 164, y: 216 };
const middleOf = (phase: Parameters<typeof phaseStart>[0]) => phaseStart(phase) + PHASE_FRAMES[phase] / 2;
const SHOWN = phaseStart('showing') + 120;

describe('washingPhase', () => {
  it('wets, scrubs the palms, scrubs the fingers, rinses and then shows the hands, in that order', () => {
    expect(washingPhase(0).phase).toBe('wetting');
    expect(washingPhase(middleOf('scrubbing-palms')).phase).toBe('scrubbing-palms');
    expect(washingPhase(middleOf('scrubbing-fingers')).phase).toBe('scrubbing-fingers');
    expect(washingPhase(middleOf('rinsing')).phase).toBe('rinsing');
    expect(washingPhase(SHOWN).phase).toBe('showing');
  });

  it('keeps showing the clean hands once done, without starting over', () => {
    expect(washingPhase(SHOWN * 10).phase).toBe('showing');
  });
});

describe('tapFlow', () => {
  it('runs the water while wetting and rinsing', () => {
    expect(tapFlow(0)).toBe(1);
    expect(tapFlow(middleOf('rinsing'))).toBe(1);
  });

  it('turns the tap off while scrubbing and after washing, to save water', () => {
    expect(tapFlow(middleOf('scrubbing-fingers'))).toBe(0);
    expect(tapFlow(SHOWN)).toBe(0);
  });

  it('opens and closes the tap gradually', () => {
    for (let f = 0; f < SHOWN; f++) expect(Math.abs(tapFlow(f + 1) - tapFlow(f))).toBeLessThan(0.1);
  });
});

describe('sudsAmount', () => {
  it('has no lather on wet hands before scrubbing', () => {
    expect(sudsAmount(0)).toBe(0);
  });

  it('builds a full lather by the time the fingers are scrubbed', () => {
    expect(sudsAmount(middleOf('scrubbing-palms'))).toBeGreaterThan(0);
    expect(sudsAmount(middleOf('scrubbing-fingers'))).toBe(1);
  });

  it('rinses all the lather away before the hands are shown', () => {
    expect(sudsAmount(phaseStart('showing') - 1)).toBe(0);
    expect(sudsAmount(SHOWN)).toBe(0);
  });

  it('changes smoothly from frame to frame', () => {
    for (let f = 0; f < SHOWN; f++) expect(Math.abs(sudsAmount(f + 1) - sudsAmount(f))).toBeLessThan(0.1);
  });
});

describe('palmTargets', () => {
  it('holds both palms in the stream of water while wetting', () => {
    const { back, front } = palmTargets('wetting', 0);
    expect(Math.abs(back.x - TAP_WATER_X)).toBeLessThan(15);
    expect(Math.abs(front.x - TAP_WATER_X)).toBeLessThan(15);
  });

  it('lifts both palms up beside the head when showing them', () => {
    const { back, front } = palmTargets('showing', 0);
    expect(back.y).toBeLessThan(FRONT_SHOULDER.y);
    expect(front.y).toBeLessThan(FRONT_SHOULDER.y);
    expect(back.x).toBeLessThan(front.x);
  });
});

describe('washingHandsMotion', () => {
  it('brings the front palm to the water while wetting', () => {
    const palm = frontPalm(washingHandsMotion(0, 0).kanan, FRONT_SHOULDER);
    const target = palmTargets('wetting', 0).front;
    expect(Math.hypot(palm.x - target.x, palm.y - target.y)).toBeLessThan(2);
  });

  it('raises the front palm above the shoulder when showing the clean hands', () => {
    const palm = frontPalm(washingHandsMotion(SHOWN, 0).kanan, FRONT_SHOULDER);
    expect(palm.y).toBeLessThan(FRONT_SHOULDER.y - 40);
  });

  it('looks down at the hands while washing and turns to Mother with a proud look afterwards', () => {
    const washing = washingHandsMotion(middleOf('scrubbing-palms'), -1);
    const showing = washingHandsMotion(SHOWN, -1);
    expect(washing.gazeY).toBeGreaterThan(0.5);
    expect(washing.proud).toBe(0);
    expect(showing.gazeX).toBe(-1);
    expect(showing.proud).toBe(1);
  });

  it('moves the arms smoothly, without jerks', () => {
    for (let f = 0; f < SHOWN; f++) {
      const a = washingHandsMotion(f, 0);
      const b = washingHandsMotion(f + 1, 0);
      expect(Math.abs(b.kanan.bahu - a.kanan.bahu)).toBeLessThan(8);
      expect(Math.abs(b.kiri.bahu - a.kiri.bahu)).toBeLessThan(8);
    }
  });
});

describe('cleanSparkle', () => {
  it('shows no sparkles while washing', () => {
    expect(cleanSparkle(middleOf('rinsing'), 0)).toBe(0);
  });

  it('twinkles softly without ever vanishing once the hands are shown', () => {
    for (let f = SHOWN; f < SHOWN + 200; f++) expect(cleanSparkle(f, 1)).toBeGreaterThan(0.4);
    expect(proudAmount(SHOWN)).toBe(1);
  });
});
