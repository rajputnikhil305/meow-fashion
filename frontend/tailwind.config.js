/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F8F3EA',
        beige: '#E9DED0',
        sage: '#82958A',
        'sage-dark': '#67796E',
        'dusty-pink': '#C99A9A',
        'dusty-pink-dark': '#B27E7E',
        charcoal: '#292929',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
