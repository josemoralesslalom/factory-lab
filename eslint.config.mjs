import { defineConfig, includeIgnoreFile } from "eslint/config";
import { fileURLToPath } from "node:url";
import angular from "angular-eslint";
import tseslint from "typescript-eslint";
import boundaries from "eslint-plugin-boundaries";

const gitignore = fileURLToPath(new URL(".gitignore", import.meta.url));

const APP = "apps/web/src/app";

// Prohibido en toda la app
const appRestrictedImports = [
  {
    name: "@angular/core",
    importNames: ["signal", "computed", "effect", "linkedSignal", "resource"],
    message:
      "El estado de la app se maneja con RxJS (BehaviorSubject y async pipe). Los signals solo se usan donde el framework los entrega: input(), model() y queries.",
  },
  {
    name: "@angular/core",
    importNames: ["Injectable"],
    message: "Usa @Service() de @angular/core.",
  },
  {
    name: "@angular/core",
    importNames: [
      "Input",
      "Output",
      "EventEmitter",
      "ViewChild",
      "ViewChildren",
      "ContentChild",
      "ContentChildren",
    ],
    message:
      "Usa input(), output(), model() y las queries viewChild() y contentChild(). Para llevar un input a RxJS usa toObservable().",
  },
  {
    name: "@angular/core/rxjs-interop",
    importNames: ["toSignal", "rxResource"],
    message:
      "No conviertas streams en signals: expón el Observable y usa el async pipe. Para llevar un input() a RxJS usa toObservable().",
  },
  {
    name: "@angular/common",
    importNames: ["CommonModule"],
    message: "Importa solo los pipes y directivas que use la plantilla.",
  },
  {
    name: "@angular/common/http",
    importNames: ["httpResource"],
    message:
      "Carga datos con un servicio que exponga un Observable y toViewState().",
  },
];

const appRestrictedPatterns = [
  {
    regex: "^(\\.\\.?/)+shared/",
    message: "Usa @shared/... en lugar de la ruta relativa.",
  },
];

// Prohibido fuera de services/ y core/
const httpOutsideServices = {
  name: "@angular/common/http",
  importNames: ["HttpClient"],
  message: "Solo los servicios (services/) y core/ hacen peticiones HTTP.",
};

export default defineConfig([
  includeIgnoreFile(gitignore),
  { ignores: ["eslint.config.mjs", "scripts/gen/golden/**"] },

  // Todo el TypeScript del repo
  {
    files: ["**/*.ts", "**/*.mts"],
    extends: [...tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { noInlineConfig: true },
    rules: {
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "no-restricted-imports": [
        "error",
        {
          paths: [...appRestrictedImports, httpOutsideServices],
          patterns: appRestrictedPatterns,
        },
      ],
    },
  },

  {
    files: [`${APP}/**/services/**/*.ts`, `${APP}/core/**/*.ts`],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: appRestrictedImports, patterns: appRestrictedPatterns },
      ],
    },
  },
  // Componentes de una feature: no leen servicios; la page les pasa los datos
  {
    files: [`${APP}/features/*/components/**/*.ts`],
    ignores: ["**/*.spec.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [...appRestrictedImports, httpOutsideServices],
          patterns: [
            {
              regex: "\\.\\./(.*/)?services/",
              message:
                "Los componentes solo muestran datos y emiten eventos. La page lee el servicio y le pasa los datos con input().",
            },
            ...appRestrictedPatterns,
          ],
        },
      ],
    },
  },
  // Componentes y pages: nunca .subscribe()
  {
    files: [`${APP}/**/{pages,components}/**/*.ts`, `${APP}/app.ts`],
    ignores: ["**/*.spec.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.property.name='subscribe']",
          message:
            "No uses .subscribe() en componentes: expón un Observable y usa el async pipe.",
        },
      ],
    },
  },
  // Fronteras entre features, shared y core
  {
    files: [`${APP}/**/*.ts`],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: { project: "apps/web/tsconfig.app.json" },
      },
      "boundaries/elements": [
        {
          type: "feature",
          pattern: `${APP}/features/*`,
          capture: ["featureName"],
        },
        { type: "shared", pattern: `${APP}/shared` },
        { type: "core", pattern: `${APP}/core` },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            // Una feature puede usar shared y core
            {
              from: { element: { type: "feature" } },
              allow: { to: { element: { types: ["shared", "core"] } } },
            },
            // ...y su propio código, pero no el de otra feature
            {
              from: { element: { type: "feature" } },
              allow: {
                to: {
                  element: {
                    type: "feature",
                    captured: {
                      featureName: "{{ from.element.captured.featureName }}",
                    },
                  },
                },
              },
            },
            {
              from: { element: { type: "shared" } },
              allow: { to: { element: { type: "shared" } } },
            },
            {
              from: { element: { type: "core" } },
              allow: { to: { element: { types: ["core", "shared"] } } },
            },
          ],
        },
      ],
    },
  },
  // Angular: TypeScript
  {
    files: ["apps/web/**/*.ts"],
    extends: [...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      "@typescript-eslint/no-extraneous-class": [
        "error",
        { allowWithDecorator: true },
      ],
      "@angular-eslint/component-selector": [
        "error",
        { type: "element", prefix: "app", style: "kebab-case" },
      ],
      "@angular-eslint/directive-selector": [
        "error",
        { type: "attribute", prefix: "app", style: "camelCase" },
      ],
      "@angular-eslint/component-max-inline-declarations": [
        "error",
        { template: 0, styles: 0 },
      ],
    },
  },

  // Angular: plantillas
  {
    files: ["apps/web/**/*.html"],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
    ],
  },
]);
