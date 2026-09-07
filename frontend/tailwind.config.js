/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        cream: {
          50: '#FFFDF7',
          100: '#FFF8E7',
          200: '#F5EDDA',
        },
        primary: {
          50: '#F5EFEB',
          100: '#E8D5C4',
          200: '#C4A882',
          300: '#9B7653',
          400: '#6B4F36',
          500: '#4A3728',
          600: '#3D2E21',
          700: '#2F2319',
          800: '#211811',
          900: '#140E0A',
        },
        accent: {
          50: '#FFF7ED',
          100: '#FED7AA',
          200: '#FDBA74',
          300: '#F6993F',
          400: '#E8852A',
          500: '#C2751F',
          600: '#9C5A18',
        },
        success: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          500: '#4A8B5C',
          600: '#3B7A4A',
          700: '#2D6A3A',
        },
        warning: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: '#C8922A',
          600: '#A97B1E',
          700: '#8A6515',
        },
        danger: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          500: '#B91C1C',
          600: '#991B1B',
          700: '#7F1D1D',
        },
      },
    },
  },
  plugins: [],
};
