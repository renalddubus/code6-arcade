import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Anything that may differ between JavaScript engines, or that reads the
// outside world, is banned from simulation code: the server replays every
// game with the same code and must get the same score.
const nonDeterministicMath = [
  "random",
  "sin",
  "cos",
  "tan",
  "asin",
  "acos",
  "atan",
  "atan2",
  "sinh",
  "cosh",
  "tanh",
  "asinh",
  "acosh",
  "atanh",
  "exp",
  "expm1",
  "log",
  "log1p",
  "log2",
  "log10",
  "pow",
  "cbrt",
  "hypot",
].map((property) => ({
  object: "Math",
  property,
  message: "Simulation code must be deterministic: use integer or fixed-point helpers from @/engine.",
}));

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  {
    files: ["src/engine/sim/**/*.ts", "src/games/*/sim.ts", "src/games/*/sim/**/*.ts"],
    rules: {
      "no-restricted-properties": ["error", ...nonDeterministicMath],
      "no-restricted-syntax": [
        "error",
        { selector: "BinaryExpression[operator='**']", message: "Use integer multiplication instead of **." },
      ],
      "no-restricted-globals": [
        "error",
        { name: "Date", message: "Simulation code must not read the clock." },
        { name: "performance", message: "Simulation code must not read the clock." },
        { name: "crypto", message: "Use the seeded generator from @/engine/sim/rng." },
        { name: "window", message: "Simulation code runs on the server too." },
        { name: "document", message: "Simulation code runs on the server too." },
      ],
    },
  },
];

export default config;
