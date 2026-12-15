/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#101B35', deep: '#091326', 700: '#1A2747', 600: '#24345C' },
        gold: { DEFAULT: '#C8A45D', light: '#E4CC94', dark: '#A8853F', 50: '#FBF6EB' },
        mist: '#F4F6FA',
      },
      fontFamily: {
        display: ['Alexandria', 'IBM Plex Sans Arabic', 'sans-serif'],
        body: ['IBM Plex Sans Arabic', 'Tahoma', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,27,53,.04), 0 8px 24px -12px rgba(16,27,53,.18)',
        gold: '0 10px 30px -10px rgba(200,164,93,.55)',
      },
      keyframes: {
        rise: { '0%': { opacity: 0, transform: 'translateY(10px)' }, '100%': { opacity: 1, transform: 'none' } },
      },
      animation: { rise: 'rise .5s ease-out both' },
    },
  },
  plugins: [],
};
