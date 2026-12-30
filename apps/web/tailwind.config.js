/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7f5',
          100: '#d5ebe6',
          200: '#aed6ce',
          300: '#7ab9ad',
          400: '#49988a',
          500: '#0f6b5c',
          600: '#0c574b',
          700: '#0b453c',
          800: '#0b3b34',
          900: '#082924',
        },
        canvas: '#f6f7f4',
        surface: '#ffffff',
        borderSoft: '#e2e7e3',
      },
      fontFamily: {
        sans: ['"Inter"', '"Segoe UI"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
