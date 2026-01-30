/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
        extend: {
                fontFamily: {
                        'heading': ['Barlow Condensed', 'sans-serif'],
                        'body': ['DM Sans', 'sans-serif'],
                },
                borderRadius: {
                        lg: 'var(--radius)',
                        md: 'calc(var(--radius) - 2px)',
                        sm: 'calc(var(--radius) - 4px)'
                },
                colors: {
                        background: 'hsl(var(--background))',
                        foreground: 'hsl(var(--foreground))',
                        card: {
                                DEFAULT: 'hsl(var(--card))',
                                foreground: 'hsl(var(--card-foreground))'
                        },
                        popover: {
                                DEFAULT: 'hsl(var(--popover))',
                                foreground: 'hsl(var(--popover-foreground))'
                        },
                        primary: {
                                DEFAULT: '#2563EB',
                                foreground: '#FFFFFF',
                                50: '#EFF6FF',
                                100: '#DBEAFE',
                                200: '#BFDBFE',
                                300: '#93C5FD',
                                400: '#60A5FA',
                                500: '#3B82F6',
                                600: '#2563EB',
                                700: '#1D4ED8',
                                800: '#1E40AF',
                                900: '#1E3A8A',
                        },
                        secondary: {
                                DEFAULT: '#06B6D4',
                                foreground: '#FFFFFF',
                                50: '#ECFEFF',
                                100: '#CFFAFE',
                                200: '#A5F3FC',
                                300: '#67E8F9',
                                400: '#22D3EE',
                                500: '#06B6D4',
                                600: '#0891B2',
                                700: '#0E7490',
                                800: '#155E75',
                                900: '#164E63',
                        },
                        accent: {
                                DEFAULT: '#FB923C',
                                foreground: '#0F172A',
                                50: '#FFF7ED',
                                100: '#FFEDD5',
                                200: '#FED7AA',
                                300: '#FDBA74',
                                400: '#FB923C',
                                500: '#F97316',
                                600: '#EA580C',
                                700: '#C2410C',
                                800: '#9A3412',
                                900: '#7C2D12',
                        },
                        muted: {
                                DEFAULT: 'hsl(var(--muted))',
                                foreground: 'hsl(var(--muted-foreground))'
                        },
                        destructive: {
                                DEFAULT: 'hsl(var(--destructive))',
                                foreground: 'hsl(var(--destructive-foreground))'
                        },
                        border: 'hsl(var(--border))',
                        input: 'hsl(var(--input))',
                        ring: 'hsl(var(--ring))',
                        slate: {
                                50: '#F8FAFC',
                                100: '#F1F5F9',
                                200: '#E2E8F0',
                                300: '#CBD5E1',
                                400: '#94A3B8',
                                500: '#64748B',
                                600: '#475569',
                                700: '#334155',
                                800: '#1E293B',
                                900: '#0F172A',
                                950: '#020617',
                        },
                        chart: {
                                '1': 'hsl(var(--chart-1))',
                                '2': 'hsl(var(--chart-2))',
                                '3': 'hsl(var(--chart-3))',
                                '4': 'hsl(var(--chart-4))',
                                '5': 'hsl(var(--chart-5))'
                        }
                },
                keyframes: {
                        'accordion-down': {
                                from: { height: '0' },
                                to: { height: 'var(--radix-accordion-content-height)' }
                        },
                        'accordion-up': {
                                from: { height: 'var(--radix-accordion-content-height)' },
                                to: { height: '0' }
                        },
                        'fade-in': {
                                from: { opacity: '0' },
                                to: { opacity: '1' }
                        },
                        'fade-up': {
                                from: { opacity: '0', transform: 'translateY(20px)' },
                                to: { opacity: '1', transform: 'translateY(0)' }
                        },
                        'slide-in-right': {
                                from: { transform: 'translateX(100%)' },
                                to: { transform: 'translateX(0)' }
                        },
                        'slide-in-left': {
                                from: { transform: 'translateX(-100%)' },
                                to: { transform: 'translateX(0)' }
                        },
                        'scale-in': {
                                from: { opacity: '0', transform: 'scale(0.95)' },
                                to: { opacity: '1', transform: 'scale(1)' }
                        },
                        'spin-slow': {
                                from: { transform: 'rotate(0deg)' },
                                to: { transform: 'rotate(360deg)' }
                        }
                },
                animation: {
                        'accordion-down': 'accordion-down 0.2s ease-out',
                        'accordion-up': 'accordion-up 0.2s ease-out',
                        'fade-in': 'fade-in 0.5s ease-out',
                        'fade-up': 'fade-up 0.5s ease-out',
                        'slide-in-right': 'slide-in-right 0.3s ease-out',
                        'slide-in-left': 'slide-in-left 0.3s ease-out',
                        'scale-in': 'scale-in 0.2s ease-out',
                        'spin-slow': 'spin-slow 3s linear infinite'
                },
                boxShadow: {
                        'card': '0 2px 8px rgba(0,0,0,0.08)',
                        'card-hover': '0 12px 24px rgba(37,99,235,0.15)',
                        'glow': '0 0 15px rgba(6,182,212,0.5)',
                }
        }
  },
  plugins: [require("tailwindcss-animate")],
};
