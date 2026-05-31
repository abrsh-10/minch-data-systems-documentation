---
id: auth
title: Authentication
sidebar_label: Authentication
sidebar_position: 2
---

# Authentication Module

Handles user login, session persistence, OTP-based password reset, token lifecycle management, and first-time login enforcement.

---

## Screens & Pages

### Splash Screen — `SplashScreenPage` (`/`)

Entry point of the app. Plays a branded intro animation (fade + scale + slide) then delegates to `SplashScreenController.checkAuthStatus()`.

**Animation sequence:**
- Logo fades in and scales from 0.5 to 1.0 over 700 ms
- App name and subtitle slide up and fade in
- A loading spinner is shown while the auth check runs

**Auth check flow (`SplashScreenController`):**
1. Reads the stored access token from `LocalStorage`
2. If token exists and is still valid (more than 3 min remaining) — redirects to `/baseScreen`
3. If token is expiring soon — attempts a silent refresh via `POST /auth/refresh`
4. If refresh succeeds — saves new tokens and redirects to `/baseScreen`
5. If no token or refresh fails — redirects to `/login`

---

### Login Page — `LoginPage` (`/login`)

Branded login form with the MINCH Data Systems logo and tagline.

**Fields:**
- Email (validated, required)
- Password (validated, required, obscured)

**Features:**
- Remember Me checkbox — persists email and password to `LocalStorage` so they are pre-filled on next launch. Credentials are also reloaded when the app returns to the foreground (`AppLifecycleState.resumed`).
- Forgot Password link — navigates to `/forgotPassword`
- Back navigation is blocked while a login request is in flight (`PopScope(canPop: false)`)
- Loading state shown on the button via `isLoggingIn` observable
- Footer shows the current year, company name, and all rights reserved text

**Login flow:**
1. Validates the form
2. Saves credentials if Remember Me is checked
3. Calls `AuthController.login(email, password)`
4. On success: tokens and user details are stored; app navigates to `/baseScreen`
5. On first-time login: `ForcedPasswordChangeDialog` is shown before proceeding

---

### Forgot Password Page — `ForgotPasswordPage` (`/forgotPassword`)

A single-page three-step wizard. The active step is driven by `AuthController.forgotPasswordPage` (0 / 1 / 2). A back arrow in the header steps backward through the wizard or pops the route at step 0.

A full-screen loading overlay (`LoadingOverlayWidget`) covers the page during any async operation, showing a human-readable reason string.

#### Step 0 — Request OTP (`RequestOtpWidget`)

- Email input field (required)
- Hint text informs the user that the OTP will be sent via SMS
- The phone number is prefixed with `+251` before the API call
- Submit button is disabled and shows a countdown while the resend timer is active
- After a successful send, an "Already have a code?" link appears to skip directly to step 1

#### Step 1 — Verify OTP (`VerifyOtpWidget`)

- Displays the email the code was sent to
- Custom 6-box OTP input (`CustomOtpInput`) driven by a custom number pad (`CustomNumberPad`)
- Submit button activates only when all 6 digits are entered
- Resend link shown when the 60-second countdown expires; shows `mm:ss` countdown while waiting
- Calls `AuthController.verifyOtp(code)` on submit or when the number pad submit key is pressed

#### Step 2 — Reset Password (`ResetPasswordWidget`)

- New Password field (required, auto-validates on interaction)
- Confirm Password field (must match new password)
- Password rules hint text displayed below the fields
- Calls `AuthController.resetPassword(newPassword)` on valid submit
- On success: navigates to `/login`

---

### Forced Password Change Dialog — `ForcedPasswordChangeDialog`

Shown as a non-dismissible dialog immediately after first-time login.

**Fields:**
- Current Password
- New Password (validated inline)
- Confirm New Password

**Password rules enforced:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (`@$!%*?&`)
- Must differ from the current password

**Actions:**
- Change Password — submits the change and proceeds to the app
- Skip for now — closes the dialog and proceeds without changing (calls `onPasswordChanged` callback)

---

## Controllers

### `AuthController`

| Observable | Type | Description |
|---|---|---|
| `isLoggingIn` | `RxBool` | Login request in progress |
| `isRequestingOtp` | `RxBool` | OTP request in progress |
| `isVerifyingOtp` | `RxBool` | OTP verification in progress |
| `isResettingPassword` | `RxBool` | Password reset in progress |
| `forgotPasswordPage` | `RxInt` | Active wizard step (0 / 1 / 2) |
| `forgotEmail` | `Rx<String>` | Email captured in step 0, reused in steps 1 and 2 |
| `otp` | `Rx<String>` | OTP captured in step 1, sent with the reset request |
| `canResend` | `RxBool` | Whether the resend button is enabled |
| `countdown` | `RxInt` | Seconds remaining before resend is allowed |

**Methods:**

| Method | Description |
|---|---|
| `login(email, password)` | Delegates to `AuthUseCase.login()` |
| `requestOtp(email)` | Sends OTP; starts 60-second countdown; advances wizard to step 1 |
| `verifyOtp(code)` | Verifies OTP; advances wizard to step 2 on success |
| `resetPassword(newPassword)` | Resets password using stored email and OTP; navigates to `/login` |
| `logout()` | Delegates to `AuthUseCase.logout()` |

### `SplashScreenController`

Single method: `checkAuthStatus()` — calls `AuthUseCase.checkToken()` to determine where to route the user.

---

## Use Case — `AuthUseCase`

Orchestrates business logic between the controller and `AuthRepository`. Uses `dartz` `Either<Failure, T>` for error handling throughout.

| Method | Description |
|---|---|
| `login(email, password)` | Authenticates, decodes JWT, saves tokens and user details, handles first-time login |
| `checkToken()` | Reads stored token; refreshes if expiring in 3 min or less; redirects accordingly |
| `refreshToken()` | Forces a token refresh without the expiry check |
| `requestOtp(email)` | Requests a one-time password |
| `verifyOtp(email, code)` | Validates the OTP |
| `resetPassword(email, otp, newPassword)` | Submits the new password |
| `logout()` | Clears all local data, sync queue, and navigates to `/login` |
| `checkUserRoleAndRedirect(accessToken)` | Decodes JWT role; routes `ROLE_FACILITATOR` to `/baseScreen`, shows error for any other role |
| `_shouldRefreshToken(token)` | Returns `true` if the JWT expires within 3 minutes |

**First-time login handling:**
After a successful login, if `AuthResponse.isFirstTimeLogin == true`, the use case shows `ForcedPasswordChangeDialog` before routing to the app. Cache and sync queue are always cleared on login to avoid data bleed from a previous user session.

---

## Data Layer

### `AuthRemoteDataSource`

Wraps `ApiClient` (Dio) for all auth endpoints. Shows a success toast on each successful response.

| Method | HTTP | Endpoint |
|---|---|---|
| `login(email, password)` | POST | `/auth/login` |
| `refreshToken(refreshToken)` | POST | `/auth/refresh` |
| `requestOtp(email)` | PATCH | `/auth/request-otp/{email}` |
| `verifyOtp(email, otp)` | GET | `/auth/verify-otp/{email}/{otp}` |
| `resetPassword(email, otp, newPassword)` | POST | `/auth/reset-password` |

### `AuthRepository`

Wraps each `AuthRemoteDataSource` call in a try/catch and maps exceptions to `Failure` objects via `mapExceptionToFailure()`, returning `Either<Failure, T>`.

### `AuthResponse` model

```dart
class AuthResponse {
  final String email;
  final String role;
  final String accessToken;
  final String refreshToken;
  final bool isFirstTimeLogin;
}
```

---

## Token Management — `ApiInterceptor`

Applied globally to every Dio request.

- Attaches `Authorization: Bearer <accessToken>` header to all requests
- On `401 Unauthorized`: attempts a silent token refresh via `POST /auth/refresh`
  - If refresh succeeds: retries the original request with the new token
  - If refresh fails: clears session and redirects to `/login`
- `ApiInterceptor.setLoggingOut(true)` suppresses the 401 handler during intentional logout to prevent a race condition

---

## Session Persistence — `LocalStorage`

Stored via `GetStorage` and `flutter_secure_storage`:

| Key | Value |
|---|---|
| `userId` | Decoded from JWT `sub` claim |
| `userEmail` | User email |
| `userRole` | User role string |
| `firstName` / `lastName` | User display name |
| `accessToken` | JWT access token |
| `refreshToken` | JWT refresh token |
| `rememberMe` | Boolean flag |
| `savedEmail` / `savedPassword` | Credentials for Remember Me |

---

## Dependency Injection — `AuthBinding`

Registered lazily for the `/`, `/login`, and `/forgotPassword` routes:

```
ApiClient
  └─ AuthRemoteDataSource
       └─ AuthRepository
            └─ AuthUseCase ──── LocalStorage
                 ├─ SplashScreenController
                 └─ AuthController
```

---

## Navigation Flow

```
App Start
  └─ SplashScreen (/)
       ├─ Valid token          ──► /baseScreen
       ├─ Token refreshed      ──► /baseScreen
       └─ No token / expired   ──► /login
                                     ├─ Login success (normal)      ──► /baseScreen
                                     ├─ Login success (first-time)  ──► ForcedPasswordChangeDialog ──► /baseScreen
                                     └─ Forgot Password ──► /forgotPassword
                                                              ├─ Step 0: Request OTP
                                                              ├─ Step 1: Verify OTP
                                                              └─ Step 2: Reset Password ──► /login
```
