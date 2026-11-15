import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores([".next/**", ".next-admin-qa/**", ".next-deletion-qa/**", ".next-privacy-qa/**", ".netlify/**", "dist/**", ".playwright-cli/**", "output/**", "next-env.d.ts"]),
]);
