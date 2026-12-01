import React from 'react';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { THEME_3D_CONFIG } from '@/config/theme3d';

export const PostEffects: React.FC = () => {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        intensity={THEME_3D_CONFIG.postprocessing.bloomIntensity}
        luminanceThreshold={THEME_3D_CONFIG.postprocessing.bloomThreshold}
        luminanceSmoothing={0.2}
      />
      <Vignette
        eskil={false}
        offset={0.25}
        darkness={THEME_3D_CONFIG.postprocessing.vignetteDarkness}
      />
      <Noise opacity={THEME_3D_CONFIG.postprocessing.noiseOpacity} />
    </EffectComposer>
  );
};
