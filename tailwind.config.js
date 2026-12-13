/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FB923C',
          500: '#F97316', // Saffron Ember Primary (D.CC / Menuland accent)
          600: '#EA580C',
          700: '#C2410C',
          800: '#9A3412',
          900: '#7C2D12'
        },
        kitchen: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981', // Herb Emerald Live/Healthy accent (Chili POS style)
          600: '#059669',
          700: '#047857'
        },
        cream: {
          50: '#FCF9F5',
          100: '#FAF6F0', // Warm Menuland Hero Backdrop
          200: '#F3ECE1'
        },
        canvas: '#F6F8FB',
        obsidian: {
          900: '#0F172A',
          950: '#0B1120'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem'
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(15, 23, 42, 0.05), 0 1px 4px -1px rgba(15, 23, 42, 0.03)',
        card: '0 6px 24px -6px rgba(15, 23, 42, 0.07)',
        pill: '0 4px 14px -2px rgba(249, 115, 22, 0.35)'
      }
    }
  },
  plugins: []
};
