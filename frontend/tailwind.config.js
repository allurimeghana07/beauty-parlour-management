/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFBF9',
          100: '#FCF8F5',
          200: '#F5ECE6',
          300: '#EDE0D7',
        },
        blush: {
          50: '#FDF5F6',
          100: '#F6E4E7',
          200: '#EED0D5',
          300: '#E3B4BC',
        },
        rosegold: {
          400: '#C98F8E',
          500: '#B87A79',
          600: '#9E6362',
          700: '#854E4D',
        },
        champagne: {
          400: '#D4B696',
          500: '#C29B76',
        },
        espresso: {
          900: '#2E1F1B',
          800: '#3A2823',
          700: '#543E38',
          600: '#6D544D',
          500: '#8A726B',
          400: '#A9948E',
        },
        sand: '#E7DAD1',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(58, 40, 35, 0.08)',
        card: '0 12px 35px -16px rgba(58, 40, 35, 0.12)',
        glow: '0 10px 25px -8px rgba(184, 122, 121, 0.35)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease-out forwards',
        'fade-in': 'fadeIn 0.4s ease-out forwards',
      },
    },
  },
  plugins: [],
};
