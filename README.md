# GameVerse Game Catalog API

API del catalogo de juegos de GameVerse (US-013, Sync External Game Catalog).
Autentica con JWT y expone el catalogo paginado.

- Base URL: `https://<tu-app>.up.railway.app`
- CORS abierto para cualquier origen.

## Contrato de API

### 1. Obtener token

`POST /auth/token`

Body JSON (`application/json`) o `application/x-www-form-urlencoded`
(tambien se acepta HTTP Basic con `client_id:client_secret`):

```json
{ "client_id": "system-1", "client_secret": "<secret entregado>" }
```

`200`:

```json
{ "access_token": "<jwt>", "token_type": "Bearer", "expires_in": 3600 }
```

Errores: `400 invalid_request`, `401 invalid_client`, `500 server_error`.

### 2. Obtener juegos

`GET /api/games?limit=50&offset=0`

Header: `Authorization: Bearer <access_token>`

- `limit`: 1 a 200 (default 50). `offset`: >= 0 (default 0).

`200`:

```json
{
  "request_id": "req_8966ccc064464adda49f",
  "generated_at": "2026-12-01T01:41:17.880Z",
  "total": 200,
  "limit": 50,
  "offset": 0,
  "data": [
    {
      "external_id": "GV-0001",
      "title": "Frost Skies",
      "genre": "Horror",
      "platform": "Mobile",
      "release_date": "2019-12-28",
      "price": 1.99,
      "publisher_name": "Lumen Works",
      "age_rating": "M",
      "rating": 3.5,
      "description": "Survive a tense, atmospheric nightmare on Mobile. Patch 4.7.4 on Nov 28 adds two new maps.",
      "cover_image_url": "https://picsum.photos/seed/gv-0001/400/600",
      "active_players": 171165,
      "updated_at": "2026-12-01T01:32:20.452Z"
    }
  ]
}
```

| Campo | Tipo | Notas |
|---|---|---|
| external_id | string | Unico por juego (clave para upsert) |
| title | string | |
| genre | string | Action, Adventure, RPG, Strategy, Sports, Racing, Simulation, Puzzle, Shooter, Horror |
| platform | string | PC, PlayStation, Xbox, Switch, Mobile |
| release_date | string | `YYYY-MM-DD` |
| price | number | |
| publisher_name | string | |
| age_rating | string | E, E10+, T, M |
| rating | number | 1.0 a 5.0, puede variar entre requests |
| description | string | Resumen + ultima nota de actualizacion (cambia entre requests) |
| cover_image_url | string | URL |
| active_players | integer | Jugadores activos (cambia entre requests) |
| updated_at | string | ISO 8601 UTC (cambia entre requests) |

Errores: `400 invalid_request`, `401 unauthorized | invalid_token | token_expired`, `500 server_error`.
Todos los errores tienen la forma `{ "error": "...", "message": "...", "request_id": "..." }`.
Toda respuesta incluye el header `X-Request-Id`.

## Sistemas y credenciales

Hay hasta 6 sistemas: `client_id` = `system-1` ... `system-6`. Cada uno tiene su propio secret,
y cada uno puede tener un escenario de error distinto.

## Panel de administracion

- Panel web: `/panel` (pegar la `ADMIN_API_KEY`).
- API: `/admin/systems` (header `x-admin-key`):
  - `GET /admin/systems`: estado, estadisticas y actividad reciente
  - `PUT /admin/systems/:id/scenario` con `{ "scenario": "data_500", "times": 3 }` (`times` opcional)
  - `DELETE /admin/systems/:id/scenario`
  - `DELETE /admin/systems`: resetea todos

Escenarios de prueba disponibles por sistema:

| Escenario | Efecto |
|---|---|
| jwt_invalid_signature | Token con firma invalida; `/api/games` responde 401 |
| jwt_expired | Token ya vencido; `/api/games` responde 401 |
| token_500 | `/auth/token` responde 500 |
| token_rejected | `/auth/token` responde 401 con credenciales validas |
| data_malformed_json | JSON truncado (no parsea) |
| data_missing_fields | Faltan campos (title, external_id, price) |
| data_wrong_types | Tipos incorrectos |
| data_duplicates | `external_id` repetidos |
| data_slow | Demora `DATA_SLOW_MS` (default 15s) |
| data_500 | `/api/games` responde 500 |
| data_empty | Data vacia |

El estado de los escenarios vive en memoria y se pierde en cada redeploy
(usar `DEFAULT_SCENARIOS` para arrancar con errores ya configurados).

## Desarrollo y deploy

```bash
cp .env.example .env   # completar secrets
npm install
npm run dev
```

Railway: build `npm run build`, start `npm run start`. Definir las variables de `.env.example`.
