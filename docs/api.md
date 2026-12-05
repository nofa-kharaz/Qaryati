# Qaryati API

- Interactive documentation: `http://localhost:3000/api/docs`
- OpenAPI file: `openapi.json` (can be imported into Apidog or Postman)

## Authentication flow

1. `POST /api/v1/auth/login`

```json
{ "username": "admin", "password": "<password>" }
```

Response `200`:

```json
{ "accessToken": "<jwt>" }
```

2. Send `Authorization: Bearer <jwt>` on protected requests.
3. `GET /api/v1/auth/me` returns `id`, `username`, `email` and `role`.

Roles: `admin`, `editor`, `viewer`. The allowed roles of each protected operation are shown in its `403` description.

## Lists

Paginated lists return:

```json
{ "data": [], "total": 0, "page": 0, "size": 10, "totalPages": 0 }
```

`page` starts at 0 and `size` is at most 100. Exception: `GET /api/v1/crops/{cropId}/villages` uses `page` starting at 1 and `limit`.

## Errors

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["year must not be less than 1800"],
  "path": "/api/v1/villages/1/population",
  "timestamp": "2026-12-05T09:00:00.000Z",
  "requestId": "..."
}
```

| Code | When |
|---|---|
| 400 | Validation failed or referenced record missing |
| 401 | No token, invalid token or wrong credentials |
| 403 | Role not allowed |
| 404 | Not found |
| 409 | Duplicate, conflict or record in use |
| 429 | Rate limit exceeded |
| 502 / 503 | Geocoding provider failed or unavailable |
| 500 | Unexpected error |

## Success codes

`200` for reads and updates, `201` for creation, `200` or `204` for deletion. Login returns `200`.