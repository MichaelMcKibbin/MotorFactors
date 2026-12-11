import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: "#142536",
        accent: "#1479b8",
      },
    },
  },
  plugins: [],
};

export default config;
