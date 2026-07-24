import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Table status palette — used across the POS floor plan.
        free: '#16a34a',
        occupied: '#dc2626',
        bill: '#d97706',
        dirty: '#6b7280',
      },
    },
  },
  plugins: [],
};

export default config;
