---
id: 05-survey-management
title: Survey Management
sidebar_label: Survey Management
sidebar_position: 5
---

# Survey Management Module

The most complex module in the system. Provides a full dynamic survey builder — from creating surveys with sections and questions, to assigning them to organizational targets, collecting submissions, and managing answer data.

---

## Enums

| Enum | Values |
|---|---|
| `SurveyStatus` | `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `TargetType` | `MEMBER`, `SELF_HELP_GROUP`, `CLUSTER` |
| `SubmissionStatus` | `IN_PROGRESS`, `SUBMITTED` |
| `QuestionType` | `SHORT_TEXT`, `LONG_TEXT`, `NUMBER`, `DATE`, `BOOLEAN`, `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `JSON` |
| `QuestionComponentType` | `REPEATABLE_TABLE`, `GRID`, `NUMBER` (used with `JSON` type questions) |
| `ConditionOperator` | `EQUALS`, `NOT_EQUALS`, `GREATER_THAN`, `LESS_THAN`, `CONTAINS` |
| `LogicType` | `AND`, `OR` |

---

## Survey Lifecycle

```
DRAFT → PUBLISHED → (assigned to targets) → submissions collected
```

- A survey starts as `DRAFT`. Sections and questions can be freely edited.
- Once published (`POST /{id}/publish`), it can be assigned to targets.
- Assignments determine which SHGs/Clusters/Federations fill out the survey.
- Facilitators start submissions for their assigned targets.

---

## Survey Assignment Logic

The `targetType` on a survey determines what kind of entity fills it out and what kind of entity it is assigned to:

| Survey `targetType` | Assigned to | Filled out by |
|---|---|---|
| `MEMBER` | Self Help Groups | Members within those SHGs |
| `SELF_HELP_GROUP` | Clusters | SHGs within those Clusters |
| `CLUSTER` | Federations | Clusters within those Federations |

---

## Models

### Survey
Table: `surveys`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `title` | String | No | Survey title |
| `description` | String | Yes | Optional description |
| `targetType` | TargetType | No | Who fills out the survey |
| `status` | SurveyStatus | No | Default `DRAFT` |
| `version` | Double | No | Default `1.0` |
| `isActive` | Boolean | No | Default `true` |
| `isDeleted` | Boolean | No | Soft delete flag, default `false` |
| `language` | String | No | Default `"en"`. Supported: `"en"`, `"am"` |
| `parentSurvey` | Survey | Yes | Set when this is a clone or translation |
| `sections` | List\<SurveySection\> | — | Ordered sections |
| `assignments` | List\<SurveyAssignment\> | — | Assignment records |

### SurveySection
Table: `survey_sections`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `survey` | Survey | No | Parent survey (FK: `survey_id`) |
| `title` | String | No | Section title |
| `description` | String | Yes | Optional description |
| `orderNo` | Integer | No | Display order, default `1` |
| `questions` | List\<Question\> | — | Ordered questions |
| `skipConditions` | List\<SectionCondition\> | — | Conditions that cause the section to be skipped |

### Question
Table: `questions`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `section` | SurveySection | No | Parent section (FK: `section_id`) |
| `questionText` | String | No | The question text |
| `questionType` | QuestionType | No | Type of question |
| `isRequired` | Boolean | No | Default `false` |
| `orderNo` | Integer | No | Display order, default `1` |
| `isEnabled` | Boolean | No | Disabled questions are hidden, default `true` |
| `questionConfig` | QuestionConfigDTO | Yes | JSON config for `JSON` type questions (REPEATABLE_TABLE / GRID) |
| `options` | List\<QuestionOption\> | — | Options for choice questions |
| `parentConditions` | List\<QuestionCondition\> | — | Conditions this question triggers on child questions |
| `childConditions` | List\<QuestionCondition\> | — | Conditions that control whether this question is shown |

### QuestionOption
Table: `question_options`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `question` | Question | No | Parent question (FK: `question_id`) |
| `optionText` | String | No | Display text |
| `optionValue` | String | Yes | Optional stored value |
| `orderNo` | Integer | No | Display order, default `1` |
| `isExclusive` | Boolean | No | If `true`, selecting this deselects all others (e.g. "None of the above") |

### QuestionCondition
Table: `question_conditions`

Controls whether a child question is shown based on the answer to a parent question.

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `childQuestion` | Question | Yes | The question shown/hidden by this condition |
| `parentQuestion` | Question | No | The question whose answer is evaluated |
| `operator` | ConditionOperator | No | Comparison operator |
| `option` | QuestionOption | Yes | For choice-based conditions |
| `expectedValue` | String | Yes | For text/boolean/number conditions |
| `logicType` | LogicType | No | `AND` / `OR`, default `AND` |

### SectionCondition
Table: `section_conditions`

Controls whether an entire section is skipped based on a question answer.

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `targetSection` | SurveySection | No | The section to skip (FK: `target_section_id`) |
| `parentQuestion` | Question | No | The question whose answer is evaluated |
| `operator` | ConditionOperator | No | Comparison operator |
| `option` | QuestionOption | Yes | For choice-based conditions |
| `expectedValue` | String | Yes | For text/boolean/number conditions |
| `logicType` | LogicType | No | `AND` / `OR`, default `AND` |

### SurveyAssignment
Table: `survey_assignments`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `survey` | Survey | No | Assigned survey |
| `selfHelpGroup` | SelfHelpGroup | Yes | Set for `MEMBER` surveys |
| `cluster` | Cluster | Yes | Set for `SELF_HELP_GROUP` surveys |
| `federation` | Federation | Yes | Set for `CLUSTER` surveys |
| `isLocked` | boolean | No | Locked assignments block new submissions |

### SurveySubmission
Table: `survey_submissions`

| Field | Type | Nullable | Description |
|---|---|---|---|
| `id` | UUID | No | Primary key |
| `survey` | Survey | No | The survey being filled |
| `surveyAssignment` | SurveyAssignment | No | The assignment this submission belongs to |
| `member` | Member | Yes | Set for `MEMBER` surveys |
| `selfHelpGroup` | SelfHelpGroup | Yes | Set for `SELF_HELP_GROUP` surveys |
| `cluster` | Cluster | Yes | Set for `CLUSTER` surveys |
| `submissionStatus` | SubmissionStatus | No | `IN_PROGRESS` or `SUBMITTED`, default `IN_PROGRESS` |
| `startedAt` | LocalDateTime | No | When the submission was started |
| `submittedAt` | LocalDateTime | Yes | When the submission was finalized |
| `isLocked` | boolean | No | Locked submissions cannot be edited |
| `answers` | List\<SurveyAnswer\> | — | All answers for this submission |

### SurveyAnswer
Table: `survey_answers`

Stores a single answer to a single question. Only the field matching the question type is populated.

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `submission` | SurveySubmission | Parent submission |
| `question` | Question | The answered question |
| `answerText` | String | For `SHORT_TEXT`, `LONG_TEXT` |
| `answerNumber` | BigDecimal | For `NUMBER` |
| `answerDate` | LocalDate | For `DATE` |
| `answerBoolean` | Boolean | For `BOOLEAN` |
| `answerJson` | JsonNode | For `JSON` (REPEATABLE_TABLE / GRID) |
| `selectedOptions` | List\<SurveyAnswerOption\> | For `SINGLE_CHOICE`, `MULTIPLE_CHOICE` |

### SurveyAnswerOption
Table: `survey_answer_options`

Junction table linking an answer to the selected option(s).

| Field | Type | Description |
|---|---|---|
| `answer` | SurveyAnswer | Parent answer |
| `option` | QuestionOption | Selected option |

---

## JSON Question Config

For `questionType: JSON`, a `questionConfig` object is required. Two component types are supported:

### REPEATABLE_TABLE
Allows collecting multiple rows of structured data.

```json
{
  "component": "REPEATABLE_TABLE",
  "minRows": 1,
  "maxRows": 10,
  "columns": [
    { "key": "child_name", "label": "Child Name", "type": "TEXT",    "required": true  },
    { "key": "age",        "label": "Age",         "type": "NUMBER",  "required": true  },
    { "key": "dob",        "label": "Date of Birth","type": "DATE",   "required": false },
    { "key": "attending",  "label": "Attending",   "type": "BOOLEAN", "required": false }
  ]
}
```

### GRID
A matrix where rows are items and columns are rating/selection options.

```json
{
  "component": "GRID",
  "multipleSelection": false,
  "rows": [
    { "key": "healthcare", "label": "Healthcare" },
    { "key": "education",  "label": "Education"  }
  ],
  "columns": [
    { "key": "very_good", "label": "Very Good" },
    { "key": "good",      "label": "Good"      },
    { "key": "poor",      "label": "Poor"      }
  ]
}
```

---

## Conditions (Show/Skip Logic)

### Question Conditions (showConditions)
Used during survey creation to wire up follow-up questions. A child question is only shown when its conditions are met.

```json
{
  "parentQuestionClientId": "uuid-of-parent-question",
  "operator": "EQUALS",
  "optionClientId": "uuid-of-option",
  "logicType": "AND"
}
```

For non-choice questions (BOOLEAN, NUMBER, TEXT), use `expectedValue` instead of `optionClientId`:

```json
{
  "parentQuestionClientId": "uuid-of-parent-question",
  "operator": "EQUALS",
  "expectedValue": "true",
  "logicType": "AND"
}
```

### Section Conditions (skipConditions)
Set via `PUT /api/survey-section/{id}/skip-conditions`. When conditions are met, the client skips the entire section.

---

## API Endpoints

### Survey — `api/survey`

---

#### POST `api/survey`
Create a new survey. Sections and questions can be included in the same request or added separately later.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{
  "title": "Household Assessment Survey",
  "description": "Comprehensive household data collection",
  "targetType": "MEMBER",
  "language": "en",
  "sections": []
}
```
- Validation: `title` — `@NotBlank`, `targetType` — `@NotNull`
- Responses:
  - `201` — Survey created successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### GET `api/survey/{id}`
Get a survey by ID including all sections, questions, options, and conditions.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Responses:
  - `200` — Survey retrieved successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey not found

---

#### GET `api/survey`
Get all surveys (paginated).

- Auth: Required
- Role: Any authenticated user
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number, 1-indexed |
| `page-size` | integer | No | Items per page |
| `search-query` | string | No | Search by title or description |
| `status` | SurveyStatus | No | Filter by status |
| `target-type` | TargetType | No | Filter by target type |
| `is-active` | boolean | No | Filter by active status |
| `is-deleted` | boolean | No | Filter by deleted status (default `false`) |
| `target-id` | UUID | No | Filter by assigned target (SHG, Cluster, or Federation) |

- Responses:
  - `200` — Surveys retrieved successfully
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### PATCH `api/survey/{id}`
Update survey metadata (title, description, etc.).

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{
  "title": "Updated Title",
  "description": "Updated description"
}
```
- Responses:
  - `200` — Survey updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey not found

---

#### DELETE `api/survey/{id}`
Soft delete a survey.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Survey deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey not found

---

#### POST `api/survey/{id}/restore`
Restore a soft-deleted survey.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Survey restored successfully
  - `400` — Survey is not deleted
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey not found

---

#### POST `api/survey/{id}/publish`
Publish a survey. Only published surveys can be assigned to targets.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Survey published successfully
  - `400` — Survey is already published
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey not found

---

#### POST `api/survey/{id}/assign`
Assign a published survey to one or more targets. Target type depends on the survey's `targetType`:
- `MEMBER` → assign to SHG IDs
- `SELF_HELP_GROUP` → assign to Cluster IDs
- `CLUSTER` → assign to Federation IDs

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body:
```json
{ "targetIds": ["uuid-target-1", "uuid-target-2"] }
```
- Validation: `targetIds` — `@NotEmpty`
- Responses:
  - `200` — Survey assigned successfully
  - `400` — Survey must be published
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey or target entities not found

---

#### DELETE `api/survey/{id}/un-assign`
Remove one or more assigned targets from a survey.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body:
```json
{ "targetIds": ["uuid-target-1"] }
```
- Responses:
  - `200` — Survey targets removed successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey not found

---

#### GET `api/survey/{id}/assignment-targets`
Get assigned and available targets for a survey based on its target type.

- Auth: Required
- Role: Any authenticated user
- Path param: `id` (UUID)
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `search` | string | No | Filter targets by name |
| `facilitator-id` | UUID | No | Filter targets by assigned facilitator |

- Responses:
  - `200` — Assignment targets retrieved successfully
  - `401` — Unauthorized
  - `404` — Survey not found

---

#### POST `api/survey/{id}/clone`
Create a full copy of a survey including all sections, questions, options, and conditions. The clone starts as `DRAFT` at version `1.0`.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID) — original survey to clone
- Body:
```json
{
  "title": "Cloned Survey Title",
  "description": "Optional description"
}
```
- Validation: `title` — `@NotBlank`
- Responses:
  - `201` — Survey cloned successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Original survey not found

---

#### POST `api/survey/{id}/translate`
Create a translated version of a survey. Only text fields are provided — structure is copied from the original. Supported languages: `"en"` (English), `"am"` (Amharic).

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID) — original survey to translate
- Body: Translation DTO with translated title, description, section titles, question texts, and option texts
- Responses:
  - `201` — Survey translated successfully
  - `400` — Invalid request or translation already exists
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Original survey not found

---

### Survey Section — `api/survey-section`

---

#### POST `api/survey-section/survey/{survey-id}`
Create one or more sections for a survey. Questions can be included inline.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `survey-id` (UUID)
- Body: Array of section objects
```json
[
  {
    "title": "Personal Information",
    "description": "Basic demographic questions",
    "questions": []
  }
]
```
- Responses:
  - `201` — Survey section created successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### PATCH `api/survey-section/{id}`
Update a section's title or description.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{ "title": "Updated Title", "description": "Updated description" }
```
- Responses:
  - `200` — Survey section updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey section not found

---

#### DELETE `api/survey-section/{id}`
Delete a survey section.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Survey section deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey section not found

---

#### POST `api/survey-section/reorder`
Reorder sections by providing section IDs in the desired order.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{ "sectionIds": ["uuid-section-1", "uuid-section-2", "uuid-section-3"] }
```
- Responses:
  - `200` — Survey sections reordered successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — One or more survey sections not found

---

#### PUT `api/survey-section/{id}/skip-conditions`
Replace all skip conditions for a section. Pass an empty array to clear all conditions. When conditions are met, the client should skip the entire section.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body:
```json
[
  {
    "parentQuestionId": "uuid-of-question",
    "operator": "EQUALS",
    "optionId": "uuid-of-option",
    "logicType": "AND"
  }
]
```
- Responses:
  - `200` — Skip conditions set successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey section not found

---

### Question — `api/question`

---

#### POST `api/question/section/{section-id}`
Create one or more questions within a section.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `section-id` (UUID)
- Body: Array of question objects
```json
[
  {
    "questionText": "What is your gender?",
    "questionType": "SINGLE_CHOICE",
    "isRequired": true,
    "options": [
      { "optionText": "Male",   "isExclusive": false },
      { "optionText": "Female", "isExclusive": false }
    ]
  }
]
```
- Responses:
  - `201` — Question created successfully
  - `400` — Invalid request body or validation error
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### PATCH `api/question/{id}`
Update a question.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{ "questionText": "Updated question text", "isRequired": true }
```
- Responses:
  - `200` — Question updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Question not found

---

#### DELETE `api/question/{id}`
Delete a question.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Question deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Question not found

---

#### POST `api/question/reorder`
Reorder questions within a section by providing question IDs in the desired order.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{ "questionIds": ["uuid-q-1", "uuid-q-2", "uuid-q-3"] }
```
- Responses:
  - `200` — Questions reordered successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### PATCH `api/question/{id}/toggle`
Enable or disable a question. Disabled questions are not shown in surveys.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body:
```json
{ "isEnabled": false }
```
- Responses:
  - `200` — Question status toggled successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Question not found

---

### Question Option — `api/question-option`

---

#### POST `api/question-option/question/{question-id}`
Create one or more options for a question.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `question-id` (UUID)
- Body:
```json
[
  { "optionText": "Clean Water",       "isExclusive": false },
  { "optionText": "Electricity",       "isExclusive": false },
  { "optionText": "None of the above", "isExclusive": true  }
]
```
- Responses:
  - `201` — Question option created successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden

---

#### PATCH `api/question-option/{id}`
Update a question option.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Body (all fields optional):
```json
{ "optionText": "Updated Option", "isExclusive": true }
```
- Responses:
  - `200` — Question option updated successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Question option not found

---

#### DELETE `api/question-option/{id}`
Delete a question option.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Path param: `id` (UUID)
- Responses:
  - `200` — Question option deleted successfully
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Question option not found

---

#### POST `api/question-option/reorder`
Reorder options by providing option IDs in the desired order.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`
- Body:
```json
{ "optionIds": ["uuid-opt-1", "uuid-opt-2", "uuid-opt-3"] }
```
- Responses:
  - `200` — Question options reordered successfully
  - `400` — Invalid request body
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — One or more question options not found

---

### Survey Submissions — `api/survey-submissions`

---

#### POST `api/survey-submissions/start`
Start a new submission. Returns an existing in-progress submission if one already exists for the same survey + target.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Body:
```json
{
  "surveyId": "uuid-of-survey",
  "targetId": "uuid-of-member-or-shg"
}
```
- Note: `targetId` is a member ID for `MEMBER` surveys, SHG ID for `SELF_HELP_GROUP` surveys
- Validation: `surveyId` — `@NotNull`, `targetId` — `@NotNull`
- Responses:
  - `201` — Submission started successfully
  - `200` — Existing submission returned
  - `400` — Invalid request
  - `401` — Unauthorized
  - `403` — Forbidden
  - `404` — Survey or target not found

---

#### POST `api/survey-submissions/{submissionId}/answers`
Save or update a single answer.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `submissionId` (UUID)
- Body:
```json
{
  "questionId": "uuid-of-question",
  "answerText": "Some text",
  "answerNumber": null,
  "answerDate": null,
  "answerBoolean": null,
  "answerJson": null,
  "selectedOptionIds": []
}
```
- Note: Populate only the field matching the question type
- Validation: `questionId` — `@NotNull`
- Responses:
  - `200` — Answer saved successfully
  - `400` — Invalid answer
  - `404` — Submission or question not found

---

#### POST `api/survey-submissions/{submissionId}/answers/bulk`
Save or update multiple answers in a single request. Invalid answers are reported in an errors list. Returns `207` when some fail.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `submissionId` (UUID)
- Body:
```json
{
  "answers": [
    { "questionId": "uuid-1", "answerText": "Answer 1" },
    { "questionId": "uuid-2", "answerBoolean": true }
  ]
}
```
- Validation: `answers` — `@NotEmpty`
- Responses:
  - `200` — All answers saved successfully
  - `207` — Partial success
  - `400` — Invalid request
  - `404` — Submission not found

---

#### PUT `api/survey-submissions/{submissionId}/answers/{answerId}`
Update an existing answer.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path params: `submissionId` (UUID), `answerId` (UUID)
- Body: Same as `SaveAnswerDTO`
- Responses:
  - `200` — Answer updated successfully
  - `400` — Invalid answer
  - `404` — Submission or answer not found

---

#### POST `api/survey-submissions/{submissionId}/submit`
Finalize and submit a submission. All required questions must be answered.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `submissionId` (UUID)
- Responses:
  - `200` — Submitted successfully
  - `400` — Already submitted or required questions not answered
  - `404` — Submission not found

---

#### GET `api/survey-submissions/{submissionId}`
Get a submission with all its answers.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `submissionId` (UUID)
- Responses:
  - `200` — Submission retrieved successfully
  - `404` — Submission not found

---

#### GET `api/survey-submissions/survey/{surveyId}`
Get all submissions for a survey. For `MEMBER` surveys, optionally filter by SHG.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `surveyId` (UUID)
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `shg-id` | UUID | No | Filter by SHG (only for `MEMBER` surveys) |

- Responses:
  - `200` — Submissions retrieved successfully
  - `404` — Survey not found

---

#### GET `api/survey-submissions/survey/{surveyId}/pending-targets`
Get targets that haven't started a submission yet. Facilitators see only their assigned targets.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `surveyId` (UUID)
- Responses:
  - `200` — Pending targets retrieved successfully
  - `404` — Survey not found

---

#### GET `api/survey-submissions/survey/{surveyId}/assignee/{assigneeId}`
Get submissions filtered by assignee. For `MEMBER` surveys, `assigneeId` is an SHG ID. For `SELF_HELP_GROUP` surveys, it is a Cluster ID.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path params: `surveyId` (UUID), `assigneeId` (UUID)
- Responses:
  - `200` — Submissions retrieved successfully

---

#### GET `api/survey-submissions/survey/{surveyId}/assignee/{assigneeId}/pending-targets`
Get pending targets within a specific assignee. For `MEMBER` surveys: members in the SHG. For `SELF_HELP_GROUP` surveys: SHGs in the Cluster.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path params: `surveyId` (UUID), `assigneeId` (UUID)
- Responses:
  - `200` — Pending targets retrieved successfully

---

#### GET `api/survey-submissions/survey/{surveyId}/analytics`
Get submission analytics for a survey. For `MEMBER` surveys, `assignee-id` (SHG ID) is required. For `SELF_HELP_GROUP` and `CLUSTER` surveys it is optional — omitting it returns aggregate analytics across all assignments.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `surveyId` (UUID)
- Query params:

| Param | Type | Required | Description |
|---|---|---|---|
| `assignee-id` | UUID | Conditional | Required for `MEMBER` surveys |

- Responses:
  - `200` — Analytics retrieved successfully

---

#### GET `api/survey-submissions/assignment/{assignmentId}`
Get all submissions for a specific assignment.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_FACILITATOR`
- Path param: `assignmentId` (UUID)
- Responses:
  - `200` — Submissions retrieved successfully

---

#### PATCH `api/survey-submissions/{submissionId}/lock`
Lock a submission to prevent further edits.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `submissionId` (UUID)
- Responses:
  - `200` — Submission locked successfully

---

#### PATCH `api/survey-submissions/{submissionId}/unlock`
Unlock a submission to allow edits.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `submissionId` (UUID)
- Responses:
  - `200` — Submission unlocked successfully

---

#### PATCH `api/survey-submissions/assignments/{assignmentId}/lock`
Lock an assignment to prevent new submissions or edits.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `assignmentId` (UUID)
- Responses:
  - `200` — Assignment locked successfully

---

#### PATCH `api/survey-submissions/assignments/{assignmentId}/unlock`
Unlock an assignment to allow submissions.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `assignmentId` (UUID)
- Responses:
  - `200` — Assignment unlocked successfully

---

#### PATCH `api/survey-submissions/assignments/{assignmentId}/lock-all-submissions`
Lock all submissions belonging to an assignment.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `assignmentId` (UUID)
- Responses:
  - `200` — All submissions locked successfully

---

#### PATCH `api/survey-submissions/assignments/{assignmentId}/unlock-all-submissions`
Unlock all submissions belonging to an assignment.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Path param: `assignmentId` (UUID)
- Responses:
  - `200` — All submissions unlocked successfully

---

#### PATCH `api/survey-submissions/bulk/lock`
Lock multiple submissions by their IDs.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Body:
```json
{ "ids": ["uuid-submission-1", "uuid-submission-2"] }
```
- Responses:
  - `200` — Submissions locked successfully

---

#### PATCH `api/survey-submissions/bulk/unlock`
Unlock multiple submissions by their IDs.

- Auth: Required
- Role: `ROLE_SUPER_ADMIN`, `ROLE_CLUSTER_ADMIN`
- Body:
```json
{ "ids": ["uuid-submission-1", "uuid-submission-2"] }
```
- Responses:
  - `200` — Submissions unlocked successfully
