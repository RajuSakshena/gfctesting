/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: { brandRed: '#FF7A18', brandRedDark: '#EA580C', brandOrange: '#FF7A18', brandOrangeDark: '#EA580C' },
      fontFamily: { display: ['var(--font-display)'], body: ['var(--font-body)'], sans: ['var(--font-body)'] },
      animation: { marquee: 'marquee 20s linear infinite' },
      keyframes: { marquee: { '0%': { transform: 'translateX(0%)' }, '100%': { transform: 'translateX(-100%)' } } },
    },
  },
  plugins: [],
};