-- Datos de demostración de Feria Andina
-- Ejecutar con: docker exec -i postgres-feria psql -U postgres -d feria_andina < seed.sql
-- Reinicia el catálogo y los pedidos para dejar la demo en un estado conocido.

TRUNCATE items_pedido, pedidos, productos, cooperativas RESTART IDENTITY CASCADE;

INSERT INTO cooperativas (id, nombre) VALUES
  (1, 'Cooperativa Textil Andina');

INSERT INTO productos (id, cooperativa_id, nombre, precio, stock, categoria, imagen_url) VALUES
  (1, 1, 'Poncho de llama', 18500.00, 12, 'Textiles',
   'https://placehold.co/400x300/E8F5E9/1F6F43?text=Poncho+de+llama'),
  (2, 1, 'Manta andina', 24000.00, 8, 'Textiles',
   'https://placehold.co/400x300/E8F5E9/1F6F43?text=Manta+andina'),
  (3, 1, 'Cerámica jujeña', 9500.00, 15, 'Artesanías',
   'https://placehold.co/400x300/FFF3E0/8D4E1F?text=Ceramica+jujena'),
  (4, 1, 'Mate de calabaza', 7200.00, 20, 'Artesanías',
   'https://placehold.co/400x300/FFF3E0/8D4E1F?text=Mate+de+calabaza'),
  (5, 1, 'Vino de altura', 12500.00, 3, 'Alimentos',
   'https://placehold.co/400x300/F3E5F5/6A1B9A?text=Vino+de+altura'),
  (6, 1, 'Dulce de cayote', 4800.00, 25, 'Alimentos',
   'https://placehold.co/400x300/F3E5F5/6A1B9A?text=Dulce+de+cayote');

SELECT setval(pg_get_serial_sequence('cooperativas', 'id'), (SELECT MAX(id) FROM cooperativas));
SELECT setval(pg_get_serial_sequence('productos', 'id'), (SELECT MAX(id) FROM productos));
