import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand palette (DECORATIVE ONLY: backgrounds, borders, accents, fills)
        cream: "#f2e9dc",
        gold: "#ecd7a7",
        "muted-gold": "#c7b591",
        olive: "#788361",
        mint: "#bcdecf",
        sage: "#84b7a7",

        // Accessible text colors (pass WCAG AA 4.5:1 on cream #f2e9dc)
        "text-primary": "#3d4a2e",
        "text-secondary": "#5a6344",
        "text-muted": "#6b7055",
        "text-on-mint": "#2d3b26",

        // Functional
        error: "#b91c1c",
        success: "#15803d",
      },
      fontFamily: {
        brand: ["var(--font-montserrat)", "sans-serif"],
      },
      letterSpacing: {
        brand: "0.22em",
        "brand-wide": "0.27em",
      },
    },
  },
  plugins: [],
};
export default config;
