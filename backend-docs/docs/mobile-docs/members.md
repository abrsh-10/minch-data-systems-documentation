---
id: members
title: Members
sidebar_label: Members
sidebar_position: 5
---

# Members Module

Manages the full lifecycle of members within self-help groups — listing, creating, editing, viewing details, deleting, and image upload — with full offline support.

---

## Screens & Pages

### Members Page — `MembersPage` (`/members`)

The main list view for all members. Also used in a **preset mode** when launched from an SHG detail page with a `presetShgId`, which pre-filters the list to that group and locks the SHG filter.

**App bar:**
- Title: "Members" (or "Group Members" in preset mode)
- Sync status icon
- Add member icon button (top-right)

**Search & filter bar:**
- `SearchFilterBar` with debounced search (1-second delay) calling `MemberController.searchMembers()`
- Filter icon button with an active-filter count badge — opens `MemberFilterBottomSheet`
- Horizontal scrollable status chips: All / Active / Inactive — calls `filterByStatus()`

**List behavior:**
- Infinite scroll: triggers `loadMembers()` when within 200 px of the bottom
- Pull-to-refresh: clears search text and calls `MemberController.refresh()`
- Loading state: `MemberListShimmer` (skeleton cards) while the first page loads
- Empty state (no filters): icon + "No members found" + "Add Member" action button
- Empty state (with filters): "No results found" + "Clear Filters" action button
- Each item renders a `MemberCard` with expand/collapse, View and Edit actions
- A `MemberCardShimmer` is appended at the bottom while the next page loads

**Delete flow:**
- Triggered from the card's context menu
- Shows an `AlertDialog` with Cancel / Delete buttons
- Calls `MemberController.deleteMember(id)` on confirm

**Preset mode isolation:**
- When `presetShgId` is provided, a separate `MemberController` is registered with tag `'preset_shg'` so it never interferes with the shared controller used by the Members tab.
- The isolated controller is deleted when the page is disposed.

**FAB:** "Add Member" — navigates to `CreateMemberPage`, passing `presetShgId` and `controllerTag` when in preset mode.

---

### Create / Edit Member Page — `CreateMemberPage` (`/members/create`, `/members/edit`)

Dual-purpose form page. `isEditing` is `true` when `memberId` is provided.

**Sections:**

#### Personal Information
| Field | Type | Notes |
|---|---|---|
| First Name | Text input | Required |
| Last Name | Text input | Required |
| Contact Phone | Phone input | Optional, prefixed with `+251` on save |
| Gender | Dropdown | FEMALE / MALE, required |
| Date of Birth | Date picker | Optional, max date = 15 years ago |
| Marital Status | Dropdown | SINGLE / MARRIED / DIVORCED / WIDOWED, required |

#### Group Information
| Field | Type | Notes |
|---|---|---|
| Self-Help Group | Searchable dropdown | Loaded from API; disabled and pre-filled in preset mode |
| Date Joined SHG | Date picker | Optional, max date = today |
| Status | Dropdown | ACTIVE / INACTIVE, required |

#### Additional Information
| Field | Type | Notes |
|---|---|---|
| FAN | Text input | Fayda Alias Number, optional |

**Edit mode pre-population:**
- Calls `getMemberById(memberId)` after the first frame
- Populates all form fields including formatted date strings in the date picker controllers
- Phone number strips the `+251` prefix for display

**National ID upload** (`_buildNationalIdUpload`):
- Defined in the code but not currently rendered in the form (declared but not called)
- Supports gallery pick and camera capture via `image_picker`
- Shows a preview thumbnail when a file is selected
- Change / remove options available after selection

**Submit:**
- Validates the form before calling `createMember()` or `updateMember(memberId)`
- Shows loading state on the button
- Navigates back and refreshes the list on success

---

### Member Details Page — `MemberDetailsPage`

Read-only detail view. Loaded by calling `getMemberById(memberId)` on init.

**Loading state:** `DetailsShimmer` with 4 sections, 3 rows each.

**Profile header card:**
- Initials avatar (primary color background)
- Full name
- Status badge (colored pill: green for Active, red for Inactive)

**Information sections:**

| Section | Fields shown |
|---|---|
| Personal Information | Full name, gender, date of birth, calculated age, marital status |
| Contact Information | Phone number (with call icon), FAN |
| Group & Organization | SHG name, date joined SHG, status, lock notice (if locked) |
| Documents | National ID "View Document" button (if URL exists) |

**Actions sheet** (three-dot menu in app bar):
- Shows member name + SHG as a mini header
- If not locked: Edit (yellow) and Delete (red) action tiles
- If locked: a lock icon with "Member is locked" message — no edit/delete options

**Delete confirmation:** a bottom sheet with a red delete icon, confirmation text, Cancel and Delete buttons. On confirm: calls `deleteMember(id)` and pops back to the list.

---

## Member Card — `MemberCard`

Expandable card widget used in the members list.

**Collapsed state:**
- Initials avatar
- Full name
- Status badge (Active / Inactive)
- Lock badge (if `isLocked == true`) — indigo color
- Contact phone (if available)
- Animated chevron (rotates 180° when expanded)

**Expanded state** (animated `SizeTransition`):
- Detail grid: Gender, Age, Marital Status, SHG name, FAN
- Action buttons:
  - View (primary color) — navigates to `MemberDetailsPage`
  - Edit (yellow) — navigates to `CreateMemberPage` — hidden if member is locked

---

## Filter Bottom Sheet — `MemberFilterBottomSheet`

A scrollable bottom sheet (max 75% screen height) with sticky Apply / Cancel buttons at the bottom.

**Filter fields:**

| Filter | Options |
|---|---|
| Status | All / Active / Inactive |
| Approval Status | All / Pending / Approved / Rejected |
| Self-Help Group | Dropdown from loaded SHGs (disabled in preset mode) |
| Gender | All / Male / Female |
| Marital Status | All / Single / Married / Divorced / Widowed |
| Age Range | Min age / Max age (numeric text fields) |
| Date of Birth Range | From date / To date (date pickers with clear buttons) |

**Behavior:**
- Local state is maintained while the sheet is open; changes are only applied when "Apply" is tapped
- "Clear All" resets all local state (preserves preset SHG if in preset mode)
- On apply: writes all values to the controller's observables and calls `loadMembers(refresh: true)`

---

## Controller — `MemberController`

| Observable | Type | Description |
|---|---|---|
| `members` | `RxList<Member>` | Paginated member list |
| `selectedMember` | `Rx<Member?>` | Currently viewed member |
| `selfHelpGroups` | `RxList<SelfHelpGroupSimple>` | SHG options for the form dropdown |
| `isLoading` | `RxBool` | List / detail fetch in progress |
| `isCreating` | `RxBool` | Create request in progress |
| `isUpdating` | `RxBool` | Update request in progress |
| `isDeleting` | `RxBool` | Delete request in progress |
| `isLoadingSelfHelpGroups` | `RxBool` | SHG dropdown loading |
| `searchQuery` | `RxString` | Current search text |
| `selectedStatus` | `RxString` | Status chip filter (ALL / ACTIVE / INACTIVE) |
| `selectedApprovalStatus` | `RxString` | Approval status filter |
| `selectedSelfHelpGroupIdFilter` | `RxString` | SHG filter |
| `selectedGenderFilter` | `RxString` | Gender filter |
| `selectedMaritalStatusFilter` | `RxString` | Marital status filter |
| `filterMinDateOfBirth` | `Rx<DateTime?>` | DOB range start |
| `filterMaxDateOfBirth` | `Rx<DateTime?>` | DOB range end |
| `filterMinAge` / `filterMaxAge` | `RxInt` | Age range |
| `currentPage` | `RxInt` | Current pagination page |
| `hasMoreData` | `RxBool` | Whether more pages exist |

**Form observables** (bound directly to form widgets):
`firstNameController`, `lastNameController`, `contactPhoneController`, `fanController`, `selectedGender`, `selectedDateOfBirth`, `selectedMaritalStatus`, `selectedMemberStatus`, `selectedSelfHelpGroupId`, `selectedNationalId`, `selectedDateJoinedShg`

**Key methods:**

| Method | Description |
|---|---|
| `loadMembers({refresh})` | Paginated fetch with all active filters; falls back to cache offline |
| `getMemberById(id)` | Fetches single member; falls back to cache offline |
| `createMember()` | Validates form, submits; queues offline if no connection |
| `updateMember(id)` | Validates form, patches; queues offline if no connection |
| `deleteMember(id)` | Deletes; queues offline if no connection |
| `searchMembers(query)` | Debounced (1 s) search triggering a refresh |
| `filterByStatus(status)` | Updates status filter and refreshes |
| `hasAppliedFilters()` | Returns `true` if any filter is non-default |
| `activeFiltersCount()` | Returns the count of active filters for the badge |
| `clearFilters()` | Resets all filters and refreshes |
| `loadSelfHelpGroups()` | Fetches SHG list for the form dropdown |
| `pickNationalIdImage()` | Opens gallery picker (80% quality) |
| `takeNationalIdPhoto()` | Opens camera (80% quality) |
| `loadDropdownOptions()` | Calls `loadSelfHelpGroups()` — called before opening the form |
| `clearForm()` | Resets all form fields to defaults |

**Sync integration:** `ever(SyncService.syncRefreshTrigger, (_) => loadMembers(refresh: true))` — auto-refreshes after a background sync completes.

---

## Domain Layer

### `Member` entity

```dart
class Member {
  final String id;
  final String firstName;
  final String lastName;
  final String? contactPhone;
  final String gender;           // MALE | FEMALE
  final DateTime? dateOfBirth;
  final String? maritalStatus;   // SINGLE | MARRIED | DIVORCED | WIDOWED
  final String? nationalIdUrl;
  final String status;           // ACTIVE | INACTIVE
  final String selfHelpGroupId;
  final String? selfHelpGroupName;
  final String? fan;             // Fayda Alias Number
  final bool isLocked;
  final DateTime? dateJoinedShg;

  String get fullName => '$firstName $lastName';
}
```

### `CreateMemberRequest` / `UpdateMemberRequest`

Carry the same fields as the entity. `CreateMemberRequest` additionally holds a `File? nationalId` for multipart upload.

### `SelfHelpGroupSimple`

Lightweight SHG reference used in the member form dropdown: `id`, `name`, `status`.

### `MemberRepository` (abstract)

```
getMembers(page, size, search, selfHelpGroupId, status, approvalStatus,
           gender, maritalStatus, minDateOfBirth, maxDateOfBirth, minAge, maxAge)
getMemberById(id)
createMember(request)
updateMember(id, request)
deleteMember(id)
uploadNationalId(memberId, filePath)
getReligions()
getSelfHelpGroups()
```

---

## Data Layer

### `MemberRemoteDataSource`

| Method | HTTP | Endpoint | Notes |
|---|---|---|---|
| `getMembers(...)` | GET | `/member` | Query params: `page`, `page-size`, `search-query`, `shg-id`, `status`, `approval-status`, `gender`, `marital-status`, `date-of-birth-from/to`, `age-from/to` |
| `getMemberById(id)` | GET | `/member/{id}` | |
| `createMember(request)` | POST | `/member` | `multipart/form-data` — includes optional `nationalId` file |
| `updateMember(id, request)` | PATCH | `/member/{id}` | JSON body |
| `deleteMember(id)` | DELETE | `/member/{id}` | |
| `uploadNationalId(memberId, filePath)` | POST | `/member/{id}/national-id` | `multipart/form-data` |
| `getReligions()` | GET | `/religion` | |
| `getSelfHelpGroups()` | GET | `/self-help-group` | Fetches up to 200 records for the dropdown |

### `MemberLocalDataSource`

Hive-backed cache via `CacheManager`. Cache keys: `cache_members`, `cache_religions`, `cache_shgs_simple`.

| Method | Description |
|---|---|
| `cacheMembers(list)` | Replaces the full member cache |
| `getCachedMembers()` | Returns all cached members |
| `insertMember(model)` | Prepends a new member to the cache (used for offline creates) |
| `updateMember(model)` | Replaces a member in the cache by id |
| `removeMember(id)` | Removes a member from the cache |
| `cacheReligions(list)` / `getCachedReligions()` | Religion list cache |
| `cacheShgsSimple(list)` / `getCachedShgsSimple()` | SHG dropdown cache |

### `MemberRepositoryImpl`

Implements the offline-first strategy for every operation:

| Operation | Online | Offline |
|---|---|---|
| `getMembers` | Fetches from API; caches page 1 (unfiltered) | Returns filtered cache |
| `getMemberById` | Fetches from API | Looks up in cache |
| `createMember` | POST to API | Inserts optimistic record in cache + queues `POST /member` |
| `updateMember` | PATCH to API | Merges changes into cache + queues `PATCH /member/{id}` |
| `deleteMember` | DELETE to API | Removes from cache + queues `DELETE /member/{id}` |
| `uploadNationalId` | POST to API | Blocked — shows warning toast |
| `getReligions` | Fetches + caches | Returns cache |
| `getSelfHelpGroups` | Fetches + caches | Returns cache |

Offline creates use a temporary id prefixed `offline_member_<timestamp>` until the sync resolves.

### `MemberModel`

Extends `Member`. Adds `fromJson()`, `toJson()`, and `toEntity()`.

JSON field mapping:
- `locked` → `isLocked`
- `dateOfBirth` / `dateJoinedShg` → parsed with `DateTime.tryParse()`
- Dates serialized as `yyyy-MM-dd` (ISO 8601 date only)

---

## Dependency Injection — `MemberBinding`

Registered for `/members`, `/members/create`, and `/members/edit` routes.

```
ApiClient
NetworkInfo
  └─ MemberRemoteDataSourceImpl
  └─ MemberLocalDataSource
       └─ MemberRepositoryImpl
            └─ MemberController
```

---

## Navigation Flow

```
/members (MembersPage)
  ├─ Tap card "View"     ──► MemberDetailsPage
  │                              ├─ Three-dot menu ──► Edit ──► CreateMemberPage(memberId)
  │                              └─ Three-dot menu ──► Delete confirmation ──► back
  ├─ Tap card "Edit"     ──► CreateMemberPage(memberId)
  ├─ FAB / app bar "+"   ──► CreateMemberPage()
  └─ Filter icon         ──► MemberFilterBottomSheet (modal)
```
