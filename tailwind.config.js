/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: 'var(--bg-page)',
        shell: 'var(--bg-shell)',
        card: 'var(--bg-card)',
        'card-hover': 'var(--bg-card-hover)',
        elevated: 'var(--bg-elevated)',
        accent: 'var(--accent)',
        'accent-2': 'var(--accent-2)',
        danger: 'var(--danger)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        up: 'var(--trading-up)',
        'up-faint': 'var(--trading-up-faint)',
        down: 'var(--trading-down)',
        'down-faint': 'var(--trading-down-faint)'
      },
      textColor: {
        primary: 'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        tertiary: 'var(--text-tertiary)',
        placeholder: 'var(--text-placeholder)'
      },
      borderColor: {
        DEFAULT: 'var(--border-default)',
        subtle: 'var(--border-subtle)',
        strong: 'var(--border-strong)'
      },
      fontFamily: {
        ui: ['Inter', 'system-ui', 'PingFang SC', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Menlo', 'monospace']
      }
    }
  },
  plugins: []
}
