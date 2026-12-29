/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'var(--theme-base, #0A0A0B)',
        surface: 'var(--theme-surface, #111114)',
        border: 'var(--theme-border, rgba(255, 255, 255, 0.08))',
        textMain: 'var(--theme-text, #EDEDED)',
        textMuted: 'var(--theme-text-muted, #8A8F98)',
        primary: 'var(--theme-accent, #FF7A1A)',
        primaryHover: 'var(--theme-accent, #FF7A1A)',
      },
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        serif: ['Instrument Serif', 'Playfair Display', 'Georgia', 'serif'],
        display: ['Instrument Serif', 'Playfair Display', 'serif'],
      },
      keyframes: {
        'scroll-line': {
          '0%': { transform: 'scaleX(0)', transformOrigin: 'left' },
          '50%': { transform: 'scaleX(1)', transformOrigin: 'left' },
          '50.1%': { transform: 'scaleX(1)', transformOrigin: 'right' },
          '100%': { transform: 'scaleX(0)', transformOrigin: 'right' },
        },
      },
      animation: {
        'scroll-line': 'scroll-line 2s cubic-bezier(0.86, 0, 0.07, 1) infinite',
      },
    },
  },
  plugins: [],
};
