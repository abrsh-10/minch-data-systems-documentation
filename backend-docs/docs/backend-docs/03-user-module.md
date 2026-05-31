---
id: 03-user-module
title: User Module
sidebar_label: User Module
sidebar_position: 3
---

# User Module

Handles user accounts, authentication, session management, and profile operations. Split across two controllers: `AuthController` for auth flows and `UserController` for account/profile management.

---

## Models

### User
Table: `users`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Auto-generated primary key (from `BaseEntity`) |
| `firstName` | String | No | User's first name |
| `lastName` | String | Yes | User's last name |
| `email` | String | Yes | Unique email address |
| `phoneNumber` | String | Yes | Unique phone number |
| `password` | String | — | Bcrypt-hashed, never returned in responses |
| `role` | Role (enum) | Yes | User's assigned role |
| `isActive` | boolean | No | Whether the account is active |
| `isFirstTimeLogin` | boolean | Yes | Flags first login — used to prompt password change |

### OTP
Table: `otps`

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `code` | String | The OTP code (hidden from responses) |
| `numberOfTries` | Integer | Tracks failed verification attempts |
| `user` | User | One-to-one relation to the user |

### RefreshToken
Table: `refresh_tokens`

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `token` | String | The refresh token string |
| `expiryDate` | Long | Unix timestamp of expiry |
| `userId` | UUID | Reference to the owning user |

---

## Roles

| Value | Description |
|---|---|
| `ROLE_SUPER_ADMIN` | Full system access |
| `ROLE_CLUSTER_ADMIN` | Manages clusters, SHGs, members within scope |
| `ROLE_FACILITATOR` | Field worker — creates SHGs/members, conducts surveys |

---

## Password Policy

Passwords must be at least 8 characters and include:
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (`@$!%*?&`)

---

## API Endpoints

### Authentication — `api/auth`

---

#### POST `api/auth/login`
Authenticate with email and password. Returns an access token and a refresh token.

- Auth: Not required
- Body:
```json
{
  "email": "admin@weema.com",
  "password": "Abc@1234"
}
```
- Responses:
  - `200` — Login successful, returns `accessToken` and `refreshToken`
  - `400` — Invalid request body
  - `401` — Invalid credentials

---

#### POST `api/auth/refresh`
Get a new access token using a valid refresh token.

- Auth: Not required
- Body:
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```
- Responses:
  - `200` — New access token returned
  - `400` — Invalid request body
  - `401` — Invalid or expired refresh token

---

#### PATCH `api/auth/request-otp/{email}`
Send a one-time password to the user's email for password reset.

- Auth: Not required
- Path param: `email` (string) — user's email address
- Responses:
  - `200` — OTP sent successfully
  - `404` — User not found
  - `429` — Too many OTP requests

---

#### GET `api/auth/verify-otp/{email}/{otp}`
Verify the OTP sent to the user's email.

- Auth: Not required
- Path params:

| Param | Type | Description |
|---|---|---|
| `email` | string | User's email address |
| `otp` | string | The OTP received via email |

- Responses:
  - `200` — OTP verified successfully
  - `400` — Invalid or expired OTP
  - `404` — User not found

---

#### POST `api/auth/reset-password`
Reset the user's password after OTP verification.

- Auth: Not required
- Body:
```json
{
  "email": "user@example.com",
  "otp": "123456",
  "newPassword": "NewPassword@123"
}
```
- Validation: `email`, `otp`, `newPassword` are all `@NotBlank`
- Responses:
  - `200` — Password reset successfully
  - `400` — Invalid OTP or request body
  - `404` — User not found

---

#### POST `api/auth/logout`
Logout and invalidate the current refresh token.

- Auth: Required (`Authorization: Bearer <token>`)
- Body: None
- Responses:
  - `200` — Logout successful
  - `401` — Unauthorized
  - `403` — Forbidden

---

### User Management — `api/user`

All endpoints require a valid Bearer token.

---

#### POST `api/user/create`
Create a new user account. A temporary password is auto-generated and sent to the user's email.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@weema.com",
  "phoneNumber": "+251911234567",
  "role": "ROLE_FACILITATOR"
}
```
- Validation:
  - `firstName` — `@NotBlank`
  - `lastName` — `@NotBlank`
  - `email` — `@NotBlank`, must match email format
  - `phoneNumber` — `@NotBlank`
  - `role` — `@NotNull`, must be a valid `Role` enum value
- Responses:
  - `201` — User created successfully
  - `400` — Invalid request body or email already exists
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/user/me`
Get the profile of the currently authenticated user.

- Auth: Required
- Role: Any authenticated user
- Body: None
- Responses:
  - `200` — Profile retrieved successfully
  - `401` — Unauthorized
  - `404` — User not found

---

#### PATCH `api/user/edit-profile`
Update the profile of the currently authenticated user.

- Auth: Required
- Role: Any authenticated user
- Body (all fields optional):
```json
{
  "firstName": "John",
  "lastName": "Updated"
}
```
- Responses:
  - `200` — Profile updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `404` — User not found

---

#### POST `api/user/change-password`
Change the password for the currently authenticated user.

- Auth: Required
- Role: Any authenticated user
- Body:
```json
{
  "oldPassword": "OldPassword@123",
  "newPassword": "NewPassword@123"
}
```
- Validation:
  - `oldPassword` — `@NotBlank`
  - `newPassword` — `@NotBlank`, must meet password policy
- Responses:
  - `200` — Password changed successfully
  - `400` — Invalid request body or old password incorrect
  - `401` — Unauthorized

---

#### PATCH `api/user/toggle-activation/{id}`
Activate or deactivate a user account.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body: None
- Responses:
  - `200` — Activation status toggled successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — User not found

---

#### GET `api/user`
Get all users (paginated).

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by name or email |
| `roles` | Set\<Role\> | No | Filter by one or more roles |
| `is-active` | boolean | No | Filter by activation status |

- Responses:
  - `200` — Users retrieved successfully
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/user/{id}`
Get a specific user by ID.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — User retrieved successfully
  - `401` — Unauthorized
  - `404` — User not found
