import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypes from "eslint-config-next/typescript";
export default [
  ...nextVitals,
  ...nextTypes,
  { ignores: [".next/**", "tmp/**", "private-output/**", "next-env.d.ts"] },
];
