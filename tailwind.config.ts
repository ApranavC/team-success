import type { Config } from 'tailwindcss'
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: '#0b0d12', soft: '#11141b', card: '#161a23' },
        line: '#1f2330',
        accent: { DEFAULT: '#7c5cff', soft: '#5a44c7' },
      },
    },
  },
  plugins: [],
} satisfies Config
