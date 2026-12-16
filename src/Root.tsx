import React from 'react';
import { Composition, Folder } from 'remotion';
import { VIDEO } from './config/video';
import { ADS } from './compositions/registry';

export const RemotionRoot: React.FC = () => (
  <Folder name="Zythex">
    {ADS.map((ad) => (
      <Composition
        key={ad.id}
        id={ad.id}
        component={ad.component}
        durationInFrames={ad.durationInFrames}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        defaultProps={ad.defaultProps as unknown as Record<string, unknown>}
      />
    ))}
  </Folder>
);
