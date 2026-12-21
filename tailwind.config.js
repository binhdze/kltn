/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0A68FF',
        'primary-light': '#E8F1FF',
        'primary-dark': '#0052CC',
        secondary: '#FF6B35',
        'secondary-light': '#FFF0EB',
        success: '#00A79D',
        warning: '#F5A623',
        error: '#FF3B5C',
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
