import React from 'react';
import { Loop, OffthreadVideo, staticFile } from 'remotion';
import type { BackgroundVideo } from '@kantor/shared/types';

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

/**
 * A painted Motlab background in place of the drawn one: a looping clip filling the stage, so the camera moves,
 * the 2.5D tilt and the characters in front work exactly as with the drawn backgrounds.
 */
export const VideoBackdrop: React.FC<{ video: BackgroundVideo }> = ({ video }) => (
  <Loop durationInFrames={video.frames} layout="none">
    <OffthreadVideo src={staticFile(video.src)} muted style={{ position: 'absolute', left: 0, top: 0, width: STAGE_WIDTH, height: STAGE_HEIGHT }} />
  </Loop>
);
