# TodoList API REST — PlanUp

Aplicación web completa de gestión de tareas (to-do list) con API REST en Spring Boot y frontend en HTML/CSS/JavaScript puro.

Permite crear, editar, completar y eliminar tareas, organizarlas con etiquetas y categorías, y gestionar usuarios con tres niveles de acceso (USER, GESTOR, ADMIN). Incluye registro de usuarios con confirmación por email, recuperación de contraseña y estadísticas de actividad.

---

## Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Spring Boot 3.4.1 + Java 21 |
| Base de datos | MariaDB / MySQL |
| Seguridad | Spring Security (HTTP Basic Auth) |
| Frontend | HTML + CSS + Vanilla JS |
| Documentación API | Swagger / SpringDoc OpenAPI |
| Despliegue | Docker + Railway |

---

## Funcionalidades

- Gestión completa de tareas: crear, editar, borrar, marcar como completada
- Prioridades: Urgente, Importante, Realizable, Opcional
- Estado de progreso: Pendiente, En progreso, Parcialmente completada, Completada
- Etiquetas personales por usuario
- Categorías globales (gestionadas por GESTOR/ADMIN)
- Fecha límite y recordatorio visual
- Búsqueda y filtrado de tareas
- Calendario mensual con vista de tareas por día
- Estadísticas de actividad (gráficos)
- Panel de administración de usuarios
- Registro con activación por email
- Recuperación de contraseña por email
- Tema claro / oscuro

---

## Requisitos previos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y en ejecución
- Git

No se necesita Java, Maven ni ninguna base de datos instalada localmente: Docker se encarga de todo.

---

## Ejecución en local

### 1. Clonar el repositorio

```bash
git clone https://github.com/GabrielZimpi/proyectoToDoList.git
cd proyectoToDoList
```

### 2. Arrancar los contenedores

```bash
docker compose up --build
```

Este comando:
- Compila el proyecto Java con Maven (dentro del contenedor, sin necesidad de tener Java instalado)
- Arranca un contenedor con MariaDB y otro con la aplicación Spring Boot
- Crea el esquema de base de datos automáticamente (Hibernate)
- Inserta los datos iniciales (usuarios, categorías y tareas de ejemplo)

### 3. Abrir la aplicación

```
http://localhost:8080
```

En la segunda ejecución (si los contenedores ya están construidos) basta con:

```bash
docker compose up
```

### 4. Detener los contenedores

```bash
docker compose down
```

Los datos de la base de datos se conservan en un volumen Docker entre reinicios.  
Para eliminar también los datos:

```bash
docker compose down -v
```

---

## Usuarios de prueba

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin` | `admin` | ADMIN | Gestión de usuarios y categorías |
| `gestor` | `gestor` | GESTOR | Gestión de categorías + tareas propias |
| `pepe` | `12345` | USER | Gestión de tareas y etiquetas propias |

También puedes registrar una cuenta nueva desde la pantalla de inicio. Recibirás un email de activación (requiere configurar las variables de entorno de correo).

---

## Estructura del proyecto

```
proyectoToDoList/
├── backApiRestSpringBoot/          ← Backend (Spring Boot + Maven)
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/               ← Código fuente Java
│   │   │   └── resources/
│   │   │       ├── static/         ← Frontend servido por el backend
│   │   │       ├── application.properties
│   │   │       └── import.sql      ← Datos iniciales (se ejecuta al arrancar)
│   ├── Dockerfile
│   └── pom.xml
├── frontApiRestSpringBoot/         ← Archivos fuente del frontend
│   ├── index.html / app.html / admin.html
│   ├── app.js / admin.js / login.js / register.js
│   └── styles.css
├── compose.yaml                    ← Configuración Docker Compose
└── .gitignore
```

> El frontend está integrado dentro del JAR del backend (`static/`) para que todo se sirva desde el mismo servidor en el puerto 8080. La carpeta `frontApiRestSpringBoot/` contiene los archivos originales de desarrollo.

---

## Documentación de la API

Con la aplicación en marcha, la documentación Swagger está disponible en:

```
http://localhost:8080/swagger-ui.html
```

---

## Despliegue en producción

La aplicación está desplegada en [Railway](https://railway.app) usando la imagen Docker publicada en Docker Hub.

- Imagen Docker Hub: [`sec61661/todolist-api:1.0`](https://hub.docker.com/r/sec61661/todolist-api)
- Aplicación en producción: [https://todolist-api-production-9484.up.railway.app](https://todolist-api-production-9484.up.railway.app)
