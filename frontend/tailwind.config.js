/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // GitHub / Notion inspired neutral & dark-dimmed gray scale (no cold AI blue-slate cast)
        slate: {
          50: "#F7F8FA",
          100: "#EEF0F3",
          200: "#E1E4E8",
          300: "#D0D7DE",
          400: "#8C959F",
          500: "#656D76",
          600: "#4B5563",
          700: "#30363D",
          800: "#21262D",
          900: "#161B22",
          950: "#0D1117",
        },
        // Classic institutional Navy Blue matching ADTI logo (replaces generic AI purple-indigo)
        indigo: {
          50: "#EFF5FC",
          100: "#DCE9F8",
          200: "#BFD7F2",
          300: "#93BCE8",
          400: "#5896D8",
          500: "#2B6CB0",
          600: "#1D4F91",
          700: "#173F75",
          800: "#13335E",
          900: "#0F2748",
          950: "#11223A",
        },
        // Calmer pine-emerald matching ADTI logo wing without neon saturation
        emerald: {
          50: "#ECFDF6",
          100: "#D1FAE8",
          200: "#A7F3D4",
          300: "#6EE7B7",
          400: "#34D399",
          500: "#109874",
          600: "#0E7C5D",
          700: "#0B644B",
          800: "#09503C",
          900: "#063B2D",
          950: "#0B2922",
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
