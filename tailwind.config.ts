import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        space: {
          950: "#070816",
          900: "#0c1024",
          800: "#131a34"
        },
        aurora: {
          rose: "#ff8aa8",
          cyan: "#70e0e8",
          gold: "#f5d889",
          green: "#91e6b3"
        }
      },
      boxShadow: {
        glow: "0 0 70px rgba(112, 224, 232, 0.18)"
      }
    }
  },
  plugins: []
};

export default config;
