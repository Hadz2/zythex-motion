import React from 'react';
import { Composition, Folder } from 'remotion';
import { VIDEO } from './config/video';
import { ADS } from './compositions/registry';
import { Studio, calculateStudioMetadata, studioPropsFor } from './engine/Studio';
import { newDocument } from './engine/document';
import { VARIATIONS } from './engine/variations';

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
    {/* Preset variations: same component, different default copy. */}
    {VARIATIONS.map((v) => {
      const ad = ADS.find((a) => a.id === v.templateId)!;
      return (
        <Composition
          key={v.id}
          id={v.id}
          component={ad.component}
          durationInFrames={ad.durationInFrames}
          fps={VIDEO.fps}
          width={VIDEO.width}
          height={VIDEO.height}
          defaultProps={v.props}
        />
      );
    })}
    {/* Project renders from the editing studio (time-remapped, tuned, 30/60 fps). */}
    <Composition
      id="Studio"
      component={Studio}
      durationInFrames={660}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={studioPropsFor(newDocument('TheVault', { id: 'default' }))}
      calculateMetadata={calculateStudioMetadata}
    />
  </Folder>
);
