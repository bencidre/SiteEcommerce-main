/** @type {import('jest').Config} */
const config = {
  preset: "ts-jest",
  // padrão: jsdom; arquivos com `/** @jest-environment node */` vão sobrescrever
  testEnvironment: "jsdom",

  roots: ["<rootDir>/web/src"],

  testMatch: [
    // __test__ e __tests__
    "**/__test__/**/*.{test,spec}.{ts,tsx,js,jsx}",
    "**/__tests__/**/*.{test,spec}.{ts,tsx,js,jsx}",
    // integração
    "**/tests/integration/**/*.{test,spec}.{ts,tsx,js,jsx}",
  ],

  testPathIgnorePatterns: [
    "/node_modules/",
    "<rootDir>/web/src/tests/e2e/", // Playwright fica fora do Jest
  ],

  // matchers do RTL etc.
  setupFilesAfterEnv: ["<rootDir>/web/jest.setup.ts"],

  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/web/src/$1",
    "^react$": require.resolve("react"),
    "^react-dom$": require.resolve("react-dom"),
  },

  // ajuda o Jest a resolver pacotes na raiz do monorepo
  moduleDirectories: ["node_modules", "<rootDir>/node_modules"],

  transform: {
    "^.+\\.(t|j)sx?$": [
      "ts-jest",
      {
        tsconfig: "<rootDir>/web/tsconfig.jest.json",
        // opcional: menos barulho nos warns de TS durante os testes
        diagnostics: { warnOnly: true },
      },
    ],
  },

  // 💡 cobertura (opcional mas útil)
  collectCoverageFrom: [
    "web/src/app/conta/perfil/**/*.{ts,tsx}",
    "web/src/lib/**/*.{ts,tsx}",
    "!web/src/**/__test__/**",
    "!web/src/**/__tests__/**",
  ],
  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/__test__/",
    "/__tests__/",
  ],

  // extensões padrão (explícito ajuda em alguns ambientes)
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
};

module.exports = config;
