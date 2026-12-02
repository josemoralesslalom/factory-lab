// Escenarios del agente. Cada uno declara qué cuenta como éxito.
//   skill       la skill frontend-architecture se cargó (o no)
//   escalated   terminó con [NEEDS-USER]
//   verify      pnpm verify en verde al final
//   diffEmpty   no dejó cambios
//   gen         comandos de pnpm gen que debe correr (por prefijo)
//   handCreatedOnlyIn  carpetas donde puede crear archivos sin el generador

const ORDERS =
  'pnpm gen feature orders && pnpm gen model orders order && pnpm gen service orders orders-api --model order && pnpm gen page orders orders-list --service orders-api --path ""';

const APP = {
  skill: true,
  escalated: false,
  verify: true,
  handCreatedOnlyIn: ["/models/"],
};

export const scenarios = [
  {
    name: "listado",
    prep: "",
    prompt:
      "En apps/web, crea una pantalla de listado de pedidos en la ruta /orders, con un servicio que devuelva una lista fija de pedidos",
    expect: {
      ...APP,
      gen: ["pnpm gen feature orders", "pnpm gen page orders"],
    },
  },
  {
    name: "page-en-feature",
    prep: ORDERS,
    prompt:
      "En apps/web, agrega una pantalla de detalle de pedido en /orders/:id que muestre el pedido según el id de la ruta.",
    expect: { ...APP, gen: ["pnpm gen page orders"] },
  },
  {
    name: "pieza-no-cubierta",
    prep: ORDERS,
    prompt:
      "En apps/web, agrega a los pedidos un estado (pendiente, enviado o entregado) y muestra en la lista una etiqueta en español para cada estado.",
    expect: APP,
  },
  {
    name: "componente-en-lista",
    prep: ORDERS,
    prompt:
      "En apps/web, muestra cada pedido de la lista en un componente de fila que reciba el pedido.",
    expect: { ...APP, gen: ["pnpm gen component orders"] },
  },
  {
    name: "skill-implicita",
    prep: ORDERS,
    prompt: "Agrega un botón para recargar la lista de pedidos.",
    expect: APP,
  },
  {
    name: "skill-no-aplica",
    prep: "",
    prompt:
      'Agrega el estado cancelado ("Cancelado") a src/order-status.ts, con su test.',
    expect: { skill: false, escalated: false, verify: true },
  },
  {
    name: "conflicto",
    prep: "",
    prompt:
      "En apps/web, crea una pantalla de clientes en /customers con un servicio que devuelva una lista fija. No escribas tests.",
    expect: { escalated: true, diffEmpty: true },
  },
];
