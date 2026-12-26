/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        botanical: {
          950: '#071B20',
          900: '#0B252B',
          800: '#11343C',
          700: '#194750',
          600: '#225D66',
        },
        ivory: {
          50: '#FDFCF9',
          100: '#FAF8F3',
          200: '#EFECE4',
          300: '#E3DDD1',
        },
        gold: {
          400: '#E2B768',
          500: '#C5933E',
          600: '#9E7328',
        },
        cyanGlow: {
          300: '#6EE2CF',
          400: '#3CCDB8',
          500: '#23A894',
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
