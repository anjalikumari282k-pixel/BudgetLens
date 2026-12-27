/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#10233F',
          blue: '#2563EB',
          deep: '#1D4ED8',
          bg: '#F6F8FB',
          text: '#14213D',
          muted: '#64748B',
          border: '#E2E8F0',
          positive: '#15803D',
          negative: '#DC2626',
          warning: '#B45309',
          forecast: '#7C3AED',
        },
      },
    },
  },
  plugins: [],
};
