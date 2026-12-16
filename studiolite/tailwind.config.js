/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#f4f2ee',
          panel: '#ffffff',
          ink: '#1c1b18',
          sub: '#6f6b62',
          line: '#e4e0d8',
          accent: '#b8552e',
          accentSoft: '#f6e8e0',
        },
      },
      fontFamily: {
        sans: ['"PingFang SC"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 3px rgba(28,27,24,0.06), 0 8px 24px rgba(28,27,24,0.08)',
      },
    },
  },
  plugins: [],
}
