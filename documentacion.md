# Documentación: API de Procesamiento de Excel

## Descripción general

La API recibe un archivo Excel (.xlsx) vía HTTP, lo encola en Redis usando BullMQ y retorna inmediatamente. El Worker procesa el archivo en background e inserta los datos en PostgreSQL.

```
Cliente → POST /upload → API → Redis (BullMQ) → Worker → PostgreSQL
```

---

## Estructura del proyecto

```
project/
├── api/
│   ├── Dockerfile
│   └── index.js
├── worker/
│   ├── Dockerfile
│   └── worker.js
├── db/
│   └── init.sql
├── .github/
│   └── workflows/
│       └── deploy.yml
├── .env
├── .gitignore
├── docker-compose.yml
├── docker-compose.prod.yml
└── package.json
```

---

## Dependencias

```bash
npm install
```

| Paquete | Uso |
|---|---|
| `express` | Servidor HTTP |
| `multer` | Recibir archivos en el endpoint |
| `bullmq` | Cola de tareas sobre Redis |
| `pg` | Conexión a PostgreSQL |
| `xlsx` | Leer archivos Excel |
| `redis` | Cliente Redis |
| `axios` | Peticiones HTTP |

---

## Scripts disponibles

```bash
npm run dev:api      # API con hot reload (desarrollo)
npm run dev:worker   # Worker con hot reload (desarrollo)
npm run start:api    # API sin hot reload (producción)
npm run start:worker # Worker sin hot reload (producción)
```

---

## .gitignore

Asegurarse de incluir:

```
node_modules/
uploads/
.env
```

---

## Base de datos

Conectarse con TablePlus:

```
Host:     localhost
Port:     5432
User:     postgres
Password: 123456
Database: test
```

Crear la tabla manualmente:

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  age INT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Comandos Docker

### Desarrollo local

```bash
# Levantar todos los contenedores
docker compose up -d

# Ver logs en tiempo real
docker compose logs -f

# Ver logs de un servicio específico
docker compose logs -f api
docker compose logs -f worker

# Detener todo
docker compose down
```

### Producción (en el servidor)

```bash
# Levantar
docker compose -f docker-compose.prod.yml up -d

# Ver logs
docker compose -f docker-compose.prod.yml logs -f

# Actualizar imágenes manualmente
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d

# Limpiar imágenes viejas
docker image prune -f
```

---

## Probar el endpoint

El archivo Excel debe tener los encabezados `name` y `age` en la primera fila:

| name  | age |
|-------|-----|
| Juan  | 25  |
| Maria | 30  |

```bash
curl -X POST http://localhost:3000/upload \
  -F "file=@/ruta/al/archivo.xlsx"
```

Respuesta esperada:

```json
{ "message": "Archivo enviado a procesamiento" }
```

Verificar en TablePlus:

```sql
SELECT * FROM users;
```

---

## Pipeline GitHub Actions

Archivo: `.github/workflows/deploy.yml`

El pipeline se ejecuta automáticamente en cada push a `main` con 3 etapas:

```
push a main
    │
    ▼
npm test              ← si falla, se detiene todo
    │
    ▼
build imágenes        ← api y worker suben a Docker Hub
    │
    ▼
SSH al servidor       ← descarga imágenes nuevas y reinicia
    │
    ▼
docker image prune    ← limpia imágenes viejas
```

### Secrets requeridos en GitHub

Ir a `Settings → Secrets and variables → Actions`:

| Secret | Descripción |
|---|---|
| `DOCKER_USERNAME` | Usuario de Docker Hub |
| `DOCKER_PASSWORD` | Token de Docker Hub |
| `SERVER_HOST` | IP del servidor de producción |
| `SERVER_USER` | Usuario SSH del servidor |
| `SERVER_SSH_KEY` | Llave privada SSH |

> Para generar el token de Docker Hub: `hub.docker.com → Account Settings → Security → New Access Token`
