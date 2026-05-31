---
id: surveys
title: Surveys
sidebar_label: Surveys
sidebar_position: 6
---

# Surveys Module

The most complex module in the app. Handles survey assignment, multi-type target resolution, submission lifecycle (start → answer → save → submit), conditional question logic, analytics, and full offline support.

---

## Survey Types

The entire module branches on `targetType`, which determines how targets and submissions are resolved:

| Target Type | Assigned to | Submission target | Target picker needed |
|---|---|---|---|
| `CLUSTER` | Cluster | The cluster itself | No — direct |
| `SELF_HELP_GROUP` | Cluster | An SHG within the cluster | No — direct |
| `MEMBER` | SHG or Cluster | Individual members | Yes — pending-targets sub-picker |

`SurveyController.isDirectTargetSurvey` returns `true` for CLUSTER and SELF_HELP_GROUP surveys.

---

## Screens & Pages

### Surveys Page — `SurveysPage`

Full-screen list of all assigned surveys, accessible via the "See All" link on the home dashboard.

- Custom back button (no app bar)
- Sync status icon
- Pull-to-refresh via `RefresherWidget`
- Loading state: `SurveyListShimmer`
- Empty state: icon + "No surveys assigned"
- List of `SurveyCard` widgets; tapping navigates to `SurveyDetailPage(surveyId)`

---

### Survey Detail Page — `SurveyDetailPage`

Three-tab page loaded by calling `SurveyController.loadSurveyDetail(surveyId)` on init.

**Loading state:** `SurveyDetailShimmer` covers the full screen while the detail loads.

**Tab bar:** custom animated pill-style tab bar with three tabs:

#### Tab 1 — Preview

Displays the survey structure in read-only mode.

**Survey info header card** (dark secondary background):
- Title and description
- Info pills: section count, question count, status badge, target type badge (color-coded: green for CLUSTER, indigo for SHG, blue for MEMBER)

**Collapsible sections** (`_CollapsibleSection`):
- Section header: order number badge, title, description, question count, expand/collapse chevron
- Expanded: list of `_QuestionPreviewWidget` items showing question text, type badge, required indicator, and answer options (for choice questions)

#### Tab 2 — Submissions

Shows existing submissions and analytics.

**MEMBER surveys** — shows a target chip selector (`_TargetSelector`) at the top. The user must select an assigned SHG/cluster target before submissions load. Auto-selects if only one target exists.

**CLUSTER / SHG surveys** — no chip selector; submissions load directly for the survey.

**Submissions body** (`_SubmissionsBody`):
- If target is locked: shows a `_LockedBanner`
- Analytics card (`_AnalyticsCard`): total targets, submitted count, in-progress count, not started count, completion rate, response rate
- List of `_SubmissionCard` widgets

**Submission card** (`_SubmissionCard`):
- Target name
- Lock badge (if submission is locked)
- Status badge: Submitted (green), In Progress (yellow)
- Linear progress bar: answered / total questions
- View button (blue) — opens submission in view-only mode
- Resume button (primary) — opens submission for editing; hidden if submitted, locked, or target is locked

Both View and Resume call `SurveyController.openSubmission(submission, viewOnly)` then navigate to `SurveyAnswerPage` via `AppRoutes.surveyAnswer`. After returning, submissions and analytics are refreshed.

#### Tab 3 — New Submission

**CLUSTER / SHG surveys** — shows a "Start" button for the direct target. If the target is locked, the button is disabled.

**MEMBER surveys** — shows the target chip selector first, then a pending-targets list (`_PendingTargetsList`). Each pending target has a "Start" button that calls `SurveyController.selectPendingTarget(target)` then `startSubmissionForPendingTarget()`, then navigates to `SurveyAnswerPage`.

---

### Survey Answer Page — `SurveyAnswerPage` (`/survey/answer`)

The full-screen question answering interface. Works in both edit mode and view-only mode.

**App bar:**
- Back button — in view mode: clears active submission and pops. In edit mode: shows back confirmation sheet.
- Title: target name (subtitle: "Viewing answers" in view mode, survey title in edit mode)
- Progress badge: `answered/total` questions (green in view mode, primary in edit mode)

**Progress bar:** thin linear indicator at the top, color-coded by mode.

**Question rendering:**

Questions are rendered as a flat list. Sections whose `skipConditions` are all satisfied are excluded. Within each section, only enabled questions are shown.

Follow-up questions are indented with a vertical connector line and a "Follow-up" badge. They are inserted inline after their parent question in the list.

Question visibility is reactive — the list rebuilds whenever `answerDraft` changes, and question display numbers stay contiguous (hidden questions are skipped in numbering).

**Question tile** (`_QuestionAnswerTile`):
- Question number, text, required asterisk
- Follow-up badge and indentation for nested questions
- Input widget based on `questionType` (see below)
- In view mode: all inputs are replaced with `_ViewAnswer` (read-only text)

**Input types:**

| Question Type | Widget |
|---|---|
| `SHORT_TEXT` | Single-line text field |
| `LONG_TEXT` | Multi-line text field (4 lines) |
| `NUMBER` | Numeric text field; validates min/max from `NumberConfig` |
| `DATE` | Date picker button |
| `BOOLEAN` | Yes / No toggle buttons |
| `SINGLE_CHOICE` | Radio-style option list |
| `MULTIPLE_CHOICE` | Checkbox-style option list |
| `JSON` + `RepeatableTableConfig` | `_RepeatableTableField` — dynamic row table with add/remove rows |
| `JSON` + `GridConfig` | `_GridField` — row × column grid with per-cell inputs |

**Bottom action bar** (edit mode only):
- Save Progress button — calls `SurveyController.saveProgress()`; shows loading spinner
- Submit button — disabled until `allRequiredAnswered()` returns `true`; calls `saveProgress()` then `submitSurvey()`; navigates back on success

**Back confirmation sheet** (`_BackConfirmationSheet`):
Shown when the user tries to navigate back in edit mode. Three options:
- Save & Exit — calls `saveProgress()`, clears active submission, pops
- Discard & Exit — clears active submission, pops without saving
- Keep Editing — dismisses the sheet

---

## Survey Card — `SurveyCard`

Used on the home dashboard and the surveys list page.

- Assignment icon (primary tinted background)
- Title (2-line max)
- Description (2-line max, optional)
- Info chips: section count, question count
- Target type badge (color-coded pill: green CLUSTER, indigo SHG, blue MEMBER)
- Chevron

---

## Controller — `SurveyController`

The most complex controller in the app. Manages the full survey flow from list to submission.

### State observables

| Observable | Type | Description |
|---|---|---|
| `surveys` | `RxList<Survey>` | Paginated survey list |
| `isLoading` | `RxBool` | Survey list loading |
| `selectedSurvey` | `Rxn<SurveyDetail>` | Currently open survey detail |
| `isLoadingDetail` | `RxBool` | Survey detail loading |
| `assignedTargets` | `RxList<SurveyTarget>` | Targets assigned to the current survey (MEMBER surveys) |
| `selectedTarget` | `Rxn<SurveyTarget>` | Currently selected target chip |
| `isLoadingTargets` | `RxBool` | Targets loading |
| `submissions` | `RxList<SurveySubmission>` | Submissions for the selected target |
| `isLoadingSubmissions` | `RxBool` | Submissions loading |
| `analytics` | `Rxn<SurveyAnalytics>` | Analytics for the selected target |
| `isLoadingAnalytics` | `RxBool` | Analytics loading |
| `pendingTargets` | `RxList<PendingTarget>` | Targets not yet started |
| `isLoadingPendingTargets` | `RxBool` | Pending targets loading |
| `selectedPendingTarget` | `Rxn<PendingTarget>` | Selected pending target for new submission |
| `activeSubmission` | `Rxn<SurveySubmission>` | Submission currently being answered |
| `isStartingSubmission` | `RxBool` | Start submission request in progress |
| `isSavingProgress` | `RxBool` | Save progress request in progress |
| `isSubmitting` | `RxBool` | Submit request in progress |
| `isViewMode` | `RxBool` | Whether the answer page is in read-only mode |
| `answerDraft` | `RxMap<String, dynamic>` | In-memory answer draft keyed by questionId |

### Key methods

| Method | Description |
|---|---|
| `loadSurveys({refresh})` | Paginated fetch; caches page 1 |
| `loadSurveyDetail(id)` | Loads full survey; then loads targets or direct submissions based on type |
| `loadAssignedTargets(surveyId)` | Loads SHG/cluster targets for MEMBER surveys; auto-selects if only one |
| `selectTarget(target)` | Sets selected target; loads submissions, analytics, and pending targets |
| `loadDirectSurveySubmissionsAndAnalytics(surveyId)` | For CLUSTER/SHG surveys — loads all submissions and analytics |
| `loadDirectPendingTargets(surveyId)` | For CLUSTER/SHG surveys — loads pending targets |
| `loadSubmissionsAndAnalytics(surveyId, assigneeId)` | For MEMBER surveys — loads by assignee |
| `loadPendingTargets(surveyId, assigneeId)` | Loads pending targets for a specific assignee |
| `openSubmission(submission, viewOnly)` | Fetches fresh submission, populates draft, restores offline draft |
| `selectPendingTarget(target)` | Sets the pending target for a new submission |
| `startSubmissionForPendingTarget()` | Starts a new submission; enriches model with target info; caches it |
| `setAnswer(questionId, value)` | Updates `answerDraft` for a question |
| `saveProgress()` | Bulk-saves all non-null draft answers; refreshes active submission |
| `submitSurvey()` | Saves then submits; sets view mode on success |
| `allRequiredAnswered()` | Validates all required visible questions have answers |
| `isQuestionVisible(question)` | Evaluates AND/OR conditions against current draft |
| `isSectionSkipped(section)` | Evaluates section skip conditions |
| `clearSelectedTarget()` | Resets target selection and all dependent state |
| `clearActiveSubmission()` | Resets active submission and draft |
| `refreshPage(result)` | Reloads submissions and analytics after save/submit |

### Conditional logic

`isQuestionVisible` and `isSectionSkipped` evaluate `QuestionCondition` objects grouped by `parentQuestionId`. Within each group, AND conditions must all pass and OR conditions need at least one to pass. All groups must pass for the question to be visible.

**Supported operators:**

| Operator | Behavior |
|---|---|
| `EQUALS` | Matches selected option id or text/boolean/number value |
| `NOT_EQUALS` | Inverse of EQUALS |
| `CONTAINS` | String contains check on text/boolean/number as string |
| `GREATER_THAN` | Numeric comparison |
| `LESS_THAN` | Numeric comparison |
| `IS_ANSWERED` | Draft entry exists and is non-empty |
| `IS_NOT_ANSWERED` | Draft entry is absent or empty |

### Required answer validation (`allRequiredAnswered`)

Iterates all non-skipped sections and all visible required questions. Per question type:

| Type | Valid when |
|---|---|
| SINGLE_CHOICE / MULTIPLE_CHOICE | `selectedOptionIds` is non-empty |
| BOOLEAN | `answerBoolean` is non-null |
| NUMBER | `answerNumber` is non-null |
| DATE | `answerDate` is non-null and non-empty |
| JSON (RepeatableTable) | List exists, meets `minRows`, all required columns filled |
| JSON (Grid) | Map exists and is non-empty |
| TEXT (default) | `answerText` is non-null and non-empty |

**Sync integration:** `ever(SyncService.syncRefreshTrigger, (_) => loadSurveys(refresh: true))`.

---

## Domain Layer

### `Survey` entity
```dart
class Survey {
  final String id;
  final String title;
  final String? description;
  final String targetType;   // CLUSTER | SELF_HELP_GROUP | MEMBER
  final String status;       // PUBLISHED | DRAFT
  final double version;
  final bool isActive;
  final int totalSections;
  final int totalQuestions;
}
```

### `SurveyDetail` entity
Extends `Survey` with `List<SurveySection> sections`.

### `SurveySection` entity
`id`, `title`, `description`, `orderNo`, `List<SurveyQuestion> questions`, `List<QuestionCondition> skipConditions`

### `SurveyQuestion` entity
`id`, `questionText`, `questionType`, `orderNo`, `isRequired`, `isEnabled`, `isFollowUp`, `List<QuestionOption> options`, `List<QuestionCondition> conditions`, `QuestionConfig? questionConfig`

### `QuestionConfig` variants
- `NumberConfig` — `min`, `max`, `step`
- `RepeatableTableConfig` — `minRows`, `maxRows`, `List<TableColumn> columns`
- `GridConfig` — `rows`, `columns` definitions

### `SurveyTarget` entity
`id`, `name`, `type`, `isLocked`

### `PendingTarget` entity
`targetId`, `targetName`, `targetType`, `assigneeId`, `assigneeName`, `location`, `contactInfo`, `status`
- `isMember` → `targetType == 'MEMBER'`
- `isShg` → `targetType == 'SELF_HELP_GROUP'`

### `SurveySubmission` entity
```dart
class SurveySubmission {
  final String id;
  final String surveyId;
  final String surveyTitle;
  final String? memberId;
  final String? memberName;
  final String? selfHelpGroupId;
  final String? selfHelpGroupName;
  final String submissionStatus;   // IN_PROGRESS | SUBMITTED
  final int totalQuestions;
  final int answeredQuestions;
  final List<SurveyAnswer> answers;
  final bool isLocked;

  String get targetName => memberName ?? selfHelpGroupName ?? '';
}
```

### `SurveyAnalytics` entity
`surveyId`, `surveyTitle`, `assigneeId`, `assigneeName`, `assigneeType`, `totalTargets`, `submittedCount`, `inProgressCount`, `notStartedCount`, `completionRate`, `responseRate`

---

## Data Layer

### `SurveyRemoteDataSource`

| Method | HTTP | Endpoint |
|---|---|---|
| `getSurveys(page, pageSize)` | GET | `/survey` |
| `getSurveyById(id)` | GET | `/survey/{id}` |
| `getAssignedTargets(surveyId)` | GET | `/survey/{id}/assignment-targets` |
| `getSubmissionsBySurveyId(surveyId)` | GET | `/survey-submissions/survey/{id}` |
| `getSubmissionsByAssignee(surveyId, assigneeId)` | GET | `/survey-submissions/survey/{id}/assignee/{assigneeId}` |
| `getSurveyAnalytics(surveyId, assigneeId?)` | GET | `/survey-submissions/survey/{id}/analytics` |
| `getPendingTargets(surveyId, assigneeId?)` | GET | `/survey-submissions/survey/{id}/pending-targets` or `.../assignee/{id}/pending-targets` |
| `startSubmission(surveyId, targetId)` | POST | `/survey-submissions/start` |
| `bulkSaveAnswers(submissionId, answers)` | POST | `/survey-submissions/{id}/answers/bulk` |
| `saveAnswer(submissionId, answerData)` | POST | `/survey-submissions/{id}/answers` |
| `updateAnswer(submissionId, answerId, data)` | PUT | `/survey-submissions/{id}/answers/{answerId}` |
| `submitSubmission(submissionId)` | POST | `/survey-submissions/{id}/submit` |
| `getSubmission(submissionId)` | GET | `/survey-submissions/{id}` |

### `SurveyLocalDataSource`

Hive-backed cache via `CacheManager`. Cache key patterns:

| Data | Key pattern |
|---|---|
| Survey list | `cache_surveys` |
| Survey detail | `cache_survey_detail_{id}` |
| Assigned targets | `cache_survey_targets_{surveyId}` |
| Submissions | `cache_survey_submissions_{surveyId}_{assigneeId}` |
| Analytics | `cache_survey_analytics_{surveyId}_{assigneeId}` |
| Pending targets | `cache_pending_targets_{surveyId}_{assigneeId}` |
| Single submission | `cache_submission_{id}` |
| Offline answer draft | `offline_draft_{submissionId}` |

The offline draft persists answer maps across app restarts and is restored in `openSubmission` via `_restoreOfflineDraft`.

### `SurveyRepositoryImpl`

Offline-first strategy for every operation:

| Operation | Online | Offline |
|---|---|---|
| `getSurveys` | Fetches + caches page 1 | Returns cache |
| `getSurveyById` | Fetches + caches | Returns cache |
| `getAssignedTargets` | Fetches + caches | Returns cache |
| `getSubmissionsBySurveyId` | Fetches + caches | Returns cache |
| `getSubmissionsByAssignee` | Fetches + caches | Returns cache |
| `getSurveyAnalytics` | Fetches + caches | Returns cache |
| `getPendingTargets` | Fetches + caches | Returns cache |
| `startSubmission` | POST to API + caches | Creates stub submission + queues POST |
| `bulkSaveAnswers` | POST to API + caches + clears draft | Saves draft locally + queues POST |
| `saveAnswer` | POST to API + caches | Queues POST |
| `updateAnswer` | PUT to API + caches | Queues PUT |
| `submitSubmission` | POST to API + caches + clears draft | Marks cached submission as SUBMITTED + queues POST |
| `getSubmission` | Fetches + caches | Returns cache |

Offline submission stubs use id `offline_{surveyId}_{targetId}_{timestamp}`.

---

## Dependency Injection — `SurveyBinding`

Bootstrapped inside `HomeBinding` (for the home tab) and available as a standalone binding.

```
ApiClient
NetworkInfo
  └─ SurveyRemoteDataSourceImpl
  └─ SurveyLocalDataSource
       └─ SurveyRepositoryImpl
            └─ SurveyController
```

---

## Navigation Flow

```
Home / SurveysPage
  └─ Tap SurveyCard ──► SurveyDetailPage(surveyId)
                              ├─ Tab 1: Preview (read-only structure)
                              ├─ Tab 2: Submissions
                              │    ├─ [MEMBER] Select target chip
                              │    ├─ Analytics card
                              │    ├─ Submission card "View"   ──► SurveyAnswerPage (view mode)
                              │    └─ Submission card "Resume" ──► SurveyAnswerPage (edit mode)
                              └─ Tab 3: New Submission
                                   ├─ [MEMBER] Select target chip → select pending target → Start
                                   └─ [CLUSTER/SHG] Start button
                                        └─ SurveyAnswerPage (edit mode)
                                             ├─ Answer questions (conditional visibility)
                                             ├─ Save Progress
                                             ├─ Submit ──► back to SurveyDetailPage
                                             └─ Back ──► Save & Exit / Discard & Exit / Keep Editing
```
