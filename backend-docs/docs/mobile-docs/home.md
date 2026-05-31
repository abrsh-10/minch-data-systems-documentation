---
id: home
title: Home & Profile
sidebar_label: Home & Profile
sidebar_position: 3
---

# Home & Profile Module

The home module is the main shell of the app after login. It hosts the bottom navigation, the dashboard landing page, and all user profile management actions.

---

## App Shell — `BaseScreen` (`/baseScreen`)

`BaseScreen` is the root widget for authenticated users. It wraps three tabs in an `IndexedStack` so each tab preserves its scroll and navigation state.

**Tabs:**

| Index | Label | Navigator Key | Content |
|---|---|---|---|
| 0 | Home | `NavIds.home` | `HomeNav` → `HomePage` |
| 1 | SHG | `NavIds.shg` | `ShgNav` → `ShgsPage` |
| 2 | Members | `NavIds.members` | `MembersNav` → `MembersPage` |

**Back navigation behavior:**
- If the current tab has a nested route on its stack, the back button pops that nested route.
- If the current tab is at its root, the back button resets to tab 0 (Home) instead of exiting the app.
- `PopScope(canPop: false)` intercepts the system back gesture to apply this logic.

---

## Bottom Navigation Bar — `BottomNavBar`

Pill-shaped custom bottom bar driven by `NavigationController.currentIndex`.

- Active tab: icon fills, label bolds, background tinted with primary color at 8% opacity.
- Inactive tab: outlined icon, secondary color label.
- Switching tabs calls `NavigationController.changePage(index)` which:
  1. Pops the previous tab's nested navigator back to its root.
  2. Updates `currentIndex`.
  3. Calls `_refreshTab(index)` to reload data for the newly selected tab.

**Tab refresh on switch:**

| Tab | Refresh action |
|---|---|
| Home (0) | `SurveyController.refresh()` |
| SHG (1) | `ShgController.loadShgs(refresh: true)` |
| Members (2) | `MemberController.refresh()` |

---

## Home Page — `HomePage`

The landing dashboard. Uses a `SmartRefresher` with a `WaterDropHeader` for pull-to-refresh, which calls `SurveyController.refresh()`.

### Header card

A gradient card (primary color, top-left to bottom-right) containing:

- **Language toggle** (`LanguageToggle`) — positioned top-right above the card, switches between English and Amharic.
- **Greeting** — "Hello, [First Name]" with a "Welcome back" subtitle.
- **Survey count badge** — a pill showing the number of assigned surveys, or a loading label while surveys are fetching.
- **Sync status icon** (`SyncStatusIcon`) — top-right of the card, shows connectivity and pending sync state.
- **Profile avatar** (`ProfilePictureWidget`) — tappable; opens the Profile Bottom Sheet.

### Survey list section

Below the header:

- Section title: "Assigned Surveys" with a count subtitle.
- "See All" button (visible when surveys exist) — navigates to `SurveysPage`.
- **Loading state**: 6 `SurveyCardShimmer` placeholders while the first page loads.
- **Empty state**: centered icon + "No surveys yet" message with a subtitle.
- **Populated state**: a `SliverList` of `SurveyCard` widgets. Tapping a card navigates to `SurveyDetailPage(surveyId)`.

---

## Profile Bottom Sheet — `ProfileBottomSheet`

Opened by tapping the avatar in the home header. Implemented as a `DraggableScrollableSheet` (initial 55%, min 40%, max 70%).

**Header section:**
- Initials avatar (first + last name initials, primary color background).
- Full name and email displayed below the avatar.

**Action tiles** (`_ActionTile`):

| Action | Icon color | Behavior |
|---|---|---|
| Edit Profile | Blue | Opens Edit Profile bottom sheet |
| Change Password | Yellow | Opens Change Password bottom sheet |
| Logout | Red (destructive) | Opens logout confirmation dialog |

Each tile shows a spinner in place of the chevron while its operation is loading.

---

### Edit Profile Sheet

A `showModalBottomSheet` with a form inside `_BottomSheetScaffold`.

**Fields:**
- First Name (required)
- Last Name (required)

**Behavior:**
- Validates both fields before submitting.
- Calls `HomeController.updateProfile(firstName, lastName)`.
- If offline: saves locally and queues a `PATCH /user/edit-profile` request in `SyncQueue`. Shows an info toast.
- If online: calls the API, saves locally on success, shows a success toast.
- Closes the sheet on success.

---

### Change Password Sheet

A `showModalBottomSheet` with a form inside `_BottomSheetScaffold`.

**Fields:**
- Current Password (required)
- New Password (required, min 6 characters)
- Confirm New Password (must match new password)

**Behavior:**
- Validates all fields before submitting.
- Calls `HomeController.changePassword(currentPassword, newPassword)`.
- Requires an active internet connection — shows a warning toast if offline.
- Calls `POST /user/change-password`.
- Closes the sheet on success.

---

### Logout Confirmation Dialog

A centered `Dialog` with a red logout icon.

- Cancel button — dismisses the dialog.
- Logout button (red) — calls `HomeController.logout()`, shows a spinner while in progress.

**Logout sequence (`HomeController.logout()`):**
1. Attempts `POST /auth/logout` (failure is silently ignored).
2. Sets `ApiInterceptor.setLoggingOut(true)` to suppress 401 handling.
3. Clears `LocalStorage`, `CacheManager` user data, and `SyncQueue`.
4. Resets `SyncService.pendingCount` to 0.
5. Navigates to `/login` with `Get.offAllNamed`.
6. Resets the logout flag after 500 ms.

---

## Controller — `HomeController`

| Observable | Type | Description |
|---|---|---|
| `isLoadingUserData` | `RxBool` | Profile data fetch in progress |
| `userFirstName` | `RxString` | Displayed in header and profile sheet |
| `userLastName` | `RxString` | Displayed in profile sheet |
| `userEmail` | `RxString` | Displayed in profile sheet |
| `userProfilePic` | `RxnString` | Profile picture URL (nullable) |
| `isChangingPassword` | `RxBool` | Change password request in progress |
| `isUpdatingProfile` | `RxBool` | Update profile request in progress |
| `isLoggingOut` | `RxBool` | Logout request in progress |

**Methods:**

| Method | Description |
|---|---|
| `getUserProfile()` | Reads user details from `LocalStorage` and populates observables |
| `updateProfile(firstName, lastName)` | Updates profile online or queues offline; returns `bool` success |
| `changePassword(currentPassword, newPassword)` | Changes password via API; requires connectivity |
| `logout()` | Full logout sequence — clears data and navigates to login |

`getUserProfile()` is called in `onInit()` so the header is populated immediately on navigation.

---

## Sync Status Icon — `SyncStatusIcon`

A reusable widget placed in the home header. Tapping it opens a bottom sheet with detailed sync information.

**Visual states:**

| State | Icon | Color |
|---|---|---|
| Offline | `wifi_off` | Red |
| Online, syncing | `sync` (spinning) | Primary |
| Online, pending items | `sync` (static) + count badge | Primary |
| Online, all synced | `cloud_done` | Green |

**Sync status sheet** (shown on tap):
- Connection status row (Online / Offline)
- Pending changes count row
- Sync state row (Syncing / Waiting / Up to date)
- "Sync Now" button — visible when online and pending count > 0; calls `SyncService.syncPending()`.

---

## Language Toggle — `LanguageToggle`

A pill-shaped animated toggle placed above the home header card.

- Left side: **EN** (English)
- Right side: **አማ** (Amharic)
- A sliding thumb animates between the two sides over 250 ms using `CurvedAnimation(Curves.easeInOut)`.
- Calls `LocaleController.toggle()` on tap, which persists the selection to `GetStorage` and calls `Get.updateLocale()`.
- Accepts a `dark` parameter — when `true` (used on the primary-colored header), the thumb is white and labels use the primary color for the active state.

---

## Profile Picture Widget — `ProfilePictureWidget`

Circular avatar used in the home header.

- **Loading state**: shimmer animation with primary color gradient.
- **With URL**: loads the image via `Image.network` with a loading spinner and an error fallback.
- **Fallback**: solid primary-colored circle with the user's initials (first letter of first + last name).
- Accepts `size` parameter (default 35 dp).

---

## Dependency Injection — `HomeBinding`

Registered for the `HomeNav` navigator (tab 0). Also bootstraps the `SurveyController` since the home page displays the survey list.

```
ApiClient
NetworkInfo
LocalStorage
  └─ HomeController

SurveyRemoteDataSource (SurveyRemoteDataSourceImpl)
SurveyLocalDataSource
  └─ SurveyRepositoryImpl
       └─ SurveyController
```

---

## Navigation Controller — `NavigationController`

Manages the bottom tab state for the entire `BaseScreen`.

| Method | Description |
|---|---|
| `changePage(index)` | Pops nested navigator to root, updates index, refreshes tab data |
| `_refreshTab(index)` | Calls the appropriate controller's refresh method for the given tab |

Static accessor: `NavigationController.to` (via `Get.find()`).
