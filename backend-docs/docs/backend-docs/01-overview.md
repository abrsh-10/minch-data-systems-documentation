---
id: 01-overview
title: Overview
sidebar_label: Overview
sidebar_position: 1
---

# Community Program Management API — Overview

## Description

Backend REST API powering Weema's community program management and dynamic survey data collection system. It supports structured monitoring, impact evaluation, and field data collection across a hierarchical organizational structure.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | Java 17 |
| Framework | Spring Boot 3.3.3 |
| Security | Spring Security + JWT (jjwt 0.11.2) |
| Database | PostgreSQL |
| ORM | Spring Data JPA (Hibernate) |
| Migrations | Flyway |
| File Storage | MinIO |
| Email | Spring Mail + Thymeleaf templates |
| API Docs | SpringDoc OpenAPI (Swagger UI) |
| Build Tool | Maven |
| Containerization | Docker |

---

## Architecture

The application follows a standard layered architecture:

```
Controller → Service → Repository → Database
```

Each module is self-contained with its own controllers, services, repositories, models, DTOs, specifications, and enums.

---

## Module Map

| Module | Base Path | Description |
|---|---|---|
| Authentication | `api/auth` | Login, logout, token refresh, OTP, password reset |
| User Management | `api/user` | User accounts, roles, profile management |
| Base Data — Location | `api/region`, `api/zone`, `api/woreda`, `api/kebele` | Ethiopian administrative location hierarchy |
| Cluster Management | `api/federation`, `api/cluster`, `api/self-help-group`, `api/member` | Organizational hierarchy for community groups |
| Survey Management | `api/survey`, `api/survey-section`, `api/question`, `api/question-option`, `api/survey-submissions` | Dynamic survey builder and submission engine |
| Export | `api/export` | Flat JSON exports for Excel/reporting |

---

## Organizational Hierarchy

The system models a real-world community program structure:

```
Federation
  └── Cluster
        └── Self Help Group (SHG)
              └── Member
```

Surveys are assigned down this hierarchy based on their `targetType`:
- `MEMBER` surveys → assigned to SHGs (members fill them out)
- `SELF_HELP_GROUP` surveys → assigned to Clusters (SHGs fill them out)
- `CLUSTER` surveys → assigned to Federations (Clusters fill them out)

---

## Location Hierarchy

Ethiopian administrative divisions used throughout the system:

```
Region
  └── Zone
        └── Woreda
              └── Kebele
```

---

## Roles

| Role | Description |
|---|---|
| `ROLE_SUPER_ADMIN` | Full system access — manages all data, users, surveys |
| `ROLE_CLUSTER_ADMIN` | Manages clusters, SHGs, members, and locks within their scope |
| `ROLE_FACILITATOR` | Field worker — creates SHGs/members, conducts survey submissions |

---

## Authentication

All endpoints (except login, OTP, and password reset) require a Bearer JWT token in the `Authorization` header:

```
Authorization: Bearer <access_token>
```

Tokens are short-lived. Use `POST /api/auth/refresh` with a refresh token to get a new access token.

---

## Common Response Format

All endpoints return a unified `ApiResponse` envelope:

```json
{
  "statusCode": 200,
  "message": "Success",
  "data": { ... }
}
```

Errors follow the same structure with an appropriate HTTP status code and descriptive message.

---

## Pagination

List endpoints support consistent pagination via query parameters:

| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | integer | 1 | Page number (1-indexed) |
| `page-size` | integer | 10 | Items per page |

---

## Soft Deletes

Most entities use soft deletes — a `isDeleted` flag is set to `true` rather than removing the record. Deleted records are excluded from default queries but can be restored where supported.

---

## CI/CD

The project uses GitHub Actions (`.github/workflows/workflow.yml`) for automated build and deployment pipelines.

---

## Documentation Index

| File | Module |
|---|---|
| [02-base-data.md](./02-base-data.md) | Location hierarchy (Region, Zone, Woreda, Kebele) + Religion |
| [03-user-module.md](./03-user-module.md) | Authentication, users, roles |
| [04-cluster-management.md](./04-cluster-management.md) | Federation, Cluster, SHG, Member |
| [05-survey-management.md](./05-survey-management.md) | Surveys, sections, questions, submissions |
| [06-export.md](./06-export.md) | Data export endpoints |
| [07-configs.md](./07-configs.md) | Security, MinIO, email, async config |
