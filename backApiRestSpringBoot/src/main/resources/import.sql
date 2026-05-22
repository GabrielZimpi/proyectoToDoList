-- ── Usuarios ─────────────────────────────────────────────────────────────────
INSERT IGNORE INTO `user` (username, email, password, fullname, role)
    VALUES ('admin',  'admin@taskapp.com',   '{bcrypt}$2b$10$V3WT94qwdEAhrtRTt0DhAuEPCaMyDASo8BsYbi2J6YNo936zQ4QTW',  'Administrador', 'ADMIN');
INSERT IGNORE INTO `user` (username, email, password, fullname, role)
    VALUES ('gestor', 'gestor@taskapp.com',  '{bcrypt}$2b$10$gJ9vavhcexksnQS04g1dmOepxqp22sPTfD4ThggXvXJk3QhPcnuwu', 'Gestor',        'GESTOR');
INSERT IGNORE INTO `user` (username, email, password, fullname, role)
    VALUES ('pepe',   'pepe@todolist.com',   '{bcrypt}$2b$10$4wZ6ev3xIisbx5eBMb.dKutnVKvcMxU/B.s16nGezAjttm8aQb1bS',  'Pepe García',   'USER');

-- ── Categorías globales ───────────────────────────────────────────────────────
INSERT INTO category (title) SELECT 'Personal'
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM category WHERE title = 'Personal');
INSERT INTO category (title) SELECT 'Trabajo'
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM category WHERE title = 'Trabajo');
INSERT INTO category (title) SELECT 'Estudios'
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM category WHERE title = 'Estudios');

-- ── Etiquetas de pepe ─────────────────────────────────────────────────────────
INSERT INTO tag (name, author_id)
    SELECT 'urgente', (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp
    WHERE NOT EXISTS (SELECT 1 FROM tag WHERE name = 'urgente'
        AND author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

INSERT INTO tag (name, author_id)
    SELECT 'importante', (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp
    WHERE NOT EXISTS (SELECT 1 FROM tag WHERE name = 'importante'
        AND author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

INSERT INTO tag (name, author_id)
    SELECT 'pendiente', (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp
    WHERE NOT EXISTS (SELECT 1 FROM tag WHERE name = 'pendiente'
        AND author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

-- ── Tareas de ejemplo (solo si pepe aún no tiene ninguna) ────────────────────
INSERT INTO task (title, description, completed, created_at, deadline, priority, author_id)
    SELECT 'Comprar alimentos', 'Hacer una lista de compras para el supermercado.', false, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY), 'REALIZABLE',
           (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM task WHERE author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

INSERT INTO task (title, description, completed, created_at, deadline, priority, author_id)
    SELECT 'Pagar facturas', 'Pagar la factura de electricidad antes de la fecha límite.', false, NOW(), DATE_ADD(NOW(), INTERVAL 2 DAY), 'URGENTE',
           (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM task WHERE title = 'Pagar facturas' AND author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

INSERT INTO task (title, description, completed, created_at, deadline, priority, author_id)
    SELECT 'Estudiar para el examen', 'Revisar los temas de matemáticas y física para el próximo examen.', false, NOW(), DATE_ADD(NOW(), INTERVAL 14 DAY), 'IMPORTANTE',
           (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM task WHERE title = 'Estudiar para el examen' AND author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

INSERT INTO task (title, description, completed, created_at, deadline, priority, author_id)
    SELECT 'Reunión con el equipo', 'Preparar los puntos de la reunión semanal con el equipo de trabajo.', false, NOW(), DATE_ADD(NOW(), INTERVAL 1 DAY), 'URGENTE',
           (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM task WHERE title = 'Reunión con el equipo' AND author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

INSERT INTO task (title, description, completed, created_at, deadline, priority, author_id)
    SELECT 'Planificar vacaciones', 'Investigar destinos turísticos y elaborar un presupuesto para el viaje.', false, NOW(), DATE_ADD(NOW(), INTERVAL 15 DAY), 'OPCIONAL',
           (SELECT id FROM `user` WHERE username = 'pepe')
    FROM (SELECT 1) tmp WHERE NOT EXISTS (SELECT 1 FROM task WHERE title = 'Planificar vacaciones' AND author_id = (SELECT id FROM `user` WHERE username = 'pepe'));

-- ── Relaciones tarea-categoría de ejemplo ────────────────────────────────────
INSERT IGNORE INTO task_category (task_id, category_id)
    SELECT t.id, c.id FROM task t, category c
    WHERE t.title = 'Comprar alimentos'
      AND t.author_id = (SELECT id FROM `user` WHERE username = 'pepe')
      AND c.title = 'Personal';

INSERT IGNORE INTO task_category (task_id, category_id)
    SELECT t.id, c.id FROM task t, category c
    WHERE t.title = 'Pagar facturas'
      AND t.author_id = (SELECT id FROM `user` WHERE username = 'pepe')
      AND c.title = 'Personal';

INSERT IGNORE INTO task_category (task_id, category_id)
    SELECT t.id, c.id FROM task t, category c
    WHERE t.title = 'Estudiar para el examen'
      AND t.author_id = (SELECT id FROM `user` WHERE username = 'pepe')
      AND c.title = 'Estudios';

INSERT IGNORE INTO task_category (task_id, category_id)
    SELECT t.id, c.id FROM task t, category c
    WHERE t.title = 'Reunión con el equipo'
      AND t.author_id = (SELECT id FROM `user` WHERE username = 'pepe')
      AND c.title = 'Trabajo';

INSERT IGNORE INTO task_category (task_id, category_id)
    SELECT t.id, c.id FROM task t, category c
    WHERE t.title = 'Planificar vacaciones'
      AND t.author_id = (SELECT id FROM `user` WHERE username = 'pepe')
      AND c.title = 'Trabajo';
