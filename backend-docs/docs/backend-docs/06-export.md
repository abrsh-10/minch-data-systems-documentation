---
id: 06-export
title: Export
sidebar_label: Export
sidebar_position: 6
---

# Export Module

Provides read-only flat JSON exports of all major entities, designed for easy conversion to Excel or use in reporting tools. All endpoints are `GET` requests, require authentication, and return non-deleted records only.

Base path: `api/export`

---

## Purpose

The export endpoints denormalize relational data into flat structures — parent names are inlined rather than returning nested objects or IDs. This makes the output directly usable in spreadsheets without additional lookups.

---

## Response Shape per Endpoint

### `GET api/export/regions`
Returns all non-deleted regions.

| Field | Type |
|---|---|
| `name` | String |
| `description` | String |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/zones`
Returns all non-deleted zones with parent region details inlined.

| Field | Type |
|---|---|
| `name` | String |
| `description` | String |
| `isSpecialWoreda` | boolean |
| `regionName` | String |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/woredas`
Returns all non-deleted woredas with zone and region details inlined.

| Field | Type |
|---|---|
| `name` | String |
| `description` | String |
| `zoneName` | String |
| `regionName` | String |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/kebeles`
Returns all non-deleted kebeles with woreda, zone, and region details inlined.

| Field | Type |
|---|---|
| `name` | String |
| `description` | String |
| `woredaName` | String |
| `zoneName` | String |
| `regionName` | String |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/federations`
Returns all non-deleted federations with manager details and cluster count.

| Field | Type |
|---|---|
| `name` | String |
| `description` | String |
| `location` | String |
| `status` | FederationStatus |
| `managerName` | String |
| `clusterCount` | int |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/clusters`
Returns all non-deleted clusters with federation, manager, facilitator details, and SHG count.

| Field | Type |
|---|---|
| `name` | String |
| `description` | String |
| `location` | String |
| `status` | ClusterStatus |
| `federationName` | String |
| `managerName` | String |
| `facilitatorName` | String |
| `selfHelpGroupCount` | int |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/self-help-groups`
Returns all non-deleted SHGs with cluster, kebele, woreda, facilitator details, and member count.

| Field | Type |
|---|---|
| `name` | String |
| `description` | String |
| `location` | String |
| `latitude` | Double |
| `longitude` | Double |
| `status` | SelfHelpGroupStatus |
| `isLocked` | boolean |
| `clusterName` | String |
| `kebeleName` | String |
| `woredaName` | String |
| `facilitatorName` | String |
| `memberCount` | int |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/members`
Returns all non-deleted members with SHG, cluster, and religion details inlined.

| Field | Type |
|---|---|
| `firstName` | String |
| `lastName` | String |
| `contactPhone` | String |
| `gender` | Gender |
| `dateOfBirth` | LocalDate |
| `maritalStatus` | MaritalStatus |
| `fan` | String |
| `dateJoinedShg` | LocalDate |
| `status` | MemberStatus |
| `isLocked` | boolean |
| `religionName` | String |
| `selfHelpGroupName` | String |
| `clusterName` | String |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/surveys`
Returns all non-deleted surveys with parent survey title and section/question counts.

| Field | Type |
|---|---|
| `title` | String |
| `description` | String |
| `targetType` | TargetType |
| `status` | SurveyStatus |
| `version` | Double |
| `language` | String |
| `isActive` | Boolean |
| `isDeleted` | Boolean |
| `parentSurveyTitle` | String |
| `totalSections` | int |
| `totalQuestions` | int |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |

---

### `GET api/export/surveys/{id}`
Returns a single survey with full structure: all sections, questions, and option texts.

- Path param: `id` (UUID)

Top-level fields:

| Field | Type |
|---|---|
| `title` | String |
| `description` | String |
| `targetType` | TargetType |
| `status` | SurveyStatus |
| `version` | Double |
| `language` | String |
| `createdAt` | LocalDateTime |
| `updatedAt` | LocalDateTime |
| `sections` | List\<SectionExportDTO\> |

Each section (`SectionExportDTO`):

| Field | Type |
|---|---|
| `title` | String |
| `description` | String |
| `orderNo` | Integer |
| `questions` | List\<QuestionExportDTO\> |

Each question (`QuestionExportDTO`):

| Field | Type |
|---|---|
| `questionText` | String |
| `questionType` | QuestionType |
| `isRequired` | Boolean |
| `isEnabled` | Boolean |
| `orderNo` | Integer |
| `options` | List\<String\> (option texts only) |

---

### `GET api/export/survey-submissions/{surveyId}`
Returns all submissions for a given survey with full answer data and target-type-specific context.

- Path param: `surveyId` (UUID)

Top-level fields:

| Field | Type | Notes |
|---|---|---|
| `surveyTitle` | String | |
| `targetType` | TargetType | |
| `submissionStatus` | SubmissionStatus | |
| `startedAt` | LocalDateTime | |
| `submittedAt` | LocalDateTime | |
| `isLocked` | boolean | |
| `memberName` | String | `MEMBER` surveys only |
| `memberPhone` | String | `MEMBER` surveys only |
| `memberFan` | String | `MEMBER` surveys only |
| `selfHelpGroupName` | String | `MEMBER` and `SELF_HELP_GROUP` surveys |
| `clusterName` | String | `MEMBER`, `SELF_HELP_GROUP`, and `CLUSTER` surveys |
| `federationName` | String | `CLUSTER` surveys only |
| `answers` | List\<AnswerExportDTO\> | |

Each answer (`AnswerExportDTO`):

| Field | Type | Notes |
|---|---|---|
| `sectionTitle` | String | |
| `questionText` | String | |
| `questionType` | String | |
| `answerText` | String | For `SHORT_TEXT`, `LONG_TEXT` |
| `answerNumber` | String | For `NUMBER` |
| `answerDate` | String | For `DATE` |
| `answerBoolean` | String | For `BOOLEAN` |
| `answerJson` | String | For `JSON` (REPEATABLE_TABLE / GRID) |
| `selectedOptions` | List\<String\> | For `SINGLE_CHOICE`, `MULTIPLE_CHOICE` |

---

## Endpoint Summary

| Method | Path | Description |
|---|---|---|
| `GET` | `api/export/regions` | All regions |
| `GET` | `api/export/zones` | All zones with region |
| `GET` | `api/export/woredas` | All woredas with zone + region |
| `GET` | `api/export/kebeles` | All kebeles with woreda + zone + region |
| `GET` | `api/export/federations` | All federations with manager + cluster count |
| `GET` | `api/export/clusters` | All clusters with federation + manager + facilitator + SHG count |
| `GET` | `api/export/self-help-groups` | All SHGs with cluster + kebele + woreda + facilitator + member count |
| `GET` | `api/export/members` | All members with SHG + cluster + religion |
| `GET` | `api/export/surveys` | All surveys with section/question counts |
| `GET` | `api/export/surveys/{id}` | Single survey with full section/question/option structure |
| `GET` | `api/export/survey-submissions/{surveyId}` | All submissions for a survey with full answer data |

All endpoints:
- Auth: Required (`Authorization: Bearer <token>`)
- Role: Any authenticated user
- Responses: `200` on success, `401` if unauthorized
