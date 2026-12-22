# AF-ORG-001 - Duplicate Note Submission

## Classification

- Module: Notes and task persistence
- Severity: Medium
- Status: Resolved and verified
- Identified: 2026-12-22

## Description

Submitting identical customer onboarding notes twice
created two separate notes and duplicated four action items.

## Expected Behaviour

Identical source notes within the same project should not
create duplicate action items through repeated submissions.

## Actual Behaviour

The database contained three notes and ten tasks instead
of two notes and six tasks.

## Investigation

The dashboard correctly aggregated all persisted records.
The discrepancy was caused by duplicate submissions,
not an incorrect dashboard calculation.

The duplicate notes had identical original text,
project assignments and action item details.

## Corrective Action

1. Compared both note records and their associated tasks.
2. Created a JSON backup outside the repository.
3. Removed the later duplicate note.
4. Verified cascading deletion of its four tasks.
5. Confirmed preservation of the original note.
6. Reconciled all eight dashboard metrics.

## Verification Results

| Metric | Expected | Actual | Result |
| --- | --- | --- | --- |
| Total tasks | 6 | 6 | PASS |
| Pending | 5 | 5 | PASS |
| Completed | 1 | 1 | PASS |
| In progress | 0 | 0 | PASS |
| High priority | 1 | 1 | PASS |
| Needs clarification | 3 | 3 | PASS |
| Overdue | 0 | 0 | PASS |
| Due today | 0 | 0 | PASS |

## Permanent Prevention Plan

- Enforce duplicate-content protection per project.
- Return HTTP 409 for duplicate submissions.
- Preserve existing notes and tasks.
- Add automated regression tests.
- Display meaningful feedback in the frontend.

## Lessons Learned

Correct aggregation does not guarantee correct underlying
data. Application-level validation and database integrity
constraints are both important for reliable software.


## Permanent Fix Implemented

- Added a composite unique SQLite index on project_id
  and raw_text.
- Implemented targeted ON CONFLICT handling.
- Duplicate submissions return HTTP 409 Conflict.
- Existing notes and tasks remain unchanged.
- Frontend displays the backend conflict message.
- Updated the existing multiple-note retrieval test.
- Added six dedicated duplicate regression tests.

## Final Regression Results

| Verification | Result |
| --- | --- |
| Duplicate regression tests | 6/6 PASS |
| Full backend regression suite | 42/42 PASS |
| TypeScript verification | PASS |
| Backend production build | PASS |
| Expected HTTP response | 409 |
| Actual HTTP response | 409 |
| Tasks before duplicate submission | 6 |
| Tasks after duplicate submission | 6 |
| Original records preserved | PASS |
| Frontend acceptance checklist | 9/9 completed |

## Design Trade-offs

Duplicate detection uses exact source text within
the same project.

Identical content in different projects is permitted.
Identical titles with different source text are permitted.

Semantically similar notes with different wording are
not detected. Intentional identical submissions within
the same project are not currently supported.

## Final Status

RESOLVED AND VERIFIED.
