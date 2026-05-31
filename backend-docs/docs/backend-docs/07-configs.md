---
id: 07-configs
title: Configs
sidebar_label: Configs
sidebar_position: 7
---

# Configs Module

Cross-cutting infrastructure configuration. No API endpoints are exposed here — this module wires together security, file storage, email, async processing, API documentation, and initial data seeding.

---

## Security (`configs/security`)

### SecurityConfig

Configures the Spring Security filter chain.

Key settings:

| Setting | Value |
|---|---|
| CSRF | Disabled |
| Session management | Stateless (JWT-based) |
| CORS | Enabled |
| Method-level security | Enabled via `@EnableMethodSecurity` — supports `@PreAuthorize` on controllers |
| Password encoder | `BCryptPasswordEncoder` |

Public (no token required) routes:

| Pattern | Notes |
|---|---|
| `OPTIONS /**` | Preflight CORS requests |
| `/swagger-ui/**` | Swagger UI |
| `/v3/api-docs/**` | OpenAPI spec |
| `/api/auth/**` | Login, OTP, password reset |

All other routes require a valid JWT Bearer token.

---

### JwtUtil

Handles all JWT operations. Reads configuration from environment/properties:

| Property | Description |
|---|---|
| `secret_key` | HMAC-SHA256 signing key |
| `access_token_validity` | Access token lifetime in minutes |
| `refresh_token_validity` | Refresh token lifetime in days |

Token structure — claims embedded in the access token:

| Claim | Description |
|---|---|
| `sub` | User ID (UUID) |
| `email` | User email |
| `firstName` | User first name |
| `lastName` | User last name |
| `role` | User role (`ROLE_SUPER_ADMIN`, etc.) |
| `iat` | Issued at timestamp |
| `exp` | Expiry timestamp |

Key utility methods:

| Method | Description |
|---|---|
| `createAccessToken(user)` | Generates a signed access token |
| `createRefreshToken(userId)` | Generates a signed refresh token |
| `validateToken(token)` | Returns `true` if token is valid and not expired |
| `getUserId(token)` | Extracts user UUID from token |
| `getRole(token)` | Extracts user role from token |
| `getUserIdFromRequest(request)` | Extracts user UUID from `Authorization` header |
| `isFacilitator(request)` | Returns `true` if the authenticated user is a facilitator |
| `resolveToken(request)` | Strips `Bearer ` prefix and returns raw token |

---

### JwtAuthorizationFilter

A `OncePerRequestFilter` that intercepts every request, extracts the JWT from the `Authorization` header, validates it, and sets the `SecurityContext` with the authenticated user's details and role. Requests without a valid token are rejected with `401`.

---

### CustomUserDetailsService

Implements Spring Security's `UserDetailsService`. Loads a `User` by email from the database and wraps it in a `UserDetails` object for authentication.

---

## MinIO File Storage (`configs/minio`)

### MinioConfig

Creates and registers the `MinioClient` bean using properties:

| Property | Description |
|---|---|
| `minio.url` | MinIO server URL |
| `minio.access-key` | Access key |
| `minio.secret-key` | Secret key |

---

### MinioService

Provides two operations used across the application:

#### `uploadImage(file, folder)`
Uploads a `MultipartFile` to MinIO.

- Creates the configured bucket if it does not exist.
- Generates a unique object name: `{folder}/{uuid}-{originalFilename}`.
- Returns the raw URL: `{minio.url}/{bucket}/{folder}/{uuid}-{filename}`.
- Used by: `MemberService` for national ID uploads.

| Property | Description |
|---|---|
| `minio.bucket-name` | Target bucket name |

#### `getPresignedUrl(objectPath)`
Generates a time-limited presigned `GET` URL for a stored object.

- Used when returning member national ID URLs in responses.
- Returns `null` if the object path is null or an error occurs.

---

## Email (`configs/email`)

### EmailService

Sends HTML emails asynchronously using Spring Mail and Thymeleaf templates. Both methods are annotated `@Async` so they do not block the calling thread.

Email is configured via standard Spring Mail properties:

| Property | Description |
|---|---|
| `spring.mail.username` | Sender email address |
| `spring.mail.host` | SMTP host |
| `spring.mail.port` | SMTP port |
| `spring.mail.password` | SMTP password |

#### `sendWelcomeEmail(toEmail, firstName, temporaryPassword)`
Sent when a new user is created by a `SUPER_ADMIN`.

- Template: `welcome-email` (Thymeleaf)
- Subject: `Welcome to Weema Community Management`
- Variables passed to template: `firstName`, `email`, `temporaryPassword`, `appName`

#### `sendOtpEmail(toEmail, firstName, otp)`
Sent when a user requests a password reset OTP.

- Template: `otp-email` (Thymeleaf)
- Subject: `Password Reset OTP - Weema Community Management`
- Variables passed to template: `firstName`, `otp`, `appName`

---

## Async Processing (`AsyncConfig`)

Enables Spring's `@Async` support application-wide via `@EnableAsync`. This allows `EmailService` methods to run on a separate thread pool without blocking HTTP request threads.

---

## OpenAPI / Swagger (`configs/utils/OpenApiConfig`)

Configures the Swagger UI and OpenAPI spec served at `/swagger-ui/index.html`.

| Setting | Value |
|---|---|
| API title | Weema Community Program Management API |
| Version | 1.0.0 |
| Security scheme name | `bearerAuth` |
| Security scheme type | HTTP Bearer (JWT) |
| Token location | `Authorization` header |

The `bearerAuth` scheme name is referenced by `@SecurityRequirement(name = "bearerAuth")` on all secured controllers.

---

## Data Seeder (`configs/utils/DataSeeder`)

Runs once on application startup (`CommandLineRunner`). Seeds a default `SUPER_ADMIN` user if no users exist in the database.

Default credentials:

| Field | Value |
|---|---|
| Email | `admin@weema.com` |
| Password | `Abc@1234` |
| Role | `ROLE_SUPER_ADMIN` |

The password is hashed with BCrypt before being stored. This seed only runs when the `users` table is empty — it is safe to leave in place in production as it will not overwrite existing data.

---

## Environment Variables

Key variables expected in `.env` / application properties:

| Variable | Used By | Description |
|---|---|---|
| `secret_key` | JwtUtil | JWT signing secret |
| `access_token_validity` | JwtUtil | Access token TTL in minutes |
| `refresh_token_validity` | JwtUtil | Refresh token TTL in days |
| `minio.url` | MinioConfig, MinioService | MinIO server endpoint |
| `minio.access-key` | MinioConfig | MinIO access key |
| `minio.secret-key` | MinioConfig | MinIO secret key |
| `minio.bucket-name` | MinioService | Target storage bucket |
| `spring.mail.username` | EmailService | Sender address |
| `spring.mail.host` | EmailService | SMTP host |
| `spring.mail.port` | EmailService | SMTP port |
| `spring.mail.password` | EmailService | SMTP password |
| `spring.datasource.url` | JPA/Flyway | PostgreSQL connection URL |
| `spring.datasource.username` | JPA/Flyway | DB username |
| `spring.datasource.password` | JPA/Flyway | DB password |
