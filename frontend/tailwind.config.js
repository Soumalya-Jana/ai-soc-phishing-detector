/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#030712",        /* Obsidian dark */
          panel: "rgba(17, 24, 39, 0.7)", /* Glassmorphic card fill */
          border: "#1f2937",    /* Dark border */
          safe: "#10b981",      /* Neon emerald */
          warning: "#f59e0b",   /* Warning amber */
          threat: "#ef4444",    /* Alert crimson */
          blue: "#38bdf8",      /* Cyan cyber accent */
        }
      },
      fontFamily: {
        orbitron: ["Orbitron", "sans-serif"],
        inter: ["Inter", "sans-serif"],
      }
    },
  },
  plugins: [],
}
