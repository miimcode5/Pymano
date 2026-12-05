/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#100F0E',
        'bg-2': '#171513',
        card: '#201C19',
        surface: '#28221E',
        accent: '#FF784D',
        'accent-2': '#FFA06D',
        ink: '#F7F4F1',
        'ink-2': '#AAA19A',
        muted: '#77706A',
        ok: '#35B982',
        warn: '#F2B84B',
        danger: '#E45E58',
      },
      borderColor: { DEFAULT: 'rgba(255,255,255,0.08)' },
      fontFamily: {
        display: ['Lahzeh', 'Tahoma', 'sans-serif'],
        sans: ['Kalameh', 'Tahoma', 'sans-serif'],
      },
      borderRadius: { xl2: '1.25rem', xl3: '1.75rem' },
      boxShadow: {
        soft: '0 18px 45px -22px rgba(0,0,0,0.85)',
        glow: '0 12px 40px -12px rgba(255,120,77,0.45)',
      },
      backgroundImage: {
        'brand-line': 'linear-gradient(90deg,#FF784D 0%,#FFA06D 100%)',
        'brand-soft': 'radial-gradient(120% 140% at 80% 0%, rgba(255,120,77,0.20) 0%, rgba(255,120,77,0) 60%)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(10px)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: { 'fade-up': 'fade-up .5s ease both', shimmer: 'shimmer 1.6s linear infinite' },
    },
  },
  plugins: [],
}
