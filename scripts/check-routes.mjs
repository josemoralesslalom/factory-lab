#!/usr/bin/env node
// Verifica que la estructura de carpetas y las rutas coincidan:
// - cada feature tiene <feature>.routes.ts y está cargada con loadChildren en app.routes.ts;
// - cada page está cargada con loadComponent en las rutas de su feature;
// - los archivos de rutas conservan el marcador del generador.
// Así una page o feature creada a mano sin registrar no pasa verify.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROUTES_MARKER } from "./gen/templates.mjs";

const APP = "apps/web/src/app";

const lazyImport = (path) =>
  new RegExp(`import\\(\\s*["']${path.replaceAll(".", "\\.")}["']\\s*\\)`);

const subdirs = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

function checkRoutes(root = process.cwd()) {
  const app = join(root, APP);
  const problems = [];
  const appRoutesFile = join(app, "app.routes.ts");
  const appRoutes = readFileSync(appRoutesFile, "utf8");

  if (!appRoutes.includes(ROUTES_MARKER)) {
    problems.push(
      `${APP}/app.routes.ts no tiene el marcador "${ROUTES_MARKER}".`,
    );
  }

  for (const feature of subdirs(join(app, "features"))) {
    const rel = `${APP}/features/${feature}`;
    const routesFile = join(app, "features", feature, `${feature}.routes.ts`);

    if (
      !lazyImport(`./features/${feature}/${feature}.routes`).test(appRoutes)
    ) {
      problems.push(
        `La feature "${feature}" no está cargada con loadChildren en ${APP}/app.routes.ts.`,
      );
    }
    if (!existsSync(routesFile)) {
      problems.push(`Falta ${rel}/${feature}.routes.ts.`);
      continue;
    }

    const featureRoutes = readFileSync(routesFile, "utf8");
    if (!featureRoutes.includes(ROUTES_MARKER)) {
      problems.push(
        `${rel}/${feature}.routes.ts no tiene el marcador "${ROUTES_MARKER}".`,
      );
    }
    for (const page of subdirs(join(app, "features", feature, "pages"))) {
      if (!lazyImport(`./pages/${page}/${page}`).test(featureRoutes)) {
        problems.push(
          `La page "${page}" no está cargada con loadComponent en ${rel}/${feature}.routes.ts.`,
        );
      }
    }
  }
  return problems;
}

const problems = checkRoutes();
if (problems.length > 0) {
  console.error(problems.map((p) => `routes:check: ${p}`).join("\n"));
  console.error(
    "Las piezas nuevas se crean con pnpm gen, que registra las rutas.",
  );
  process.exit(1);
}
console.log("routes:check: rutas coherentes con la estructura.");
