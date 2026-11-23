
/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: "class",

    content: [
        './src/app/**/*.{js,jsx,ts,tsx}',
        './src/components/**/*.{js,jsx,ts,tsx}',
    ],

    presets: [require('nativewind/preset')],

    theme: {
        extend: {
            colors: {
                // ==========================================
                // spaazr CORE
                // ==========================================
                background: '#344d55ff',
                surface: '#292E1E',

                // ==========================================
                // TEXT
                // ==========================================
                text: '#FFFFFF',
                'text-secondary': '#7A8D93',

                // ==========================================
                // BRAND
                // ==========================================
                primary: '#122C34',
                'primary-light': '#93D991',

                // Forest Green Theme (spaazr Identity)
                forest: {
                    DEFAULT: '#063C28',
                    dark: '#04271A',
                    muted: '#556D5C',
                    soft: '#EAF5EE',
                    border: '#C7E4CE',
                },

                // Accent Orange Theme
                accent: {
                    DEFAULT: '#F28C28',
                    dark: '#D97706',
                    soft: '#FFF9F2',
                    border: '#FDE68A',
                },

                // Canvas & App Surfaces
                canvas: '#E8EEE9',
                'surface-subtle': '#F3F6F3',
                'surface-card': '#FFFFFF',

                // Neutral Borders & Dividers
                'border-light': '#E6EBE6',
                'border-subtle': '#E1E6E1',
                'border-divider': '#F0F3F0',

                // Content & Typography Colors
                dark: {
                    DEFAULT: '#151515',
                    secondary: '#202820',
                    body: '#52525B',
                    muted: '#737B73',
                    placeholder: '#8A968D',
                },

                green: '#3B9C3C',
                yellow: '#F4C430',
                orange: '#FB6C08',
                red: '#FCA99B',

                // ==========================================
                // SHOP / SERVICE CARDS
                // ==========================================
                'shop-light-green': '#436E53',
                'shop-blue': '#2B5383',
                'shop-orange': '#FB6C08',
                // 'shop-orange': '#BD7E3B',
                'shop-purple': '#544E6A',

                // ==========================================
                // QUICK ACTIONS
                // ==========================================
                'quick-action': '#FFFFFF',

                // ==========================================
                // MARKETPLACE / PROMOTIONS
                // ==========================================
                spotlight: '#292E1E',
                gold: '#D4AF37',
                discount: '#E26D5C',

                // ==========================================
                // UI
                // ==========================================
                border: '#263238',

                // ==========================================
                // BOTTOM NAVIGATION
                // ==========================================
                'bottom-nav': {
                    background: '#FFFFFF',
                    active: '#122C34',
                    inactive: '#7A8D93',
                },
            },
        },
    },

    plugins: [],
};
