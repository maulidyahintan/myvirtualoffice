// Two characters in one gesture (Mother holding a child's shoulder, drying his face, hugging him) belong in
// one picture: the camera aims at the middle between their faces whenever it means to frame either of them,
// so a close shot of the speaking Mother no longer cuts the child off (most visible in narrow Shorts). Pure,
// unit-tested.

export interface FacePoint {
  x: number;
  y: number;
}

/** The faces as the camera should see them: each pair (indices into `faces`) aimed at as its middle. */
export function framePairs(faces: readonly FacePoint[], pairs: readonly (readonly [number, number])[]): FacePoint[] {
  const framed = faces.map((face) => ({ ...face }));
  for (const [a, b] of pairs) {
    if (!faces[a] || !faces[b] || a === b) continue;
    const middle = { x: (faces[a].x + faces[b].x) / 2, y: (faces[a].y + faces[b].y) / 2 };
    framed[a] = middle;
    framed[b] = { ...middle };
  }
  return framed;
}

/** Room kept between a character and the edge of the stage (stage px). */
export const STAGE_EDGE_MARGIN_PX = 40;

/**
 * Shift Mother and the child standing at her right together so the child stays on the stage (the narrow Shorts
 * stage could push him past its right edge): how far both move left (0 when he fits).
 */
export function pairShiftToFit(childX: number, childHalfWidth: number, stageWidth: number): number {
  const overflow = childX + childHalfWidth + STAGE_EDGE_MARGIN_PX - stageWidth;
  return overflow > 0 ? overflow : 0;
}
