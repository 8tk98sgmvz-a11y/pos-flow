import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        night: {
          950: "#F1F1F1",
          900: "#F6F6F7",
          800: "#EBEBEB",
          700: "#E3E3E3",
          600: "#D2D5D8",
          500: "#8C9196",
        },
        accent: {
          DEFAULT: "#008060",
          dim: "#006e52",
          glow: "rgba(0, 128, 96, 0.12)",
        },
        mint: {
          DEFAULT: "#008060",
          dim: "#006e52",
        },
        background: "rgb(var(--ds-color-bg) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--ds-color-surface) / <alpha-value>)",
          raised: "rgb(var(--ds-color-raised) / <alpha-value>)",
          overlay: "rgb(var(--ds-color-overlay) / <alpha-value>)",
        },
        foreground: "rgb(var(--ds-color-fg) / <alpha-value>)",
        muted: "rgb(var(--ds-color-muted) / <alpha-value>)",
        subtle: "rgb(var(--ds-color-subtle) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--ds-color-primary) / <alpha-value>)",
          hover: "rgb(var(--ds-color-primary-hover) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "rgb(var(--ds-color-secondary) / <alpha-value>)",
          hover: "rgb(var(--ds-color-secondary-hover) / <alpha-value>)",
        },
        success: "rgb(var(--ds-color-success) / <alpha-value>)",
        danger: "rgb(var(--ds-color-danger) / <alpha-value>)",
        warning: "rgb(var(--ds-color-warning) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--ds-font-sans)"],
        mono: ["var(--ds-font-mono)"],
      },
      fontSize: {
        caption: ["var(--ds-text-caption)", { lineHeight: "1.25rem", letterSpacing: "0.01em" }],
        footnote: ["var(--ds-text-footnote)", { lineHeight: "1.4rem" }],
        body: ["var(--ds-text-body)", { lineHeight: "1.5rem", letterSpacing: "-0.011em" }],
        callout: ["var(--ds-text-callout)", { lineHeight: "1.6rem" }],
        headline: [
          "var(--ds-text-headline)",
          { lineHeight: "1.7rem", letterSpacing: "-0.02em", fontWeight: "600" },
        ],
        "title-3": [
          "var(--ds-text-title-3)",
          { lineHeight: "1.9rem", letterSpacing: "-0.022em", fontWeight: "600" },
        ],
        "title-2": [
          "var(--ds-text-title-2)",
          { lineHeight: "2.25rem", letterSpacing: "-0.024em", fontWeight: "600" },
        ],
        "title-1": [
          "var(--ds-text-title-1)",
          { lineHeight: "2.75rem", letterSpacing: "-0.028em", fontWeight: "700" },
        ],
        large: [
          "var(--ds-text-large)",
          { lineHeight: "3.25rem", letterSpacing: "-0.03em", fontWeight: "700" },
        ],
      },
      fontWeight: {
        regular: "var(--ds-weight-regular)",
        medium: "var(--ds-weight-medium)",
        semibold: "var(--ds-weight-semibold)",
        bold: "var(--ds-weight-bold)",
      },
      spacing: {
        "ds-1": "var(--ds-space-1)",
        "ds-2": "var(--ds-space-2)",
        "ds-3": "var(--ds-space-3)",
        "ds-4": "var(--ds-space-4)",
        "ds-5": "var(--ds-space-5)",
        "ds-6": "var(--ds-space-6)",
        "ds-8": "var(--ds-space-8)",
        "ds-10": "var(--ds-space-10)",
        "ds-12": "var(--ds-space-12)",
      },
      borderRadius: {
        "ds-sm": "var(--ds-radius-sm)",
        "ds-md": "var(--ds-radius-md)",
        "ds-lg": "var(--ds-radius-lg)",
        "ds-xl": "var(--ds-radius-xl)",
      },
      borderWidth: {
        ds: "var(--ds-stroke)",
      },
      boxShadow: {
        glow: "0 0 0 3px rgba(0, 128, 96, 0.16)",
        card: "0 1px 0 rgba(26,26,26,0.04), 0 4px 12px rgba(26,26,26,0.08)",
        "ds-sm": "var(--ds-shadow-sm)",
        "ds-md": "var(--ds-shadow-md)",
        "ds-lg": "var(--ds-shadow-lg)",
        "ds-focus": "var(--ds-shadow-focus)",
      },
      transitionTimingFunction: {
        ds: "var(--ds-ease)",
      },
      transitionDuration: {
        ds: "var(--ds-duration)",
      },
    },
  },
  plugins: [],
};

export default config;
