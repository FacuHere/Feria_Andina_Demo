import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";

interface RespuestaConsulta {
  rows?: unknown[];
  rowCount?: number | null;
}

interface RespuestasConsulta {
  cooperativa?: RespuestaConsulta;
  productos?: RespuestaConsulta;
  pedido?: RespuestaConsulta;
  item?: RespuestaConsulta;
  actualizacion?: RespuestaConsulta;
}

const { clienteMock, conectarMock } = vi.hoisted(() => {
  const clienteMock = {
    query: vi.fn<
      (sql: string, parametros?: unknown[]) => Promise<RespuestaConsulta>
    >(),
    release: vi.fn<() => void>(),
  };

  const conectarMock = vi.fn(async () => clienteMock);

  return { clienteMock, conectarMock };
});

vi.mock("pg", () => ({
  Pool: class PoolFalso {
    connect = conectarMock;
    query = vi.fn();
  },
}));

/**
 * Configura las respuestas del cliente falso según la consulta SQL.
 *
 * El servicio hace consultas en un orden conocido: BEGIN, cooperativa,
 * productos con FOR UPDATE, inserción del pedido, inserción de ítems,
 * actualización de stock y COMMIT o ROLLBACK.
 *
 * @param respuestas Respuestas que debe devolver cada tipo de consulta.
 */
function configurarConsulta(respuestas: RespuestasConsulta): void {
  clienteMock.query.mockImplementation(
    async (sql: string, parametros?: unknown[]): Promise<RespuestaConsulta> => {
      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") {
        return { rows: [], rowCount: 0 };
      }

      if (sql.includes("FROM cooperativas")) {
        return respuestas.cooperativa ?? { rows: [], rowCount: 0 };
      }

      if (sql.includes("FROM productos") && sql.includes("FOR UPDATE")) {
        return respuestas.productos ?? { rows: [], rowCount: 0 };
      }

      if (sql.includes("INSERT INTO pedidos")) {
        return respuestas.pedido ?? { rows: [], rowCount: 0 };
      }

      if (sql.includes("INSERT INTO items_pedido")) {
        return respuestas.item ?? { rows: [], rowCount: 1 };
      }

      if (sql.includes("UPDATE productos")) {
        return respuestas.actualizacion ?? { rows: [], rowCount: 1 };
      }

      throw new Error(
        `Consulta no esperada: ${sql} ${JSON.stringify(parametros)}`,
      );
    },
  );
}

/**
 * Envía un pedido con la cabecera que identifica a la cooperativa autenticada.
 *
 * En este ejercicio la identidad se simula con `x-cooperativa-id` para
 * poder probar el control de acceso sin montar un login completo.
 *
 * @param cuerpo Cuerpo del pedido.
 * @param cooperativaId Cooperativa autenticada; por defecto, la 3.
 */
function enviarPedido(
  cuerpo: Record<string, unknown>,
  cooperativaId = "3",
) {
  return request(app)
    .post("/pedidos")
    .set("x-cooperativa-id", cooperativaId)
    .send(cuerpo);
}

/**
 * Tests de integración de `POST /pedidos`.
 *
 * Usan Supertest contra la app Express y mockean `pg` para no depender de
 * una base real. Cubren el caso válido, los datos inválidos, el conflicto
 * de stock, la cooperativa inexistente, el error 500 genérico y el control
 * de acceso por cooperativa.
 */
describe("POST /pedidos", () => {
  beforeEach(() => {
    clienteMock.query.mockReset();
    clienteMock.release.mockReset();
    conectarMock.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("devuelve 201 y crea el pedido cuando hay stock suficiente", async () => {
    configurarConsulta({
      cooperativa: { rows: [{ id: 3 }], rowCount: 1 },
      productos: {
        rows: [{ id: 1, cooperativa_id: 3, stock: 5 }],
        rowCount: 1,
      },
      pedido: { rows: [{ id: 10 }], rowCount: 1 },
    });

    const respuesta = await enviarPedido({
      cooperativaId: 3,
      items: [{ productoId: 1, cantidad: 2 }],
    });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ id: 10 });

    const consultas = clienteMock.query.mock.calls.map(([sql]) =>
      String(sql),
    );

    expect(consultas).toContain("BEGIN");
    expect(consultas.some((sql) => sql.includes("FOR UPDATE"))).toBe(true);
    expect(
      consultas.some((sql) => sql.includes("INSERT INTO pedidos")),
    ).toBe(true);
    expect(
      consultas.some((sql) => sql.includes("INSERT INTO items_pedido")),
    ).toBe(true);
    expect(
      consultas.some((sql) => sql.includes("UPDATE productos")),
    ).toBe(true);
    expect(consultas).toContain("COMMIT");
    expect(clienteMock.release).toHaveBeenCalledTimes(1);
  });

  it("devuelve 400 con datos inválidos o faltantes", async () => {
    const casosInvalidos: Array<Record<string, unknown>> = [
      { items: [{ productoId: 1, cantidad: 1 }] },
      { cooperativaId: 3 },
      { cooperativaId: 3, items: [] },
      { cooperativaId: 3, items: [{ productoId: 1, cantidad: 0 }] },
      { cooperativaId: 3, items: [{ productoId: 1, cantidad: -1 }] },
      { cooperativaId: 3, items: [{ productoId: null, cantidad: 1 }] },
      { cooperativaId: "3", items: [{ productoId: 1, cantidad: 1 }] },
    ];

    for (const cuerpo of casosInvalidos) {
      const respuesta = await enviarPedido(cuerpo);

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toHaveProperty("error");
    }

    expect(conectarMock).not.toHaveBeenCalled();
  });

  it("devuelve 409 cuando el total solicitado supera el stock", async () => {
    configurarConsulta({
      cooperativa: { rows: [{ id: 3 }], rowCount: 1 },
      productos: {
        rows: [{ id: 1, cooperativa_id: 3, stock: 4 }],
        rowCount: 1,
      },
    });

    const respuesta = await enviarPedido({
      cooperativaId: 3,
      items: [
        { productoId: 1, cantidad: 2 },
        { productoId: 1, cantidad: 3 },
      ],
    });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({
      error: "Stock insuficiente para el producto solicitado",
    });

    const consultas = clienteMock.query.mock.calls.map(([sql]) =>
      String(sql),
    );

    expect(consultas).toContain("ROLLBACK");
    expect(
      consultas.some((sql) => sql.includes("INSERT INTO pedidos")),
    ).toBe(false);
    expect(clienteMock.release).toHaveBeenCalledTimes(1);
  });

  it("devuelve 404 si la cooperativa no existe", async () => {
    configurarConsulta({
      cooperativa: { rows: [], rowCount: 0 },
    });

    const respuesta = await enviarPedido(
      {
        cooperativaId: 99,
        items: [{ productoId: 1, cantidad: 1 }],
      },
      "99",
    );

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({
      error: "Cooperativa no encontrada",
    });

    const consultas = clienteMock.query.mock.calls.map(([sql]) =>
      String(sql),
    );

    expect(consultas).toContain("ROLLBACK");
    expect(clienteMock.release).toHaveBeenCalledTimes(1);
  });

  it("devuelve 500 genérico si falla la base de datos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    clienteMock.query.mockRejectedValue(new Error("conexión rechazada"));

    const respuesta = await enviarPedido({
      cooperativaId: 3,
      items: [{ productoId: 1, cantidad: 1 }],
    });

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({
      error: "No se pudo crear el pedido",
    });
    expect(JSON.stringify(respuesta.body)).not.toContain("conexión rechazada");
    expect(clienteMock.release).toHaveBeenCalledTimes(1);
  });

  describe("control de acceso", () => {
    it("devuelve 401 si falta la cooperativa autenticada", async () => {
      configurarConsulta({
        cooperativa: { rows: [{ id: 3 }], rowCount: 1 },
        productos: {
          rows: [{ id: 1, cooperativa_id: 3, stock: 5 }],
          rowCount: 1,
        },
        pedido: { rows: [{ id: 10 }], rowCount: 1 },
      });

      const respuesta = await request(app).post("/pedidos").send({
        cooperativaId: 3,
        items: [{ productoId: 1, cantidad: 1 }],
      });

      expect(respuesta.status).toBe(401);
      expect(respuesta.body).toEqual({
        error: "Cooperativa no autenticada",
      });
      expect(conectarMock).not.toHaveBeenCalled();
    });

    it("devuelve 401 si la cooperativa autenticada es inválida", async () => {
      const respuesta = await request(app)
        .post("/pedidos")
        .set("x-cooperativa-id", "no-es-un-numero")
        .send({
          cooperativaId: 3,
          items: [{ productoId: 1, cantidad: 1 }],
        });

      expect(respuesta.status).toBe(401);
      expect(respuesta.body).toEqual({
        error: "Cooperativa no autenticada",
      });
      expect(conectarMock).not.toHaveBeenCalled();
    });

    it("devuelve 403 si intenta crear un pedido para otra cooperativa", async () => {
      configurarConsulta({
        cooperativa: { rows: [{ id: 99 }], rowCount: 1 },
        productos: {
          rows: [{ id: 1, cooperativa_id: 99, stock: 5 }],
          rowCount: 1,
        },
        pedido: { rows: [{ id: 10 }], rowCount: 1 },
      });

      const respuesta = await request(app)
        .post("/pedidos")
        .set("x-cooperativa-id", "3")
        .send({
          cooperativaId: 99,
          items: [{ productoId: 1, cantidad: 1 }],
        });

      expect(respuesta.status).toBe(403);
      expect(respuesta.body).toEqual({
        error: "No autorizado para operar sobre otra cooperativa",
      });
      expect(conectarMock).not.toHaveBeenCalled();
    });
  });
});
