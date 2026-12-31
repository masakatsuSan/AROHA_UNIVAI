import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        aroha: {
          page: '#F6F9FF',
          ice: '#EBF2FF',
          white: '#FFFFFF',
          subtle: '#F8FAFF',
          well: '#F2F6FF',
          math: '#F4F7FF',
          hairline: '#E2ECFF',
          navy: '#0A1628',
          muted: '#475569',
          tertiary: '#94A3B8',
          royal: '#2563EB',
          hover: '#1D4ED8',
          softblue: '#93C5FD',
          slateLine: '#CBD5E1',
        },
      },
      boxShadow: {
        glass: '0 20px 52px -20px rgba(37, 99, 235, 0.12), 0 4px 16px -6px rgba(37, 99, 235, 0.06)',
        'glass-sm': '0 10px 28px -12px rgba(37, 99, 235, 0.10), 0 2px 8px -2px rgba(37, 99, 235, 0.05)',
        elevated: '0 24px 64px -22px rgba(37, 99, 235, 0.16), 0 8px 24px -10px rgba(37, 99, 235, 0.08)',
        selected: '0 12px 28px -12px rgba(37, 99, 235, 0.18), 0 2px 8px -2px rgba(37, 99, 235, 0.08)',
        control: '0 3px 10px -3px rgba(37, 99, 235, 0.10), 0 1px 2px rgba(10, 22, 40, 0.03)',
        cta: '0 10px 24px -8px rgba(37, 99, 235, 0.34), 0 2px 6px -1px rgba(37, 99, 235, 0.16)',
      },
    },
  },
  plugins: [typography],
};