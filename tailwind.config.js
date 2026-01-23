/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
      "./.storybook/**/*.{js,ts,jsx,tsx}", 
  ],
  theme: {
    extend: {
      colors: {
        // Design tokens for consistent theming
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        editor: {
          bg: '#ffffff',
          border: '#e5e7eb',
          text: '#111827',
          placeholder: '#9ca3af',
        },
      },
      spacing: {
        // Design token spacing scale
        '18': '4.5rem',
        '88': '22rem',
      },
      borderRadius: {
        // Design token border radii
        'editor': '0.5rem',
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: 'none',
          },
        },
      },
    },
  },
  plugins: [],
}