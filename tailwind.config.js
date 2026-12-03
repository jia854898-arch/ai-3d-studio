/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Hyper3D 暗色主题（营销首页）
        'h3d-bg': '#121212',
        'h3d-card': '#242424',
        'h3d-text': '#FFFFFF',
        'h3d-text-secondary': '#6A6B6C',
        'h3d-text-muted': '#CFCFCF',
        'h3d-border': 'rgba(255,255,255,0.06)',
        'h3d-border-hover': 'rgba(255,255,255,0.12)',
        // 浅色主题（工具应用）
        surface: {
          50:  '#fafbfc',
          100: '#f4f5f7',
          200: '#e9eaef',
          300: '#dcdde3',
          400: '#c4c6cf',
          500: '#a8aab5',
        },
        ink: {
          900: '#111318',
          700: '#3a3d48',
          500: '#787b89',
          400: '#9b9eaa',
          300: '#c4c6cf',
        },
        glass: {
          DEFAULT: 'rgba(255,255,255,0.75)',
          hover:   'rgba(255,255,255,0.92)',
          border:  'rgba(0,0,0,0.06)',
          strong:  'rgba(0,0,0,0.10)',
        },
        accent: {
          blue:   '#4466f2',
          cyan:   '#0ea5e9',
          purple: '#7c3aed',
          pink:   '#ec4899',
          green:  '#10b981',
        },
        dark: {
          900: '#111318',
          800: '#1f2130',
          700: '#2d3040',
          600: '#3a3d50',
          500: '#4a4d60',
          400: '#5d6075',
        },
      },
      fontFamily: {
        sans:    ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'SF Mono', 'Fira Code', 'monospace'],
      },
      backdropBlur: {
        xs: '4px',
      },
      boxShadow: {
        'glow':        '0 0 60px -10px rgba(68,102,242,0.15)',
        'glow-cyan':   '0 0 60px -10px rgba(14,165,233,0.15)',
        'glow-purple': '0 0 60px -10px rgba(124,58,237,0.15)',
        'card':        '0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
        'soft':        '0 1px 2px rgba(0,0,0,0.03), 0 2px 8px rgba(0,0,0,0.05)',
        'elevated':    '0 2px 6px rgba(0,0,0,0.04), 0 12px 36px rgba(0,0,0,0.08)',
        'inner-glow':  'inset 0 1px 0 rgba(255,255,255,0.8)',
        'cta-glow':    '0 8px 32px rgba(133,104,135,0.34), 0 4px 16px rgba(255,209,118,0.24)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float':      'float 6s ease-in-out infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        glowPulse: {
          '0%, 100%': { opacity: '0.4' },
          '50%':      { opacity: '0.8' },
        },
      },
    },
  },
  plugins: [],
}