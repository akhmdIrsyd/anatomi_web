/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        botanical: {
          950: '#071B1B',
          900: '#0B2524',
          800: '#103433',
          700: '#174846',
          600: '#1F5E5B',
        },
        ivory: {
          50: '#FCFBF8',
          100: '#FAF9F5',
          200: '#F2EFE8',
          300: '#E6E2D8',
        },
        gold: {
          500: '#B58D3D',
          600: '#9A752E',
        },
        cyanGlow: {
          400: '#38D9C0',
          500: '#1FB8A2',
        },
      },
      fontFamily: {
        serif: ['"Newsreader"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
