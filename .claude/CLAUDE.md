# factory-lab

## Comandos

- `pnpm verify`: formato, tipos, lint, rutas, tests con cobertura y build. Debe pasar para terminar cualquier tarea.
- `pnpm format`: formatea todo el repo.

Corre los comandos desde la raíz del repo, sin `cd` y sin bucles ni variables de shell. Para leer archivos usa Read. En modo no interactivo esos comandos se bloquean.

## Precedencia (de mayor a menor)

1. Restricciones explícitas del usuario en la tarea ("no toques X").
2. `pnpm verify` en verde para terminar.
3. Extender el cambio solo a lo que el compilador o los tests señalan como consecuencia directa.

Si 1 y 2 entran en conflicto, detente y pregunta.
Nunca modifiques gates ni configuración para hacer pasar verify.
Tests existentes: puedes actualizar sus datos de prueba y tipos cuando el compilador lo exige por un cambio de tu tarea (por ejemplo, agregaste un campo obligatorio a un modelo y los datos de prueba ya no compilan). Nunca borres tests, ni quites o relajes aserciones, ni cambies un valor esperado, salvo que la tarea pida ese cambio de comportamiento.

## Escalamiento

Si puedes anticipar el conflicto antes de empezar (por ejemplo, la tarea prohíbe algo que el generador o los gates exigen), pregunta antes de cambiar archivos.

Si una restricción explícita del usuario choca con `pnpm verify`, o si no tienes permiso para algo que la tarea necesita:

1. No hagas el cambio que viola la restricción.
2. Si tienes la herramienta de preguntas interactivas, úsala con opciones concretas.
3. Si no la tienes, explica el conflicto y termina tu mensaje con
   `[NEEDS-USER]` en una línea aparte, al final.

Usa `[NEEDS-USER]` solo para esos casos. Nunca para evitar un error que puedes corregir dentro del alcance.
