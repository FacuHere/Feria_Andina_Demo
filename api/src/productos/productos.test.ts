import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";

const { queryMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
}));

vi.mock("pg", () => ({
  Pool: class PoolFalso {
    query = queryMock;
  },
}));

const producto = {
  id: 1,
  nombre: "Poncho de llama",
  precio: 1500,
  stock: 4,
  categoria: "Textiles",
};

describe("GET /productos", () => {
  beforeEach(() => {
    queryMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("devuelve 200 con los productos de la cooperativa", async () => {
    queryMock.mockResolvedValue({
      rows: [{ ...producto, precio: "1500.00" }],
    });

    const respuesta = await request(app).get("/productos?cooperativaId=3");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([producto]);
    expect(queryMock).toHaveBeenCalledWith(
      expect.stringContaining("LIMIT 20 OFFSET $2"),
      [3, 0],
    );
  });

  it("devuelve 400 si falta cooperativaId", async () => {
    const respuesta = await request(app).get("/productos");

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "cooperativaId es obligatorio y debe ser un entero positivo",
    });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si cooperativaId no es un entero positivo", async () => {
    const respuesta = await request(app).get(
      "/productos?cooperativaId=no-es-un-numero",
    );

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "cooperativaId es obligatorio y debe ser un entero positivo",
    });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si pagina no es un entero positivo", async () => {
    const respuesta = await request(app).get(
      "/productos?cooperativaId=3&pagina=0",
    );

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "pagina debe ser un entero positivo",
    });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it("calcula el offset correcto al pedir otra página", async () => {
    queryMock.mockResolvedValue({ rows: [] });

    const respuesta = await request(app).get(
      "/productos?cooperativaId=3&pagina=2",
    );

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
    expect(queryMock).toHaveBeenCalledWith(
      expect.stringContaining("LIMIT 20 OFFSET $2"),
      [3, 20],
    );
  });

  it("devuelve 500 genérico si falla la base de datos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    queryMock.mockRejectedValue(new Error("conexión rechazada"));

    const respuesta = await request(app).get("/productos?cooperativaId=3");

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({
      error: "No se pudieron obtener los productos",
    });
    expect(JSON.stringify(respuesta.body)).not.toContain("conexión rechazada");
  });
});
