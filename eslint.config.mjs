/** @type {import("eslint").Linter.Config[]} */
const eslintConfig = [
  {
    ignores: [".next/**", "node_modules/**", "prisma/seed.ts"],
  },
];

export default eslintConfig;
