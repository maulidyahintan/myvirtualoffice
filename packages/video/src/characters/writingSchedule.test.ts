import { describe, expect, it } from 'vitest';
import {
  CYCLE_FRAMES,
  PAPER,
  SCHEDULE,
  WRITE_FRAMES,
  crayonColor,
  currentItem,
  glanceAtMother,
  itemProgress,
  nodDipPx,
  scheduleArms,
  scheduleCrayonTip,
  scheduleHead,
  visibleSchedule,
} from './writingSchedule';
import { CRAYON_TIP } from './drawingWithCrayon';
import { rightArmGrip } from './stackingBlocks';

const WHOLE_ACTION = CYCLE_FRAMES * (SCHEDULE.length + 1);
const MID_WRITING = WRITE_FRAMES / 2;
const MID_GLANCE = WRITE_FRAMES + (CYCLE_FRAMES - WRITE_FRAMES) / 2;

describe('SCHEDULE', () => {
  it('draws a television, a ball, a broom and the Qur\'an, in that order', () => {
    expect(SCHEDULE.map((item) => item.name)).toEqual(['television', 'ball', 'broom', 'quran']);
  });
});

describe('glanceAtMother', () => {
  it('keeps the head bowed while drawing and turns it to Mother after each picture', () => {
    expect(glanceAtMother(MID_WRITING)).toBe(0);
    expect(glanceAtMother(MID_GLANCE)).toBe(1);
    expect(glanceAtMother(CYCLE_FRAMES + MID_WRITING)).toBe(0);
  });

  it('turns the head softly, without jumps between frames', () => {
    for (let f = 1; f < WHOLE_ACTION; f++) expect(Math.abs(glanceAtMother(f) - glanceAtMother(f - 1))).toBeLessThan(0.15);
  });
});

describe('itemProgress', () => {
  it('draws one picture per drawing spell and none while looking at Mother', () => {
    expect(itemProgress(0, 0)).toBe(0);
    expect(itemProgress(MID_WRITING, 0)).toBeCloseTo(0.5);
    expect(itemProgress(MID_GLANCE, 0)).toBe(1);
    expect(itemProgress(MID_GLANCE, 1)).toBe(0);
    expect(currentItem(CYCLE_FRAMES + MID_WRITING)).toBe(1);
  });

  it('finishes the whole schedule and keeps it on the paper', () => {
    const done = CYCLE_FRAMES * SCHEDULE.length;
    for (let i = 0; i < SCHEDULE.length; i++) expect(itemProgress(done, i)).toBe(1);
    expect(visibleSchedule(Number.POSITIVE_INFINITY)).toHaveLength(SCHEDULE.length);
  });

  it('only ever adds lines to the paper', () => {
    const lines = (f: number) => visibleSchedule(f).reduce((sum, item) => sum + item.lines.flat().length, 0);
    for (let f = 1; f < WHOLE_ACTION; f++) expect(lines(f)).toBeGreaterThanOrEqual(lines(f - 1));
  });
});

describe('crayonColor', () => {
  it('switches to each picture\'s own crayon colour', () => {
    expect(crayonColor(MID_WRITING)).toBe(SCHEDULE[0].color);
    expect(crayonColor(CYCLE_FRAMES * 3 + MID_WRITING)).toBe(SCHEDULE[3].color);
  });
});

describe('scheduleCrayonTip', () => {
  it('stays on the paper the whole time', () => {
    for (let f = 0; f < WHOLE_ACTION; f++) {
      const tip = scheduleCrayonTip(f, f);
      expect(tip.y).toBeGreaterThanOrEqual(PAPER.topY);
      expect(tip.y).toBeLessThanOrEqual(PAPER.bottomY);
      expect(tip.x).toBeGreaterThan(PAPER.bottomLeftX);
      expect(tip.x).toBeLessThan(PAPER.topRightX);
    }
  });

  it('moves the crayon gently, also from one picture to the next', () => {
    // well under 2% of the 400 px rig per frame
    const maxStepPx = 4;
    for (let f = 1; f < WHOLE_ACTION; f++) {
      const a = scheduleCrayonTip(f - 1, f - 1);
      const b = scheduleCrayonTip(f, f);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(maxStepPx);
    }
  });

  it('holds the crayon still while he looks at Mother', () => {
    expect(scheduleCrayonTip(MID_GLANCE, MID_GLANCE)).toEqual(scheduleCrayonTip(MID_GLANCE, MID_GLANCE + 3));
  });
});

describe('scheduleArms', () => {
  it('puts the crayon tip in the front hand exactly where the schedule is drawn', () => {
    for (let f = 0; f < WHOLE_ACTION; f += 5) {
      const grip = rightArmGrip(scheduleArms(f, f).kanan);
      const tip = scheduleCrayonTip(f, f);
      expect(grip.x + CRAYON_TIP.x).toBeCloseTo(tip.x, 3);
      expect(grip.y + CRAYON_TIP.y).toBeCloseTo(tip.y, 3);
    }
  });

  it('keeps the other hand resting on the lap', () => {
    expect(Math.abs(scheduleArms(0, 0).kiri.bahu)).toBeLessThan(10);
  });
});

describe('scheduleHead', () => {
  it('looks down at the paper while drawing and turns to Mother\'s side while looking at her', () => {
    const writing = scheduleHead(MID_WRITING, -1);
    const glancing = scheduleHead(MID_GLANCE, -1);
    expect(writing.gazeY).toBeGreaterThan(0);
    expect(glancing.gazeY).toBeLessThan(writing.gazeY);
    expect(glancing.gazeX).toBe(-1);
    expect(glancing.tiltDeg).toBeLessThan(0);
    expect(scheduleHead(MID_GLANCE, 1).gazeX).toBe(1);
  });

  it('looks at the viewer without tilting when Mother is not there', () => {
    const glancing = scheduleHead(MID_GLANCE, 0);
    expect(glancing.gazeX).toBe(0);
    expect(glancing.tiltDeg).toBe(0);
  });

  it('nods softly a couple of times only while looking at Mother', () => {
    expect(nodDipPx(MID_WRITING)).toBe(0);
    let nods = 0;
    for (let f = WRITE_FRAMES + 1; f < CYCLE_FRAMES; f++) {
      const before = nodDipPx(f - 1) - nodDipPx(f - 2);
      const after = nodDipPx(f) - nodDipPx(f - 1);
      if (before > 0 && after <= 0) nods++;
      expect(Math.abs(after)).toBeLessThan(1);
    }
    expect(nods).toBe(2);
  });
});
