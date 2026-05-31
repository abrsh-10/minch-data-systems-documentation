---
id: 04-cluster-management
title: Cluster Management
sidebar_label: Cluster Management
sidebar_position: 4
---

# Cluster Management Module

Manages the core organizational hierarchy of the community program: Federations, Clusters, Self Help Groups (SHGs), and Members. Each level nests inside the one above it.

```
Federation
  └── Cluster
        └── Self Help Group (SHG)
              └── Member
```

---

## Enums

| Enum | Values |
|---|---|
| `FederationStatus` | `ACTIVE`, `INACTIVE` |
| `ClusterStatus` | `ACTIVE`, `INACTIVE` |
| `SelfHelpGroupStatus` | `ACTIVE`, `INACTIVE` |
| `MemberStatus` | `ACTIVE`, `INACTIVE` |
| `Gender` | `MALE`, `FEMALE` |
| `MaritalStatus` | `MARRIED`, `SINGLE`, `WIDOWED`, `DIVORCED` |
| `EstablishedByType` | `FACILITATOR`, `CLA` |

---

## Models

### Federation
Table: `federations`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `name` | String | No | Federation name |
| `description` | String | Yes | Optional description |
| `location` | String | Yes | Free-text location |
| `status` | FederationStatus | No | Default `ACTIVE` |
| `manager` | User | Yes | Assigned manager (FK: `manager_id`) |
| `clusters` | List\<Cluster\> | — | Child clusters |
| `isDeleted` | boolean | No | Soft delete flag |

### Cluster
Table: `clusters`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `name` | String | No | Cluster name |
| `description` | String | Yes | Optional description |
| `location` | String | Yes | Free-text location |
| `status` | ClusterStatus | No | Default `ACTIVE` |
| `manager` | User | Yes | Assigned manager (FK: `manager_id`) |
| `facilitator` | User | Yes | Assigned facilitator (FK: `facilitator_id`) |
| `federation` | Federation | Yes | Parent federation (FK: `federation_id`) |
| `selfHelpGroups` | List\<SelfHelpGroup\> | — | Child SHGs |
| `isDeleted` | boolean | No | Soft delete flag |

### SelfHelpGroup
Table: `self_help_groups`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `name` | String | No | SHG name |
| `description` | String | Yes | Optional description |
| `location` | String | Yes | Free-text location |
| `latitude` | Double | Yes | GPS latitude |
| `longitude` | Double | Yes | GPS longitude |
| `status` | SelfHelpGroupStatus | No | Default `ACTIVE` |
| `woreda` | Woreda | Yes | Location woreda (FK: `woreda_id`) |
| `kebele` | Kebele | Yes | Location kebele (FK: `kebele_id`) |
| `cluster` | Cluster | Yes | Parent cluster (FK: `cluster_id`) |
| `facilitator` | User | Yes | Assigned facilitator (FK: `facilitator_id`) |
| `establishedByType` | EstablishedByType | Yes | `FACILITATOR` or `CLA` |
| `dateEstablished` | LocalDate | No | Date the SHG was established |
| `isLocked` | boolean | No | When locked, facilitators cannot edit or delete |
| `isDeleted` | boolean | No | Soft delete flag |
| `members` | List\<Member\> | — | Child members |

### Member
Table: `members`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `firstName` | String | No | First name |
| `lastName` | String | No | Last name |
| `contactPhone` | String | Yes | Phone number |
| `gender` | Gender | No | `MALE` or `FEMALE` |
| `dateOfBirth` | LocalDate | Yes | Date of birth |
| `maritalStatus` | MaritalStatus | Yes | Marital status |
| `religion` | Religion | Yes | Religion reference (FK: `religion_id`) |
| `nationalIdUrl` | String | Yes | MinIO object key for national ID document |
| `status` | MemberStatus | No | Default `ACTIVE` |
| `selfHelpGroup` | SelfHelpGroup | No | Parent SHG (FK: `self_help_group_id`) |
| `fan` | String | Yes | Unique field agent number |
| `dateJoinedShg` | LocalDate | Yes | Date the member joined the SHG |
| `isLocked` | boolean | No | When locked, facilitators cannot edit or delete |
| `isDeleted` | boolean | No | Soft delete flag |

---

## Locking Behavior

Both SHGs and Members support a lock mechanism:
- `ROLE_SUPER_ADMIN` and `ROLE_CLUSTER_ADMIN` can lock/unlock individually or in bulk.
- Once locked, `ROLE_FACILITATOR` cannot edit or delete the record.
- Bulk lock/unlock accepts a list of IDs via `BulkIdsDTO`.

---

## API Endpoints

### Federation — `api/federation`

---

#### POST `api/federation`
Create a new federation.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "name": "Oromia Federation",
  "description": "Federation covering Oromia region",
  "location": "Addis Ababa",
  "status": "ACTIVE",
  "managerId": "uuid-of-manager-user"
}
```
- Validation: `name` — `@NotBlank`
- Responses:
  - `201` — Federation created successfully
  - `400` — Invalid request body or federation already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/federation/{id}`
Get a federation by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Federation retrieved successfully
  - `401` — Unauthorized
  - `404` — Federation not found

---

#### GET `api/federation`
Get all federations (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name, description, location, or manager name |
| `status` | FederationStatus | No | Filter by status |
| `manager-id` | UUID | No | Filter by manager |
| `location` | string | No | Filter by location |

- Responses:
  - `200` — Federations retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/federation/{id}`
Update a federation.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "location": "New Location",
  "status": "INACTIVE",
  "managerId": "uuid-of-new-manager"
}
```
- Responses:
  - `200` — Federation updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Federation not found

---

#### DELETE `api/federation/{id}`
Soft delete a federation.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Federation deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Federation not found

---

#### POST `api/federation/{federationId}/clusters`
Assign one or more existing clusters to a federation. Already-assigned clusters are skipped and reported in the errors list.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `federationId` (UUID)
- Body:
```json
["uuid-cluster-1", "uuid-cluster-2"]
```
- Responses:
  - `200` — Clusters processed successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Federation not found

---

#### DELETE `api/federation/{federationId}/clusters/{clusterId}`
Remove a cluster from a federation.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path params: `federationId` (UUID), `clusterId` (UUID)
- Responses:
  - `200` — Cluster removed from federation successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Federation or Cluster not found

---

### Cluster — `api/cluster`

---

#### POST `api/cluster`
Create a new cluster.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "name": "West Cluster",
  "description": "Cluster covering western woredas",
  "location": "Chiro",
  "status": "ACTIVE",
  "managerId": "uuid-of-manager-user"
}
```
- Validation: `name` — `@NotBlank`
- Responses:
  - `201` — Cluster created successfully
  - `400` — Invalid request body or cluster already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/cluster/{id}`
Get a cluster by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Cluster retrieved successfully
  - `401` — Unauthorized
  - `404` — Cluster not found

---

#### GET `api/cluster`
Get all clusters (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name, description, location, manager, woreda, or federation name |
| `status` | ClusterStatus | No | Filter by status |
| `manager-id` | UUID | No | Filter by manager |
| `federation-id` | UUID | No | Filter by federation |
| `location` | string | No | Filter by location |
| `has-shgs` | boolean | No | Filter clusters with/without SHGs |
| `un-assigned-manager` | boolean | No | Filter clusters without a manager |
| `un-assigned-federation` | boolean | No | Filter clusters without a federation |

- Responses:
  - `200` — Clusters retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/cluster/{id}`
Update a cluster.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated Cluster",
  "description": "Updated description",
  "location": "New Location",
  "status": "INACTIVE",
  "managerId": "uuid-of-new-manager"
}
```
- Responses:
  - `200` — Cluster updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Cluster not found

---

#### DELETE `api/cluster/{id}`
Soft delete a cluster.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Cluster deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Cluster not found

---

#### PATCH `api/cluster/{clusterId}/facilitator/{facilitatorId}`
Assign a facilitator to a cluster.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path params: `clusterId` (UUID), `facilitatorId` (UUID)
- Responses:
  - `200` — Facilitator assigned successfully
  - `404` — Cluster or facilitator not found

---

#### DELETE `api/cluster/{clusterId}/facilitator`
Remove the assigned facilitator from a cluster.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `clusterId` (UUID)
- Responses:
  - `200` — Facilitator removed successfully
  - `404` — Cluster not found

---

#### POST `api/cluster/{clusterId}/self-help-groups`
Assign one or more existing SHGs to a cluster. Already-assigned SHGs are skipped and reported in the errors list.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `clusterId` (UUID)
- Body:
```json
["uuid-shg-1", "uuid-shg-2"]
```
- Responses:
  - `200` — Self Help Groups processed successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Cluster not found

---

#### DELETE `api/cluster/{clusterId}/self-help-groups/{shgId}`
Remove an SHG from a cluster.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path params: `clusterId` (UUID), `shgId` (UUID)
- Responses:
  - `200` — Self Help Group removed from cluster successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Cluster or Self Help Group not found

---

### Self Help Group — `api/self-help-group`

---

#### POST `api/self-help-group`
Create a new self help group. If the creator is a Facilitator, their ID is automatically taken from the auth context — `facilitatorId` should not be provided in the request body.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`, `ROLE_FACILITATOR`
- Body:
```json
{
  "name": "Sunrise SHG",
  "description": "Women's savings group",
  "location": "Kebele 03",
  "latitude": 9.0123,
  "longitude": 40.5678,
  "status": "ACTIVE",
  "woredaId": "uuid-of-woreda",
  "kebeleId": "uuid-of-kebele",
  "facilitatorId": "uuid-of-facilitator",
  "establishedByType": "FACILITATOR",
  "dateEstablished": "2023-01-15"
}
```
- Validation:
  - `name` — `@NotBlank`
  - `establishedByType` — `@NotNull`
  - `dateEstablished` — `@NotNull`, `@PastOrPresent`
- Responses:
  - `201` — Self Help Group created successfully
  - `400` — Invalid request body or SHG already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/self-help-group/{id}`
Get a self help group by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Self Help Group retrieved successfully
  - `401` — Unauthorized
  - `404` — Self Help Group not found

---

#### GET `api/self-help-group`
Get all self help groups (paginated). Facilitators automatically see only their own SHGs.

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name, description, or location |
| `status` | SelfHelpGroupStatus | No | Filter by status |
| `facilitator-id` | UUID | No | Filter by facilitator |
| `woreda-id` | UUID | No | Filter by woreda |
| `kebele-id` | UUID | No | Filter by kebele |
| `cluster-id` | UUID | No | Filter by cluster |
| `location` | string | No | Filter by location |
| `has-members` | boolean | No | Filter SHGs with/without members |
| `unassigned-facilitator` | boolean | No | Filter SHGs without a facilitator |
| `unassigned-cluster` | boolean | No | Filter SHGs without a cluster |
| `latitude` | double | No | Latitude for geographic search |
| `longitude` | double | No | Longitude for geographic search |
| `radius-km` | double | No | Search radius in kilometers |
| `is-locked` | boolean | No | Filter by locked status |

- Responses:
  - `200` — Self Help Groups retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/self-help-group/{id}`
Update a self help group. Facilitators can only update SHGs they created.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "name": "Updated SHG Name",
  "description": "Updated description",
  "location": "New Location",
  "status": "INACTIVE"
}
```
- Responses:
  - `200` — Self Help Group updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Self Help Group not found

---

#### DELETE `api/self-help-group/{id}`
Soft delete a self help group. Facilitators can only delete their own pending SHGs.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `id` (UUID)
- Responses:
  - `200` — Self Help Group deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Self Help Group not found

---

#### PATCH `api/self-help-group/{id}/lock`
Lock a self help group. Once locked, facilitators cannot edit or delete it.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Self Help Group locked successfully
  - `404` — Self Help Group not found

---

#### PATCH `api/self-help-group/{id}/unlock`
Unlock a self help group.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Self Help Group unlocked successfully
  - `404` — Self Help Group not found

---

#### PATCH `api/self-help-group/bulk/lock`
Lock multiple self help groups by their IDs.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Body:
```json
{ "ids": ["uuid-shg-1", "uuid-shg-2"] }
```
- Responses:
  - `200` — Self Help Groups locked successfully

---

#### PATCH `api/self-help-group/bulk/unlock`
Unlock multiple self help groups by their IDs.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Body:
```json
{ "ids": ["uuid-shg-1", "uuid-shg-2"] }
```
- Responses:
  - `200` — Self Help Groups unlocked successfully

---

### Member — `api/member`

---

#### POST `api/member`
Create a new member. Accepts `multipart/form-data` to support optional national ID file upload.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`, `ROLE_FACILITATOR`
- Content-Type: `multipart/form-data`
- Fields:

| Field | Type | Required | Description |
|---|---|---|---|
| `firstName` | string | Yes | First name |
| `lastName` | string | Yes | Last name |
| `contactPhone` | string | No | Phone number |
| `gender` | Gender | Yes | `MALE` or `FEMALE` |
| `dateOfBirth` | date | No | Format: `YYYY-MM-DD` |
| `maritalStatus` | MaritalStatus | No | Marital status |
| `religionId` | UUID | No | Religion reference |
| `status` | MemberStatus | No | Default `ACTIVE` |
| `selfHelpGroupId` | UUID | Yes | Parent SHG |
| `fan` | string | No | Unique field agent number |
| `dateJoinedShg` | date | No | Format: `YYYY-MM-DD` |
| `nationalId` | file | No | National ID document (binary) |

- Responses:
  - `201` — Member created successfully
  - `400` — Invalid request body or member already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/member/{id}`
Get a member by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Member retrieved successfully
  - `401` — Unauthorized
  - `404` — Member not found

---

#### GET `api/member`
Get all members (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by first name, last name, contact phone, SHG name, or religion name |
| `status` | MemberStatus | No | Filter by status |
| `gender` | Gender | No | Filter by gender |
| `marital-status` | MaritalStatus | No | Filter by marital status |
| `shg-id` | UUID | No | Filter by SHG |
| `religion-id` | UUID | No | Filter by religion |
| `date-of-birth-from` | date | No | Filter by DOB range start (`YYYY-MM-DD`) |
| `date-of-birth-to` | date | No | Filter by DOB range end (`YYYY-MM-DD`) |
| `age-from` | integer | No | Filter by minimum age |
| `age-to` | integer | No | Filter by maximum age |
| `is-locked` | boolean | No | Filter by locked status |

- Responses:
  - `200` — Members retrieved successfully
  - `401` — Unauthorized

---

#### PATCH `api/member/{id}`
Update a member.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `id` (UUID)
- Body (all fields optional, JSON):
```json
{
  "firstName": "Updated",
  "lastName": "Name",
  "contactPhone": "+251911000000",
  "gender": "FEMALE",
  "maritalStatus": "MARRIED",
  "status": "ACTIVE"
}
```
- Responses:
  - `200` — Member updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Member not found

---

#### DELETE `api/member/{id}`
Soft delete a member.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `id` (UUID)
- Responses:
  - `200` — Member deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Member not found

---

#### PATCH `api/member/{id}/lock`
Lock a member. Once locked, facilitators cannot edit or delete them.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Member locked successfully
  - `404` — Member not found

---

#### PATCH `api/member/{id}/unlock`
Unlock a member.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Member unlocked successfully
  - `404` — Member not found

---

#### PATCH `api/member/bulk/lock`
Lock multiple members by their IDs.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Body:
```json
{ "ids": ["uuid-member-1", "uuid-member-2"] }
```
- Responses:
  - `200` — Members locked successfully

---

#### PATCH `api/member/bulk/unlock`
Unlock multiple members by their IDs.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Body:
```json
{ "ids": ["uuid-member-1", "uuid-member-2"] }
```
- Responses:
  - `200` — Members unlocked successfully

---

#### POST `api/member/{id}/national-id`
Upload a national ID document for a member. Stored in MinIO and a presigned URL is returned for access.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`, `ROLE_FACILITATOR`
- Content-Type: `multipart/form-data`
- Path param: `id` (UUID)
- Form field: `file` (binary)
- Responses:
  - `200` — National ID uploaded successfully, returns presigned URL
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Member not found
