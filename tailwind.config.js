/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        jcb: {
          yellow: '#FACC15',
          gold: '#F5B800',
          amber: '#D97706',
          orange: '#EA580C',
          soil: '#7C4A24',
          grass: '#4D9E3F',
          sky: '#4FA8FF',
          dark: '#12161F',
          charcoal: '#1B212E',
          steel: '#2A3346',
          concrete: '#94A3B8',
        },
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', '"Silkscreen"', 'ui-monospace', 'monospace'],
        arcade: ['"Silkscreen"', '"VT323"', 'ui-monospace', 'monospace'],
        mono: ['"VT323"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['"Silkscreen"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        pixel: '4px 4px 0px #090b10',
        'pixel-lg': '6px 6px 0px #090b10',
        'pixel-yellow': '0 4px 0 #b45309, 4px 6px 0 #090b10',
      },
    },
  },
  plugins: [],
};
