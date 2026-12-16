import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress } from '../../animations/motion';
import { AudioManager } from '../../components/AudioManager';
import { Logo } from '../../components/Logo';
import { launchSoundEvents } from '../../audio/launchAudio';
import { useDisplayFonts } from '../../utils/fonts';
import type { LaunchCaseProps } from './config';
import { LAUNCH_TIMING as T } from './config';
import { Backdrop, type Palette } from './shared';
import { HookScene } from './HookScene';
import { BogoReveal } from './BogoReveal';
import { Anticipation } from './Anticipation';
import { CaseOpening } from './CaseOpening';
import { RewardCards } from './RewardCards';
import { RewardShowcase } from './RewardShowcase';
import { GrandBackdrop, GrandReward } from './GrandReward';
import { BrandOutro } from './BrandOutro';

/** "03 — The Launch Case" — official case, official reward art, Plus Jakarta Sans. */
export const LaunchCase: React.FC<LaunchCaseProps & { __externalAudio?: boolean }> = (props) => {
  const ready = useDisplayFonts();
  const frame = useCurrentFrame();
  const cc = props.caseColors;
  const events = useMemo(() => launchSoundEvents(props.rewards.items.length), [props.rewards.items.length]);
  const pal: Palette = { plain: '#FFFFFF', aqua: cc.glow, gold: cc.gold, glow: cc.glow };
  const goldAmt = progress(frame, T.bogo.start, T.bogo.start + 30, EASE.linear) * (1 - progress(frame, T.anticipation.start, T.anticipation.start + 30, EASE.linear)) + progress(frame, T.grand.start - 20, T.grand.start + 20, EASE.linear) * (1 - progress(frame, T.outro.start, T.outro.start + 30, EASE.linear));
  // Persistent small logo at the top (inside the safe zone) until the outro lock-up takes over.
  const logoOut = progress(frame, T.outro.start - 14, T.outro.start, EASE.in);
  return (
    <AbsoluteFill style={{ background: cc.background, overflow: 'hidden' }}>
      <Backdrop bg={cc.background} glow={cc.glow} gold={cc.gold} shell={cc.shell} goldAmt={goldAmt} />
      {ready && (
        <>
          <CaseOpening p={props} />
          <GrandBackdrop pal={pal} />
          <RewardCards rewards={props.rewards.items} topIndex={props.grand.rewardIndex} glow={cc.glow} gold={cc.gold} />
          <HookScene p={props} pal={pal} />
          <BogoReveal p={props} pal={pal} />
          <Anticipation p={props} pal={pal} />
          <RewardShowcase p={props} pal={pal} />
          <GrandReward p={props} pal={pal} />
          <BrandOutro p={props} pal={pal} />
          {logoOut < 1 && (
            <div style={{ position: 'absolute', left: 0, right: 0, top: 236, display: 'flex', justifyContent: 'center', opacity: 1 - logoOut }}>
              <Logo brand={props.brand} color="#FFFFFF" size={78} onDark layout="horizontal" draw={progress(frame, -10, 14, EASE.out)} wordReveal={progress(frame, -10, 14, EASE.out)} />
            </div>
          )}
        </>
      )}
      {!props.__externalAudio && <AudioManager events={events} mix={props.audio} />}
    </AbsoluteFill>
  );
};
