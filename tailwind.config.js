/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        peymano: {
          bg: '#100F0E',
          surface: '#171513',
          card: '#201C19',
          elevated: '#28221E',
          orange: '#FF784D',
          coral: '#FFA06D',
          hover: '#FF8861',
          text: '#F7F4F1',
          muted: '#AAA19A',
          subtle: '#77706A',
          border: 'rgba(255, 255, 255, 0.08)',
          borderStrong: 'rgba(255, 255, 255, 0.16)',
          success: '#35B982',
          warning: '#F2B84B',
          error: '#E45E58',
        }
      },
      fontFamily: {
        sans: ['Kalameh', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Lahzeh', 'Kalameh', 'sans-serif'],
        body: ['Kalameh', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 25px -5px rgba(255, 120, 77, 0.25)',
        glowLg: '0 0 40px -10px rgba(255, 120, 77, 0.35)',
        card: '0 4px 20px -2px rgba(0, 0, 0, 0.5)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'orange-gradient': 'linear-gradient(135deg, #FF784D 0%, #FFA06D 100%)',
      }
    },
  },
  plugins: [],
}
