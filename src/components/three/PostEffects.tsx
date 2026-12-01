import React from 'react';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';

export const PostEffects: React.FC = () => {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        intensity={0.35}
        luminanceThreshold={0.75}
        luminanceSmoothing={0.25}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.55} />
      <Noise opacity={0.025} />
    </EffectComposer>
  );
};
