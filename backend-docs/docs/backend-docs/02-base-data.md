---
id: 02-base-data
title: Base Data
sidebar_label: Base Data
sidebar_position: 2
---

# Base Data Module

Manages the foundational reference data used across the system: the Ethiopian administrative location hierarchy and religion lookup data. All entities in this module extend a shared `BaseData` class and follow the same CRUD pattern.

---

## Shared Base Fields

All entities in this module inherit from `BaseData`, which itself extends `BaseEntity`:

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Auto-generated primary key |
| `name` | String | Required. Entity name |
| `description` | String | Optional description |
| `isDeleted` | boolean | Soft delete flag, default `false` |

---

## Location Hierarchy

```
Region
  └── Zone  (isSpecialWoreda flag)
        └── Woreda
              └── Kebele
```

Each level holds a foreign key reference to its parent. Responses include both the parent's `id` and `name` for convenience.

---

## Models

### Region
Table: `regions`

No extra fields beyond `BaseData`. Parent of all zones.

### Zone
Table: `zones`

| Field | Type | Description |
|---|---|---|
| `region` | Region | Parent region (FK: `region_id`) |
| `isSpecialWoreda` | boolean | Marks zones that are special woredas, default `false` |

### Woreda
Table: `woreda`

| Field | Type | Description |
|---|---|---|
| `zone` | Zone | Parent zone (FK: `zone_id`) |

### Kebele
Table: `kebele`

| Field | Type | Description |
|---|---|---|
| `woreda` | Woreda | Parent woreda (FK: `woreda_id`) |

### Religion
Table: `religions`

No extra fields beyond `BaseData`. Used as a reference on `Member`.

---

## Request DTOs

### Create (shared base)
All create DTOs extend `CreateBaseData`:

| Field | Validation | Description |
|---|---|---|
| `name` | `@NotBlank` | Required |
| `description` | — | Optional |

Additional fields per entity:

| Entity | Extra Field | Validation |
|---|---|---|
| Zone | `regionId` (UUID) | `@NotNull` |
| Zone | `isSpecialWoreda` (boolean) | Optional, default `false` |
| Woreda | `zoneId` (UUID) | `@NotNull` |
| Kebele | `woredaId` (UUID) | `@NotNull` |

### Update (shared base)
All update DTOs extend `UpdateBaseData`. All fields are optional (partial update):

| Field | Description |
|---|---|
| `name` | New name |
| `description` | New description |

---

## API Endpoints

### Region — `api/region`

---

#### POST `api/region`
Create a new region.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "name": "Oromia",
  "description": "Oromia Regional State"
}
```
- Responses:
  - `201` — Region created successfully
  - `400` — Invalid request body or region already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/region/{id}`
Get a region by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Region retrieved successfully
  - `401` — Unauthorized
  - `404` — Region not found

---

#### GET `api/region`
Get all regions (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name or description |

- Responses:
  - `200` — Regions retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/region/{id}`
Update a region.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated Name",
  "description": "Updated description"
}
```
- Responses:
  - `200` — Region updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Region not found

---

#### DELETE `api/region/{id}`
Soft delete a region.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Region deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Region not found

---

### Zone — `api/zone`

---

#### POST `api/zone`
Create a new zone.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "name": "West Hararghe",
  "description": "Zone in Oromia",
  "regionId": "uuid-of-region",
  "isSpecialWoreda": false
}
```
- Responses:
  - `201` — Zone created successfully
  - `400` — Invalid request body or zone already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/zone/{id}`
Get a zone by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Zone retrieved successfully
  - `401` — Unauthorized
  - `404` — Zone not found

---

#### GET `api/zone`
Get all zones (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name or description |
| `region-id` | UUID | No | Filter by region |
| `is-special-woreda` | boolean | No | Filter by special woreda flag |

- Responses:
  - `200` — Zones retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/zone/{id}`
Update a zone.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated Zone Name",
  "description": "Updated description"
}
```
- Responses:
  - `200` — Zone updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Zone not found

---

#### DELETE `api/zone/{id}`
Soft delete a zone.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Zone deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Zone not found

---

### Woreda — `api/woreda`

---

#### POST `api/woreda`
Create a new woreda.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "name": "Chiro",
  "description": "Woreda in West Hararghe",
  "zoneId": "uuid-of-zone"
}
```
- Responses:
  - `201` — Woreda created successfully
  - `400` — Invalid request body or woreda already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/woreda/{id}`
Get a woreda by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Woreda retrieved successfully
  - `401` — Unauthorized
  - `404` — Woreda not found

---

#### GET `api/woreda`
Get all woredas (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name or description |
| `zone-id` | UUID | No | Filter by zone |
| `region-id` | UUID | No | Filter by region |

- Responses:
  - `200` — Woredas retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/woreda/{id}`
Update a woreda.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated Woreda Name",
  "description": "Updated description"
}
```
- Responses:
  - `200` — Woreda updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Woreda not found

---

#### DELETE `api/woreda/{id}`
Soft delete a woreda.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Woreda deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Woreda not found

---

### Kebele — `api/kebele`

---

#### POST `api/kebele`
Create a new kebele.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "name": "Kebele 01",
  "description": "First kebele in Chiro",
  "woredaId": "uuid-of-woreda"
}
```
- Responses:
  - `201` — Kebele created successfully
  - `400` — Invalid request body or kebele already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/kebele/{id}`
Get a kebele by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Kebele retrieved successfully
  - `401` — Unauthorized
  - `404` — Kebele not found

---

#### GET `api/kebele`
Get all kebeles (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name or description |
| `woreda-id` | UUID | No | Filter by woreda |
| `zone-id` | UUID | No | Filter by zone |

- Responses:
  - `200` — Kebeles retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/kebele/{id}`
Update a kebele.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated Kebele Name",
  "description": "Updated description"
}
```
- Responses:
  - `200` — Kebele updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Kebele not found

---

#### DELETE `api/kebele/{id}`
Soft delete a kebele.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Kebele deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Kebele not found

---

### Religion — `api/religion`

---

#### POST `api/religion`
Create a new religion.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "name": "Islam",
  "description": "Islamic faith"
}
```
- Responses:
  - `201` — Religion created successfully
  - `400` — Invalid request body or religion already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/religion/{id}`
Get a religion by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Religion retrieved successfully
  - `401` — Unauthorized
  - `404` — Religion not found

---

#### GET `api/religion`
Get all religions (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name or description |

- Responses:
  - `200` — Religions retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/religion/{id}`
Update a religion.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated Name",
  "description": "Updated description"
}
```
- Responses:
  - `200` — Religion updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Religion not found

---

#### DELETE `api/religion/{id}`
Soft delete a religion.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Religion deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Religion not found
