module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--primary)',
        // ... add more if needed
      },
    },
  },
  plugins: [],
}
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: 'class',        // Important!
  theme: {
    extend: {
      animation: {
        'spin-slow': 'spin 12s linear infinite',
      }
    }
  }
}