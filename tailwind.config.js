/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
  	extend: {
  		colors: {
  			// Theme D2 ("Bold, English-first"). The site uses `emerald-*` in ~700 places,
  			// so the brand green is applied by redefining that scale around #1E5B3A.
  			emerald: {
  				50: '#EEF6F1',
  				100: '#D5EADC',
  				200: '#AED5BC',
  				300: '#7FBA96',
  				400: '#4E9A6E',
  				500: '#2F7D52',
  				600: '#256B45',
  				700: '#1E5B3A',
  				800: '#184A30',
  				900: '#133A26',
  				950: '#0B2417'
  			},
  			haldi: {
  				DEFAULT: '#E8A317',
  				light: '#FBE7B5',
  				dark: '#C2850C'
  			},
  			ink: '#1C1A17',
  			paper: '#FFFBF2',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			olive: '#3F4D26',
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			cream: '#FFF6E5',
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
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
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
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			}
  		},
  		fontFamily: {
  			sans: ['Mukta', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
  			serif: ['"Rozha One"', 'Georgia', 'serif'],
  			display: ['"Rozha One"', 'Georgia', 'serif']
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
}