/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 浅色主题（Apple 风格 · 专业工业设计软件）
        surface: {
          50:  '#fafbfc',  // 页面底色
          100: '#f4f5f7',  // 次级背景
          200: '#e9eaef',  // 卡片悬停
          300: '#dcdde3',  // 分割线
          400: '#c4c6cf',  // 强分割
          500: '#a8aab5',  // 占位符
        },
        ink: {
          900: '#111318',  // 主标题
          700: '#3a3d48',  // 正文
          500: '#787b89',  // 次级说明
          400: '#9b9eaa',  // 提示
          300: '#c4c6cf',  // 禁用 / 极弱
        },
        glass: {
          DEFAULT: 'rgba(255,255,255,0.75)',
          hover:   'rgba(255,255,255,0.92)',
          border:  'rgba(0,0,0,0.06)',
          strong:  'rgba(0,0,0,0.10)',
        },
        accent: {
          blue:   '#4466f2',   // 主色
          cyan:   '#0ea5e9',
          purple: '#7c3aed',
          pink:   '#ec4899',
          green:  '#10b981',
        },
        // 兼容旧代码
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
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        display: ['SF Pro Display', 'Inter', 'system-ui', 'sans-serif'],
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