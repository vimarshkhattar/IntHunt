/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Instrument Sans", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        // Display serif for large headlines only — never labels or buttons.
        display: ["Newsreader", "Iowan Old Style", "Georgia", "serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        "surface-1": "rgb(var(--surface-1) / <alpha-value>)",
        "surface-2": "rgb(var(--surface-2) / <alpha-value>)",
        "surface-3": "rgb(var(--surface-3) / <alpha-value>)",
        // Three text roles, no more.
        fg: "rgb(var(--fg) / <alpha-value>)",
        "fg-2": "rgb(var(--fg-2) / <alpha-value>)",
        "fg-3": "rgb(var(--fg-3) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        "accent-ink": "rgb(var(--accent-ink) / <alpha-value>)",
        positive: "rgb(var(--positive) / <alpha-value>)",
        negative: "rgb(var(--negative) / <alpha-value>)",
      },
      opacity: { 7: "0.07", 12: "0.12", 14: "0.14", 18: "0.18", 30: "0.30" },
      fontSize: {
        // One scale. Letter spacing is 0 below 16px.
        xs: ["12px", { lineHeight: "16px" }],
        sm: ["13px", { lineHeight: "20px" }],
        base: ["14px", { lineHeight: "20px" }],
        md: ["15px", { lineHeight: "22px" }],
        lg: ["18px", { lineHeight: "26px" }],
        xl: ["20px", { lineHeight: "28px" }],
        "2xl": ["28px", { lineHeight: "32px", letterSpacing: "-0.01em" }],
        "3xl": ["36px", { lineHeight: "41px", letterSpacing: "-0.02em" }],
        "4xl": ["48px", { lineHeight: "51px", letterSpacing: "-0.025em" }],
        "5xl": ["60px", { lineHeight: "62px", letterSpacing: "-0.03em" }],
      },
      borderRadius: { DEFAULT: "8px", sm: "6px", md: "8px", lg: "10px", xl: "14px", "2xl": "18px" },
      maxWidth: { reading: "62ch", container: "1500px" },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)" },
      keyframes: {
        "fade-rise": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: {
        // One entrance, one curve.
        "fade-rise": "fade-rise 400ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
