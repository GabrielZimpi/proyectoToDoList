# TodoList API REST

Aplicación web de gestión de tareas con API REST en Spring Boot y frontend en HTML/CSS/JavaScript.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Spring Boot 3.4.1 + Java 21 |
| Base de datos | MariaDB / MySQL |
| Frontend | HTML + CSS + Vanilla JS |
| Despliegue | Docker + Railway |

## Estructura del repositorio

```
├── backApiRestSpringBoot/   ← API REST (Spring Boot + Maven)
├── frontApiRestSpringBoot/  ← Interfaz de usuario (HTML/CSS/JS)
└── compose.yaml             ← Configuración Docker Compose
```

## Ejecución local con Docker

```bash
docker compose up --build
```

La aplicación queda disponible en `http://localhost:8080`.

Usuarios de prueba:

| Usuario | Contraseña | Rol |
|---|---|---|
| admin | admin | ADMIN |
| gestor | gestor | GESTOR |
| pepe | 12345 | USER |

## Despliegue

- Imagen Docker Hub: `sec61661/todolist-api:1.0`
- Aplicación en producción: https://todolist-api-production-9484.up.railway.app
