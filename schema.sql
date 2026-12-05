-- Esquema de Feria Andina
-- Ejecutar con: docker exec -i postgres-feria psql -U postgres -d feria_andina < schema.sql
-- ATENCIÓN: este script reinicia las tablas del proyecto.

DROP TABLE IF EXISTS items_pedido, pedidos, productos, cooperativas CASCADE;

CREATE TABLE cooperativas (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE
);

CREATE TABLE productos (
  id SERIAL PRIMARY KEY,
  cooperativa_id INTEGER NOT NULL REFERENCES cooperativas (id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  precio NUMERIC(12, 2) NOT NULL CHECK (precio >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  categoria TEXT NOT NULL,
  imagen_url TEXT
);

CREATE TABLE pedidos (
  id SERIAL PRIMARY KEY,
  cooperativa_id INTEGER NOT NULL REFERENCES cooperativas (id),
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'preparado')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE items_pedido (
  id SERIAL PRIMARY KEY,
  pedido_id INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  producto_id INTEGER NOT NULL REFERENCES productos (id),
  cantidad INTEGER NOT NULL CHECK (cantidad > 0)
);

CREATE INDEX idx_productos_cooperativa ON productos (cooperativa_id);
CREATE INDEX idx_pedidos_cooperativa ON pedidos (cooperativa_id);
CREATE INDEX idx_items_pedido_pedido ON items_pedido (pedido_id);
