import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        hud: {
          bg: '#000000',
          surface: '#00d4ff08',
          border: '#00d4ff20',
          primary: '#00d4ff',
          amber: '#f59e0b',
          danger: '#ef4444',
          success: '#4ade80',
          text: '#a0f0ff',
          muted: '#00d4ff40',
        },
      },
      fontFamily: {
        mono: ['"Courier New"', 'monospace'],
        sans: ['system-ui', 'sans-serif'],
      },
      boxShadow: {
        hud: '0 0 10px #00d4ff50',
        'hud-sm': '0 0 6px #00d4ff40',
        'hud-amber': '0 0 6px #f59e0b80',
        'hud-danger': '0 0 6px #ef444480',
      },
    },
  },
  plugins: [],
}

export default config
