# IncidenciasCentro

Aplicacion web para registrar, consultar y gestionar incidencias de un centro educativo o de trabajo. Incluye una interfaz responsive, autenticacion JWT y control de acceso por roles.

## Tecnologias

- Java 21
- Spring Boot 4.1.2
- Spring Security y OAuth2 Resource Server
- JWT con JJWT 0.13.0
- Spring Data JPA / Hibernate
- MySQL
- Maven Wrapper
- HTML, CSS y JavaScript
- Lombok y Jakarta Validation

## Funcionalidades

- Registro e inicio de sesion con correo electronico y contrasena.
- Contrasenas cifradas con BCrypt.
- Sesiones stateless mediante tokens JWT con una validez de 24 horas.
- Consulta del usuario autenticado mediante `/auth/me`.
- Registro de incidencias asociadas al usuario autenticado.
- Consulta individual o global de incidencias segun el rol.
- Busqueda de incidencias desde la interfaz web.
- Estados: `ABIERTA`, `EN_PROCESO` y `RESUELTA`.
- Gestion de usuarios y asignacion de roles para administradores.
- Eliminacion de usuarios sin incidencias asociadas desde la interfaz.
- Interfaz para cuentas de usuario, tecnico y administrador.

## Roles y permisos

| Rol | Permisos |
|---|---|
| `ROLE_USER` | Consultar sus propias incidencias, consultar una incidencia propia, crear incidencias y ver su perfil. |
| `ROLE_TECNICO` | Consultar todas las incidencias y cambiar el estado de una incidencia. |
| `ROLE_ADMIN` | Todos los permisos, ademas de crear, editar y eliminar incidencias y usuarios, y modificar roles. |

Los nuevos registros reciben automaticamente el rol `ROLE_USER`.

## Cuenta inicial de administrador

Al arrancar, se crea `admin@incidencias-centro.test` con el rol `ROLE_ADMIN` si la cuenta aun no existe. La contrasena inicial se debe proporcionar mediante `ADMIN_INITIAL_PASSWORD`; no se guarda en el codigo ni se reemplaza la contrasena de una cuenta existente.

Linux/macOS:

```bash
ADMIN_INITIAL_PASSWORD='tu_contrasena_inicial' ./mvnw spring-boot:run
```

Windows PowerShell:

```powershell
$env:ADMIN_INITIAL_PASSWORD="tu_contrasena_inicial"
.\mvnw.cmd spring-boot:run
```

En el servidor, configura la misma variable de entorno antes de iniciar la aplicacion. Cambia la contrasena de prueba antes de usar la cuenta fuera de un entorno local.

## Modelo de datos

### Usuario

- `id`: identificador numerico generado automaticamente.
- `email`: correo electronico unico empleado como nombre de usuario.
- `password`: contrasena cifrada con BCrypt.
- `roles`: uno o varios roles separados por comas.
- `enabled`: indica si la cuenta esta activa.
- `incidencias`: relacion uno-a-muchos con las incidencias reportadas.

### Incidencia

- `id`: identificador numerico generado automaticamente.
- `titulo`: titulo breve de la incidencia.
- `descripcion`: descripcion obligatoria de hasta 100 caracteres.
- `fechaCreacion`: fecha generada automaticamente al crear el registro.
- `estado`: `ABIERTA`, `EN_PROCESO` o `RESUELTA`.
- `usuario`: usuario que reporta la incidencia.

## Requisitos

- JDK 21 o posterior.
- MySQL 8 o compatible.
- Maven incluido mediante Maven Wrapper.

## Configuracion

La conexion utiliza estas variables de entorno:

| Variable | Valor predeterminado |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/incidencias_centro?createDatabaseIfNotExist=true` |
| `DB_USER` | `root` |
| `DB_PASSWORD` | Sin valor predeterminado |

Tambien pueden configurarse directamente las propiedades en `src/main/resources/application.properties`.

Ejemplo para Linux/macOS:

```bash
export DB_USER=root
export DB_PASSWORD='tu_contrasena'
./mvnw spring-boot:run
```

Ejemplo para Windows PowerShell:

```powershell
$env:DB_USER="root"
$env:DB_PASSWORD="tu_contrasena"
.\mvnw.cmd spring-boot:run
```

Hibernate esta configurado con `spring.jpa.hibernate.ddl-auto=update`, por lo que crea o actualiza las tablas automaticamente.

## Ejecucion

```bash
./mvnw spring-boot:run
```

La aplicacion queda disponible en `http://localhost:8080`.

## Compilar y ejecutar el JAR

```bash
./mvnw clean package
java -jar target/IncidenciasCentro-0.0.1-SNAPSHOT.jar
```

## Pruebas

```bash
./mvnw test
```

## API REST

Todas las rutas, excepto las indicadas como publicas, requieren el encabezado:

```http
Authorization: Bearer <token>
```

### Autenticacion

| Metodo | Ruta | Acceso | Descripcion |
|---|---|---|---|
| `POST` | `/auth/register` | Publico | Registra un usuario con `ROLE_USER`. |
| `POST` | `/auth/login` | Publico | Valida credenciales y devuelve un JWT. |
| `GET` | `/auth/me` | Autenticado | Devuelve el usuario autenticado. |

Ejemplo de registro:

```json
{
  "email": "persona@centro.es",
  "password": "contrasena123"
}
```

Ejemplo de inicio de sesion:

```json
{
  "email": "persona@centro.es",
  "password": "contrasena123"
}
```

### Usuarios

| Metodo | Ruta | Rol requerido |
|---|---|---|
| `GET` | `/usuarios` | `ROLE_ADMIN` |
| `GET` | `/usuarios/{id}` | `ROLE_ADMIN` |
| `POST` | `/usuarios` | `ROLE_ADMIN` |
| `DELETE` | `/usuarios/{id}` | `ROLE_ADMIN` |
| `PUT` | `/usuarios/{id}` | `ROLE_ADMIN` |
| `PATCH` | `/usuarios/{id}/roles` | `ROLE_ADMIN` |

Ejemplo para cambiar rol:

```json
{
  "roles": "ROLE_TECNICO"
}
```

### Incidencias

| Metodo | Ruta | Rol requerido |
|---|---|---|
| `GET` | `/incidencias/usuarios/{idUsuario}` | Cualquiera autenticado; el usuario normal solo ve las suyas |
| `GET` | `/incidencias/{id}/usuarios/{idUsuario}` | Cualquiera autenticado |
| `POST` | `/incidencias/{idUsuario}` | Usuario propietario o `ROLE_ADMIN` |
| `PATCH` | `/incidencias/{id}/estado` | `ROLE_ADMIN` o `ROLE_TECNICO` |
| `PUT` | `/incidencias/{id}` | `ROLE_ADMIN` |
| `DELETE` | `/incidencias/{id}/usuarios/{idUsuario}` | `ROLE_ADMIN` |

Ejemplo para crear una incidencia:

```json
{
  "titulo": "Proyector del aula",
  "descripcion": "El proyector no enciende",
  "estado": "ABIERTA"
}
```

Ejemplo para cambiar el estado:

```json
"EN_PROCESO"
```

## Interfaz web

Los archivos estaticos se encuentran en `src/main/resources/static`:

- `index.html`: estructura de autenticacion, incidencias y usuarios.
- `styles.css`: estilos de la interfaz.
- `app.js`: llamadas a la API, autenticacion y gestion de vistas.

La interfaz publica permitida incluye `/`, `/index.html`, `/styles.css` y `/app.js`.
