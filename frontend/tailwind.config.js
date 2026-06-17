/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Trust-forward fintech palette (indigo/navy = trust+stability,
        // emerald = growth, gold = premium accent)
        bg: '#F4F7FE',
        surface: '#FFFFFF',
        primary: {
          DEFAULT: '#2F5BEA',
          hover: '#2347C9',
          dark: '#152C73',
          soft: '#EAF0FF',
        },
        accent: '#22A7F0',
        emerald: { DEFAULT: '#0FB67A', soft: '#E7FBF3' },
        gold: { DEFAULT: '#E0A227', soft: '#FBF3DF' },
        success: { DEFAULT: '#0FB67A', soft: '#E7FBF3' },
        warning: { DEFAULT: '#D9870B', soft: '#FFF6E6' },
        danger: { DEFAULT: '#E23D49', soft: '#FDEDEE' },
        ink: '#0B1437',
        muted: '#64708A',
        line: '#E4E9F4',
      },
      fontFamily: {
        sans: ['Hind Siliguri', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'Hind Siliguri', 'sans-serif'],
      },
      borderRadius: { xl: '0.9rem', '2xl': '1.25rem', '3xl': '1.75rem' },
      boxShadow: {
        card: '0 1px 2px rgba(11,20,55,0.04), 0 6px 20px rgba(11,20,55,0.06)',
        float: '0 10px 40px rgba(11,20,55,0.14)',
        glow: '0 10px 30px -8px rgba(47,91,234,0.5)',
        'glow-emerald': '0 10px 30px -8px rgba(15,182,122,0.5)',
      },
      backgroundImage: {
        'grad-primary': 'linear-gradient(135deg, #2F5BEA 0%, #22A7F0 100%)',
        'grad-royal': 'linear-gradient(135deg, #152C73 0%, #2F5BEA 60%, #22A7F0 100%)',
        'grad-emerald': 'linear-gradient(135deg, #0FB67A 0%, #22A7F0 100%)',
        'grad-gold': 'linear-gradient(135deg, #E0A227 0%, #F4C24B 100%)',
        'grad-mesh':
          'radial-gradient(at 0% 0%, rgba(47,91,234,0.15) 0, transparent 50%), radial-gradient(at 100% 0%, rgba(34,167,240,0.12) 0, transparent 50%), radial-gradient(at 50% 100%, rgba(15,182,122,0.1) 0, transparent 50%)',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'slide-up': {
          '0%': { transform: 'translateY(14px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'reveal-up': {
          '0%': { transform: 'translateY(28px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'gradient-x': {
          '0%,100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(2.2)', opacity: '0' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'slide-in-top': {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'slide-up': 'slide-up 260ms cubic-bezier(0.16,1,0.3,1)',
        'reveal-up': 'reveal-up 600ms cubic-bezier(0.16,1,0.3,1) forwards',
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
        'gradient-x': 'gradient-x 6s ease infinite',
        'pulse-ring': 'pulse-ring 2s ease-out infinite',
        'slide-in-top': 'slide-in-top 400ms cubic-bezier(0.16,1,0.3,1)',
      },
    },
  },
  plugins: [],
};
