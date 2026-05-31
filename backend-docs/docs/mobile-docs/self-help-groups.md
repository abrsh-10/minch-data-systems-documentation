---
id: self-help-groups
title: Self-Help Groups
sidebar_label: Self-Help Groups
sidebar_position: 4
---

# Self-Help Groups Module

Manages the full lifecycle of self-help groups (SHGs) — listing, creating, editing, viewing details, and deleting — with GPS coordinate capture, administrative location hierarchy (Woreda → Kebele), and full offline support.

---

## Screens & Pages

### SHGs Page — `ShgsPage` (`/self-help-groups`)

The main list view for all self-help groups.

**App bar:**
- Title: "Self Help Groups"
- Sync status icon

**Search & filter bar:**
- `SearchFilterBar` with debounced search (1-second delay) calling `ShgController.searchShgs()`
- Filter icon button with active-filter count badge — opens `ShgFilterBottomSheet`
- Horizontal scrollable status chips: All / Active / Inactive — calls `filterByStatus()`

**List behavior:**
- Infinite scroll: triggers `loadShgs()` when within 200 px of the bottom
- Pull-to-refresh: clears search text and calls `ShgController.refresh()`
- Loading state: `ShgListShimmer` (skeleton cards) while the first page loads
- Empty state (no filters): icon + "No groups found" + "Add Group" action button
- Empty state (with filters): "No results found" + "Clear Filters" action button
- Each item renders a `ShgCard` with expand/collapse, View and Edit actions
- A `ShgCardShimmer` is appended at the bottom while the next page loads

**Delete flow:**
- Triggered from the card's context menu
- Shows an `AlertDialog` with Cancel / Delete buttons
- Calls `ShgController.deleteShg(id)` on confirm

**FAB:** "Add Group" — navigates to `CreateShgPage`.

---

### Create / Edit SHG Page — `CreateShgPage` (`/self-help-groups/create`, `/self-help-groups/edit`)

Dual-purpose form page. `isEditing` is `true` when `shgId` is provided.

**Sections:**

#### Group Information
| Field | Type | Notes |
|---|---|---|
| Group Name | Text input | Required |
| Description | Multiline text input | Optional, 2–3 lines |
| Location | Text input | Optional free-text location name |
| Status | Dropdown | ACTIVE / INACTIVE, required |
| Established By | Dropdown | FACILITATOR / CLUSTER_ADMIN, required |
| Date Established | Date picker | Required, max date = today |

#### Coordinates
GPS coordinates are **auto-filled from the device** on page load. The fields are read-only (locked) — users cannot type into them directly.

**Location status indicator** (shown above the coordinate fields):

| State | Appearance |
|---|---|
| Fetching | Blue spinner + "Getting location..." |
| Error | Red error message + Retry button |
| Success | Green checkmark + "Location fetched" + Refresh button |
| Idle (editing with existing coords) | Grey info + Refresh button |

**GPS flow (`_useCurrentLocation`):**
1. Checks if location services are enabled
2. Checks / requests location permission
3. If permanently denied: shows error, stops
4. Fetches position with `LocationAccuracy.high` via `geolocator`
5. Writes latitude and longitude (6 decimal places) to the locked controller fields

In edit mode: GPS is only auto-triggered if the existing SHG has no coordinates. A Refresh button is always available.

Coordinate validation:
- Latitude: required, must be a valid number in range −90 to 90
- Longitude: required, must be a valid number in range −180 to 180

#### Administrative Location
Cascading Woreda → Kebele dropdowns.

- Woreda dropdown: loaded from API via `loadWoredas()`; selecting a woreda clears the kebele selection and loads that woreda's kebeles via `loadFormKebeles(woredaId)`
- Kebele dropdown: disabled with "Select Woreda first" placeholder until a woreda is chosen
- Both dropdowns include an empty "None" option at the top
- At least one of Woreda or Kebele must be selected (validated in `ShgController._validateForm()`)

**Edit mode pre-population:**
- Calls `getShgById(shgId)` then `loadFormOptions()` after the first frame
- Woreda is set first; kebeles are loaded asynchronously, then the kebele is set

**Submit:**
- Validates the form before calling `createShg()` or `updateShg(shgId)`
- Shows loading state on the button
- Navigates back and refreshes the list on success

---

### SHG Details Page — `ShgDetailsPage`

Read-only detail view. Loaded by calling `getShgById(shgId)` on init.

**Loading state:** `DetailsShimmer` with 3 sections, 3 rows each.

**Profile header card:**
- Initials avatar (primary color background)
- Group name
- Status badge (green for Active, red for Inactive)
- Member count with people icon

**Information sections:**

| Section | Fields shown |
|---|---|
| Group Information | Name, description, status, established by, date established, lock notice (if locked), member count |
| Location | Location text, Woreda, Kebele, GPS coordinates (if available) |
| Assignment | Cluster name, Facilitator name |

**"View Members" button:** navigates to `MembersPage(presetShgId: shg.id)` with `MemberBinding` — opens the members list pre-filtered to this SHG.

**Actions sheet** (three-dot menu in app bar):
- Mini header with SHG initials avatar and name
- View Members (primary color)
- If not locked: Edit (yellow) and Delete (red) action tiles
- If locked: lock icon with "Group is locked" message — no edit/delete options

**Delete confirmation:** a bottom sheet with a red delete icon, confirmation text, Cancel and Delete buttons. On confirm: calls `deleteShg(id)` and pops back to the list.

---

## SHG Card — `ShgCard`

Expandable card widget used in the SHGs list.

**Collapsed state:**
- Initials avatar
- Group name
- Status badge (Active / Inactive)
- Lock badge (if `isLocked == true`) — indigo color
- Member count
- Animated chevron (rotates 180° when expanded)

**Expanded state** (animated `SizeTransition`):
- Detail grid: Location, Cluster, Woreda, Kebele, Facilitator (if assigned)
- Action buttons:
  - View (primary color) — navigates to `ShgDetailsPage`
  - Edit (yellow) — navigates to `CreateShgPage` — hidden if SHG is locked

---

## Filter Bottom Sheet — `ShgFilterBottomSheet`

A scrollable bottom sheet (max 85% screen height) with sticky Apply / Cancel buttons.

**Filter fields:**

| Filter | Type | Options / Notes |
|---|---|---|
| Status | Dropdown | All / Active / Inactive |
| Approval Status | Dropdown | All / Pending / Approved / Rejected |
| Woreda | Dropdown | Loaded from API; selecting clears and reloads Kebele |
| Kebele | Dropdown | Loaded based on selected Woreda |
| Members | Dropdown | All / Has Members / No Members |
| Without Cluster | Toggle switch | Filters SHGs not assigned to any cluster |
| Geographic Search | Lat / Lng / Radius fields | Decimal number inputs; filters by proximity |

**Behavior:**
- Local state maintained while the sheet is open; applied only on "Apply"
- "Clear All" resets all local state and clears the kebele list
- On apply: writes all values to controller observables and calls `loadShgs(refresh: true)`
- Woreda and Kebele lists are loaded from the controller's shared lists (`woredas`, `kebeles`)

---

## Controller — `ShgController`

| Observable | Type | Description |
|---|---|---|
| `shgs` | `RxList<SelfHelpGroup>` | Paginated SHG list |
| `selectedShg` | `Rx<SelfHelpGroup?>` | Currently viewed SHG |
| `woredas` | `RxList<Woreda>` | Woreda options for filter and form |
| `kebeles` | `RxList<Kebele>` | Kebele options for filter sheet |
| `formKebeles` | `RxList<Kebele>` | Kebele options for the create/edit form |
| `isLoading` | `RxBool` | List / detail fetch in progress |
| `isCreating` | `RxBool` | Create request in progress |
| `isUpdating` | `RxBool` | Update request in progress |
| `isDeleting` | `RxBool` | Delete request in progress |
| `isLoadingWoredas` | `RxBool` | Woreda dropdown loading |
| `isLoadingKebeles` | `RxBool` | Kebele dropdown loading (filter sheet) |
| `isLoadingFormKebeles` | `RxBool` | Kebele dropdown loading (form) |
| `searchQuery` | `RxString` | Current search text |
| `selectedStatus` | `RxString` | Status chip filter |
| `selectedApprovalStatus` | `RxString` | Approval status filter |
| `selectedWoredaIdFilter` | `RxString` | Woreda filter |
| `selectedKebeleIdFilter` | `RxString` | Kebele filter |
| `selectedClusterIdFilter` | `RxString` | Cluster filter |
| `filterHasMembersObs` | `RxnBool` | Has-members filter (nullable) |
| `filterUnAssignedFacilitator` | `RxnBool` | Unassigned facilitator filter |
| `filterUnAssignedCluster` | `RxnBool` | Unassigned cluster filter |
| `filterLatitude` / `filterLongitude` / `filterRadiusKm` | `Rx<double?>` | Geographic proximity filter |
| `currentPage` | `RxInt` | Current pagination page |
| `hasMoreData` | `RxBool` | Whether more pages exist |

**Form observables** (bound directly to form widgets):
`nameController`, `descriptionController`, `locationController`, `latitudeController`, `longitudeController`, `selectedShgStatus`, `selectedEstablishedByType`, `selectedDateEstablished`, `formSelectedWoredaId`, `formSelectedKebeleId`

**Key methods:**

| Method | Description |
|---|---|
| `loadShgs({refresh})` | Paginated fetch with all active filters; falls back to cache offline |
| `getShgById(id)` | Fetches single SHG; falls back to cache offline |
| `createShg()` | Validates form, submits; queues offline if no connection |
| `updateShg(id)` | Validates form, patches; queues offline if no connection |
| `deleteShg(id)` | Deletes; queues offline if no connection |
| `searchShgs(query)` | Debounced (1 s) search triggering a refresh |
| `filterByStatus(status)` | Updates status filter and refreshes |
| `hasAppliedFilters()` | Returns `true` if any filter is non-default |
| `activeFiltersCount()` | Returns the count of active filters for the badge |
| `clearFilters()` | Resets all filters and refreshes |
| `loadWoredas()` | Fetches Woreda list; caches result |
| `loadKebeles({woredaId})` | Fetches Kebele list for filter sheet |
| `loadFormKebeles({woredaId})` | Fetches Kebele list for the create/edit form |
| `loadFormOptions()` | Calls `loadWoredas()` and `loadFormKebeles()` if a woreda is selected |
| `loadFilterOptions()` | Calls `loadWoredas()` for the filter sheet |
| `clearForm()` | Resets all form fields to defaults |

**Form validation (`_validateForm`):**
- Name is required
- At least one of Woreda or Kebele must be selected
- Date Established is required and must not be in the future

**Sync integration:** `ever(SyncService.syncRefreshTrigger, (_) => loadShgs(refresh: true))` — auto-refreshes after a background sync completes.

---

## Domain Layer

### `SelfHelpGroup` entity

```dart
class SelfHelpGroup {
  final String id;
  final String name;
  final String? description;
  final String? location;          // Free-text location name
  final double? latitude;
  final double? longitude;
  final String status;             // ACTIVE | INACTIVE
  final String? woredaId;
  final String? woredaName;
  final String? kebeleId;
  final String? kebeleName;
  final String? clusterId;
  final String? clusterName;
  final String? facilitatorId;
  final String? facilitatorName;
  final String? establishedByType; // FACILITATOR | CLUSTER_ADMIN | CLA
  final DateTime? dateEstablished;
  final int memberCount;
  final bool isLocked;
}
```

### `Woreda` / `Kebele` entities

Administrative location hierarchy:
- `Woreda`: `id`, `name`, `description`, `zoneId`, `zoneName`
- `Kebele`: `id`, `name`, `description`, `woredaId`, `woredaName`

### `CreateShgRequest` / `UpdateShgRequest`

Carry the same fields as the entity. `UpdateShgRequest` makes all fields nullable (partial update).

### `ShgRepository` (abstract)

```
getSelfHelpGroups(page, size, search, status, approvalStatus, facilitatorId,
                  woredaId, kebeleId, clusterId, location, hasMembers,
                  unAssignedFacilitator, unAssignedCluster,
                  latitude, longitude, radiusKm)
getSelfHelpGroupById(id)
createSelfHelpGroup(request)
updateSelfHelpGroup(id, request)
deleteSelfHelpGroup(id)
getWoredas({searchQuery})
getKebeles({searchQuery, woredaId})
```

---

## Data Layer

### `ShgRemoteDataSource`

| Method | HTTP | Endpoint | Notes |
|---|---|---|---|
| `getSelfHelpGroups(...)` | GET | `/self-help-group` | Query params: `page`, `page-size`, `search-query`, `status`, `approval-status`, `facilitator-id`, `woreda-id`, `kebele-id`, `cluster-id`, `location`, `has-members`, `unassigned-facilitator`, `unassigned-cluster`, `latitude`, `longitude`, `radius-km` |
| `getSelfHelpGroupById(id)` | GET | `/self-help-group/{id}` | |
| `createSelfHelpGroup(request)` | POST | `/self-help-group` | JSON body |
| `updateSelfHelpGroup(id, request)` | PATCH | `/self-help-group/{id}` | JSON body |
| `deleteSelfHelpGroup(id)` | DELETE | `/self-help-group/{id}` | |
| `getWoredas()` | GET | `/woreda` | Fetches up to 200 records |
| `getKebeles({woredaId})` | GET | `/kebele` | Fetches up to 200 records; filtered by `woreda-id` |

### `ShgLocalDataSource`

Hive-backed cache via `CacheManager`. Cache keys: `cache_shgs`, `cache_woredas`, `cache_kebeles`.

| Method | Description |
|---|---|
| `cacheShgs(list)` | Replaces the full SHG cache |
| `getCachedShgs()` | Returns all cached SHGs |
| `insertShg(model)` | Prepends a new SHG to the cache (offline creates) |
| `updateShg(model)` | Replaces an SHG in the cache by id |
| `removeShg(id)` | Removes an SHG from the cache |
| `cacheWoredas(list)` / `getCachedWoredas()` | Woreda list cache |
| `cacheKebeles(list)` / `getCachedKebeles({woredaId})` | Kebele list cache; optionally filtered by woreda |

### `ShgRepositoryImpl`

Implements the offline-first strategy for every operation:

| Operation | Online | Offline |
|---|---|---|
| `getSelfHelpGroups` | Fetches from API; caches page 1 (unfiltered) | Returns filtered cache (status, woreda, kebele) |
| `getSelfHelpGroupById` | Fetches from API | Looks up in cache |
| `createSelfHelpGroup` | POST to API | Inserts optimistic record in cache + queues `POST /self-help-group` |
| `updateSelfHelpGroup` | PATCH to API | Merges changes into cache + queues `PATCH /self-help-group/{id}` |
| `deleteSelfHelpGroup` | DELETE to API | Removes from cache + queues `DELETE /self-help-group/{id}` |
| `getWoredas` | Fetches + caches | Returns cache |
| `getKebeles` | Fetches + caches | Returns cache filtered by woredaId |

Offline creates use a temporary id prefixed `offline_shg_<timestamp>` until the sync resolves.

### `ShgModel`

Extends `SelfHelpGroup`. Adds `fromJson()`, `toJson()`, and `toEntity()`.

JSON field mapping:
- `locked` → `isLocked`
- `latitude` / `longitude` cast from `num` to `double`
- `dateEstablished` parsed with `DateTime.tryParse()`

---

## Dependency Injection — `ShgBinding`

Registered for `/self-help-groups`, `/self-help-groups/create`, and `/self-help-groups/edit` routes.

```
ApiClient
NetworkInfo
  └─ ShgRemoteDataSourceImpl
  └─ ShgLocalDataSource
       └─ ShgRepositoryImpl
            └─ ShgController
```

---

## Navigation Flow

```
/self-help-groups (ShgsPage)
  ├─ Tap card "View"     ──► ShgDetailsPage
  │                              ├─ "View Members" button ──► MembersPage(presetShgId)
  │                              ├─ Three-dot menu ──► Edit ──► CreateShgPage(shgId)
  │                              └─ Three-dot menu ──► Delete confirmation ──► back
  ├─ Tap card "Edit"     ──► CreateShgPage(shgId)
  ├─ FAB / app bar "+"   ──► CreateShgPage()
  └─ Filter icon         ──► ShgFilterBottomSheet (modal)
```
