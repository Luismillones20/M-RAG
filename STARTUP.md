# Startup - Enterprise Knowledge Platform

## Comandos para levantar la aplicación completa

### 1. Levantar servicios de infraestructura (Docker)
```bash
cd /home/luism/Documents/projects/project3
docker compose up -d
```
Espera ~10 segundos para que postgres esté listo.

### 2. Instalar dependencias (solo si es necesario)
```bash
# Backend
cd /home/luism/Documents/projects/project3/backend
npm install

# Frontend
cd /home/luism/Documents/projects/project3/frontend
npm install
```

### 3. Configurar entorno del backend
```bash
cd /home/luism/Documents/projects/project3/backend
cp .env.example .env
# Edita .env y define OPENAI_API_KEY
```

### 4. Iniciar Backend (Puerto 3001)
En una terminal:
```bash
cd /home/luism/Documents/projects/project3/backend
npm run start:dev
```

### 5. Iniciar Frontend (Puerto 3002)
En otra terminal:
```bash
cd /home/luism/Documents/projects/project3/frontend
npm run dev
```

### 6. Acceder a la aplicación
- Frontend: http://localhost:3002
- Backend API: http://localhost:3001
- MinIO Console: http://localhost:9001 (usuario: minioadmin, password: minioadmin123)

---

## Atajo rápido (ejecutar en background)

Si prefieres levantarlos automáticamente en background:

```bash
cd /home/luism/Documents/projects/project3

# Levantar Docker
docker compose up -d

# Esperar a que postgres esté listo
sleep 10

# Backend y frontend en background
cd backend && nohup npm run start:dev > /tmp/backend.log 2>&1 &
cd ../frontend && nohup npm run dev > /tmp/frontend.log 2>&1 &

# Ver logs
tail -f /tmp/backend.log
tail -f /tmp/frontend.log
```

---

## Usuarios Mock para Demo

**Empresa:** Acme Demo Corp

| Email | Rol | Contraseña | Acceso |
|-------|-----|------------|--------|
| `demo-ceo@acme.test` | CEO | `demo1234` | Todos los documentos |
| `demo-hr@acme.test` | HR Manager | `demo1234` | Documentos HR + generales |
| `demo-employee@acme.test` | Employee | `demo1234` | Solo documentos generales |

**Company ID para login:** `4a3e717e-fefc-4535-ac28-28f516f41154`

### Documentos de Demo (RBAC)

1. **Company Handbook** → Visible para: CEO, HR Manager, Employee
2. **Salary Bands 2026** → Visible para: CEO, HR Manager
3. **Board Meeting Minutes Q2** → Visible para: CEO

*Nota: Los datos de demo están en `/db/seed_demo.sql`. La contraseña es fija ("demo1234") para demostración.*

---

## Detener la aplicación

```bash
# Matar procesos de Node
pkill -f "nest start"
pkill -f "next dev"

# Detener Docker
docker compose down
```
