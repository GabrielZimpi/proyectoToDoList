# Memoria de Despliegue — TodoList API REST

**Autor:** Gabriel Cimpean  
**Módulo:** Despliegue de Aplicaciones Web — CIFP La Laboral, DAW2  
**Fecha:** 22 de mayo de 2026

---

## Índice

1. [Descripción del proyecto y sus componentes](#1-descripción-del-proyecto-y-sus-componentes)
2. [Proceso de dockerización](#2-proceso-de-dockerización)
   - [Preparación del proyecto](#21-preparación-del-proyecto)
   - [Dockerfile](#22-dockerfile)
   - [Docker Compose](#23-docker-compose)
   - [Construcción y prueba local](#24-construcción-y-prueba-local)
3. [Problemas encontrados y soluciones](#3-problemas-encontrados-y-soluciones)
4. [Instrucciones para reproducir el despliegue](#4-instrucciones-para-reproducir-el-despliegue)
5. [Proceso de despliegue en hosting](#5-proceso-de-despliegue-en-hosting)
6. [Enlaces](#6-enlaces)

---

## 1. Descripción del proyecto y sus componentes

TodoList API REST es una aplicación web completa de gestión de tareas con los siguientes componentes:

| Componente | Tecnología | Descripción |
|---|---|---|
| Backend | Spring Boot 3.4.1 + Java 21 | API REST con autenticación HTTP Basic Auth |
| Frontend | HTML + CSS + Vanilla JS | Interfaz de usuario servida por el propio backend |
| Base de datos | MariaDB / MySQL | Persistencia de tareas, usuarios, categorías y etiquetas |

### Roles de usuario

| Rol | Permisos |
|---|---|
| `USER` | Gestionar sus propias tareas y etiquetas |
| `GESTOR` | Gestionar sus tareas + administrar categorías |
| `ADMIN` | Acceso completo: gestión de usuarios y categorías |

### Estructura del proyecto

```
apiRestSpringBoot/
├── backApiRestSpringBoot/       ← Spring Boot (Maven)
│   ├── src/main/java/           ← Código fuente Java
│   ├── src/main/resources/
│   │   ├── static/              ← Frontend (copiado aquí para el JAR)
│   │   ├── application.properties
│   │   └── import.sql           ← Datos iniciales
│   ├── Dockerfile
│   └── .dockerignore
├── frontApiRestSpringBoot/      ← Archivos originales del frontend
├── compose.yaml                 ← Escenario Docker con app + BD
└── memoria-despliegue.md
```

---

## 2. Proceso de dockerización

### 2.1 Preparación del proyecto

Antes de crear el Dockerfile fue necesario realizar dos adaptaciones:

**a) Integrar el frontend en el JAR**

El frontend estaba en una carpeta separada (`frontApiRestSpringBoot/`) referenciada con una ruta relativa en `application.properties`. Esta ruta no existe dentro de un contenedor Docker, por lo que se copiaron todos los archivos estáticos a `src/main/resources/static/` para que Maven los incluya dentro del JAR automáticamente.

```
spring.web.resources.static-locations=classpath:/static/
```

**b) Externalizar credenciales mediante variables de entorno**

Se modificó `application.properties` para que todas las credenciales se lean de variables de entorno con valores por defecto para el entorno local:

```properties
spring.datasource.url=${SPRING_DATASOURCE_URL:jdbc:mariadb://localhost:3306/task_db?createDatabaseIfNotExist=true}
spring.datasource.username=${SPRING_DATASOURCE_USERNAME:root}
spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:}
spring.mail.username=${SPRING_MAIL_USERNAME:gabrielgijon21@gmail.com}
spring.mail.password=${SPRING_MAIL_PASSWORD:hlneltmrzgoafrul}
app.base-url=${APP_BASE_URL:http://localhost:8080}
```

Esto permite que el proyecto siga funcionando en local sin cambios, y que Docker inyecte las credenciales reales mediante variables de entorno.

### 2.2 Dockerfile

Se creó un `Dockerfile` multi-stage en `backApiRestSpringBoot/` para minimizar el número de capas y el tamaño de la imagen final:

```dockerfile
# Stage 1: build the JAR
FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests

# Stage 2: minimal runtime image (alpine = fewer layers)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

**Decisiones de diseño:**

- **Multi-stage build:** el Stage 1 usa Maven + JDK para compilar. El Stage 2 usa únicamente JRE Alpine, descartando el JDK, Maven y el código fuente. La imagen final es ~200 MB en lugar de ~600 MB.
- **`dependency:go-offline` antes de copiar `src/`:** aprovecha la caché de Docker. Si solo cambia el código Java (no el `pom.xml`), la descarga de dependencias no se repite.
- **Imagen base Alpine:** minimiza el número de capas y el tamaño total.

Se creó también un `.dockerignore` para excluir archivos innecesarios del contexto de build:

```
target/
.mvn/
mvnw
mvnw.cmd
.idea/
.vscode/
*.iml
```

### 2.3 Docker Compose

Se creó `compose.yaml` en la raíz del proyecto para orquestar los dos contenedores necesarios: la aplicación y la base de datos.

```yaml
services:

  db:
    image: mariadb:11
    environment:
      MARIADB_ROOT_PASSWORD: rootpassword
      MARIADB_DATABASE: task_db
      MARIADB_USER: taskuser
      MARIADB_PASSWORD: taskpassword
    volumes:
      - db_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 30s

  app:
    build: ./backApiRestSpringBoot
    image: sec61661/todolist-api:1.0
    ports:
      - "8080:8080"
    environment:
      SPRING_DATASOURCE_URL: jdbc:mariadb://db:3306/task_db?createDatabaseIfNotExist=true
      SPRING_DATASOURCE_USERNAME: taskuser
      SPRING_DATASOURCE_PASSWORD: taskpassword
      SPRING_MAIL_USERNAME: gabrielgijon21@gmail.com
      SPRING_MAIL_PASSWORD: hlneltmrzgoafrul
      APP_BASE_URL: http://localhost:8080
    depends_on:
      db:
        condition: service_healthy
    restart: on-failure

volumes:
  db_data:
```

**Decisiones de diseño:**

- **Volumen `db_data`:** garantiza la persistencia de los datos entre reinicios del contenedor de base de datos.
- **`healthcheck` en `db`:** el contenedor de la app no arranca hasta que MariaDB esté completamente inicializado, evitando errores de conexión en el arranque.
- **`restart: on-failure`:** si la app falla al conectar con la BD (por ejemplo, si esta aún no estaba lista), se reinicia automáticamente.
- **`image: sec61661/todolist-api:1.0`:** al incluir el nombre de la imagen en `compose.yaml`, la imagen construida queda directamente etiquetada y lista para publicar en Docker Hub.

### 2.4 Construcción y prueba local

```bash
# Construir y arrancar todos los contenedores
docker compose up --build

# La aplicación queda accesible en:
# http://localhost:8080
```

En la segunda ejecución, las dependencias de Maven quedan en caché y el build es significativamente más rápido.

---

## 3. Problemas encontrados y soluciones

### Problema 1 — Frontend con ruta relativa no válida en Docker

**Descripción:** `application.properties` tenía configurada la ruta `file:../frontApiRestSpringBoot/` para servir los archivos estáticos. Esta ruta funciona en local pero no existe dentro del contenedor Docker.

**Solución:** Se copiaron todos los archivos del frontend a `src/main/resources/static/` para que Maven los incluya dentro del JAR. La configuración se simplificó a `classpath:/static/`, que funciona tanto en local como en Docker.

---

### Problema 2 — Error RSA al conectar con MySQL 8 de Railway

**Descripción:** Al desplegar en Railway con su plugin de MySQL 8, la app crasheaba con el error:

```
RSA public key is not available client side (option serverRsaPublicKeyFile not set)
```

MySQL 8 usa por defecto el plugin de autenticación `caching_sha2_password`, que requiere intercambio de clave RSA. El driver MariaDB JDBC no dispone de esa clave en el lado cliente por defecto.

**Solución:** Añadir el parámetro `allowPublicKeyRetrieval=true` a la URL de conexión:

```
jdbc:mariadb://host:3306/database?allowPublicKeyRetrieval=true
```

---

### Problema 3 — Variables de entorno con referencias de Railway no resolvían

**Descripción:** Al usar la sintaxis de referencia de Railway (`${{MySQL.MYSQLUSER}}`) en las variables de entorno de la app, las credenciales no se resolvían correctamente, causando `Access denied` al conectar con la base de datos.

**Solución:** Se sustituyeron las referencias dinámicas por los valores directos obtenidos del panel de variables del servicio MySQL de Railway, usando la URL interna privada para evitar cargos de egress:

```
SPRING_DATASOURCE_URL = jdbc:mariadb://mysql.railway.internal:3306/railway?allowPublicKeyRetrieval=true
SPRING_DATASOURCE_USERNAME = root
SPRING_DATASOURCE_PASSWORD = <contraseña generada por Railway>
```

---

## 4. Instrucciones para reproducir el despliegue

### Requisitos previos

- Docker Desktop instalado y en ejecución
- Cuenta en Docker Hub
- Cuenta en Railway

### Pasos

**1. Clonar o descargar el proyecto**

Asegurarse de que la estructura de carpetas es la descrita en el apartado 1.

**2. Construir y probar en local**

```bash
# Desde la carpeta raíz del proyecto (donde está compose.yaml)
docker compose up --build
```

Verificar que la aplicación funciona en `http://localhost:8080`.

Usuarios de prueba:

| Usuario | Contraseña | Rol |
|---|---|---|
| admin | admin | ADMIN |
| gestor | gestor | GESTOR |
| pepe | 12345 | USER |

**3. Publicar la imagen en Docker Hub**

```bash
# Login en Docker Hub
docker login

# La imagen ya está etiquetada correctamente desde compose.yaml
# Solo hay que publicarla
docker push sec61661/todolist-api:1.0
```

**4. Desplegar en Railway**

1. Crear nuevo proyecto en [railway.app](https://railway.app)
2. Añadir servicio: `Deploy Docker Image` → `sec61661/todolist-api:1.0`
3. Añadir servicio de base de datos: `+ New` → `Database` → `Add MySQL`
4. En el servicio de la app, configurar las variables de entorno:

| Variable | Valor |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:mariadb://mysql.railway.internal:3306/railway?allowPublicKeyRetrieval=true` |
| `SPRING_DATASOURCE_USERNAME` | `root` |
| `SPRING_DATASOURCE_PASSWORD` | *(valor de `MYSQLPASSWORD` del servicio MySQL)* |
| `SPRING_MAIL_USERNAME` | `gabrielgijon21@gmail.com` |
| `SPRING_MAIL_PASSWORD` | *(contraseña de aplicación de Gmail)* |
| `APP_BASE_URL` | *(URL pública generada por Railway)* |

5. En `Settings` → `Networking` → `Generate Domain`
6. Añadir la URL generada como valor de `APP_BASE_URL`

---

## 5. Proceso de despliegue en hosting

Se utilizó **Railway** como plataforma de hosting por su soporte nativo de Docker y la posibilidad de añadir servicios de base de datos MySQL en el mismo proyecto.

### Arquitectura en Railway

```
Proyecto Railway
├── Servicio: todolist-api    ← imagen Docker desde Docker Hub
│   └── Puerto 8080 expuesto públicamente
└── Servicio: MySQL           ← base de datos gestionada por Railway
    └── Acceso interno via mysql.railway.internal:3306
```

La comunicación entre la app y la base de datos se realiza a través de la red interna privada de Railway (`mysql.railway.internal`), sin pasar por internet, lo que evita costes de transferencia de datos y mejora la seguridad.

---

## 6. Enlaces

| Recurso | URL |
|---|---|
| Aplicación desplegada | [https://todolist-api-production-9484.up.railway.app](https://todolist-api-production-9484.up.railway.app) |
| Imagen en Docker Hub | [https://hub.docker.com/r/sec61661/todolist-api](https://hub.docker.com/r/sec61661/todolist-api) |
