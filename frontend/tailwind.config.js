/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // my.gov.uz Light (#f2f4f7, #ffffff, #e4eaf3) & Dark (#232323, #2d2d2d, #404040) neutral scale
        slate: {
          50: "#f2f4f7",
          100: "#f0f2f5",
          200: "#e4eaf3",
          300: "#d5dbe3",
          400: "#888894",
          500: "#64748b",
          600: "#454545",
          700: "#525252",
          800: "#404040",
          900: "#2d2d2d",
          950: "#232323",
        },
        // my.gov.uz Primary Brand Blue (#0068e0 / #1a7bf0, dark #468ff3 / #cbddf1)
        indigo: {
          50: "#eaf2ff",
          100: "#d6e6ff",
          200: "#c8ddf6",
          300: "#cbddf1",
          400: "#468ff3",
          500: "#1a7bf0",
          600: "#0068e0",
          700: "#0153b2",
          800: "#0050ac",
          900: "#003d85",
          950: "#243245",
        },
        // my.gov.uz Semantic & Accent Green (--cm-green #12855a, active #2db257, dark #7cc79c)
        emerald: {
          50: "#e7f6ef",
          100: "#d1f0e2",
          200: "#b9e5d1",
          300: "#7cc79c",
          400: "#5ad39e",
          500: "#2db257",
          600: "#12855a",
          700: "#0f6e4a",
          800: "#0c583b",
          900: "#08422c",
          950: "#1d3328",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Plus Jakarta Sans",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
