/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060D1B',
          900: '#0A1228',
          800: '#111C38',
          700: '#1A2744',
          600: '#243354',
        },
        violet: {
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.06)',
        'card-md': '0 4px 16px -2px rgba(0,0,0,0.08), 0 2px 6px -2px rgba(0,0,0,0.05)',
        'card-lg': '0 10px 30px -5px rgba(0,0,0,0.12), 0 4px 10px -3px rgba(0,0,0,0.07)',
        'violet': '0 4px 20px rgba(124, 58, 237, 0.3)',
        'violet-sm': '0 2px 10px rgba(124, 58, 237, 0.2)',
      },
      borderRadius: {
        '2.5xl': '1.125rem',
        '3xl': '1.5rem',
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
      },
    },
  },
  plugins: [],
}
