/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#100F0E',
        surface: '#171513',
        card: '#201C19',
        elevated: '#28221E',
        accent: { DEFAULT: '#FF784D', soft: '#FFA06D', deep: '#E45F32' },
        ink: { DEFAULT: '#F7F4F1', secondary: '#AAA19A', muted: '#77706A' },
        ok: '#35B982',
        warn: '#F2B84B',
        danger: '#E45E58',
      },
      fontFamily: {
        display: ['Lahzeh', 'Kalameh', 'system-ui', 'sans-serif'],
        sans: ['Kalameh', 'Lahzeh', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        xl: '16px',
        '2xl': '20px',
        '3xl': '26px',
        '4xl': '34px',
      },
      boxShadow: {
        card: '0 1px 0 rgba(255,255,255,0.04) inset, 0 18px 40px -24px rgba(0,0,0,0.9)',
        glow: '0 16px 40px -18px rgba(255,120,77,0.55)',
        soft: '0 10px 30px -20px rgba(0,0,0,0.8)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        shimmer: { '100%': { transform: 'translateX(-100%)' } },
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgba(228,94,88,0.5)' }, '70%': { boxShadow: '0 0 0 14px rgba(228,94,88,0)' }, '100%': { boxShadow: '0 0 0 0 rgba(228,94,88,0)' } },
      },
      animation: {
        'fade-up': 'fade-up .35s cubic-bezier(.22,1,.36,1) both',
        'pulse-ring': 'pulseRing 1.8s infinite',
      },
    },
  },
  plugins: [],
};
