# AI Extraction Evaluation

## Environment

- Model: Gemini 3.5 Flash Lite
- Reference date: 2026-12-22
- Backend: Node.js, TypeScript and Express
- Validation: Zod and source evidence matching

## Baseline results

| Sample | Expected | Extracted |
|---|---:|---:|
| Meeting notes | 3 | 3 |
| Voice transcript | 3 | 2 |
| Missing information | 3 | 2 |
| No action items | 0 | 0 |
| Total | 9 | 7 |

Task recall: 77.78%
Source evidence matches: 7/7
Tasks flagged for review: 4

## AF-AI-001: Unassigned task omitted

Source:
Someone needs to check the mobile layout.

Expected:
Extract the task with a null owner and null deadline.

Actual:
The model omitted the task entirely.

## AF-AI-002: Imperative task omitted

Source:
Review the database backup strategy.

Expected:
Extract the task with a null owner and null deadline.

Actual:
The model mentioned the task in the summary but omitted it
from the action items.

## Suspected cause

The original prompt may have encouraged overly conservative
extraction when ownership and deadlines were absent.

## Proposed correction

Explicitly instruct the model to extract genuine tasks even
when both owner and deadline are unknown.

Add examples of unassigned and imperative tasks.

Require a completeness check before returning the response.

## Known limitations

Source evidence matching does not guarantee semantic accuracy
or detect every omitted action item.

All AI results require human review before persistence.

## Retest status

Completed: both identified defects passed live regression testing.

## Improved prompt results

| Sample | Expected | Before | After |
|---|---:|---:|---:|
| Meeting notes | 3 | 3 | 3 |
| Voice transcript | 3 | 2 | 3 |
| Missing information | 3 | 2 | 3 |
| No action items | 0 | 0 | 0 |
| Total | 9 | 7 | 9 |

- Baseline task recall: 77.78%
- Improved task recall: 100%
- Improvement: 22.22 percentage points
- Source evidence matches: 9/9
- Tasks flagged for review: 6
- Automated regression tests: 36/36 passed
- TypeScript validation: passed
- Production build: passed

## Defect resolution

AF-AI-001: Passed live regression retest.
AF-AI-002: Passed live regression retest.

Both previously omitted tasks were extracted with null
owners and deadlines.

## Evaluation limitations

The improved prompt contains examples derived from the
original failed samples.

These results demonstrate successful regression testing,
not guaranteed accuracy on arbitrary notes.

An additional unseen sample is included for validation.

Evidence matching confirms that a quotation appears in
the notes, but does not guarantee semantic correctness.

Interpreted deadlines require human confirmation.
All AI-generated results require review before saving.

## Evidence

- baseline/: original AI responses
- improved/: responses after prompt refinement
- unseen/: additional validation response
- comparison.csv: before-and-after task counts
