# ActionFlow AI

Project Link : https://beyondvitiligo-my.sharepoint.com/:v:/r/personal/thabang_rakeng_beyondvitiligo_org/_layouts/15/stream.aspx?id=%2Fpersonal%2Fthabang_rakeng_beyondvitiligo_org%2FDocuments%2FRecording-20261229_003152.webm&nav=eyJyZWZlcnJhbEluZm8iOnsicmVmZXJyYWxBcHAiOiJTdHJlYW1XZWJBcHAiLCJyZWZlcnJhbFZpZXciOiJTaGFyZURpYWxvZy1MaW5rIiwicmVmZXJyYWxBcHBQbGF0Zm9ybSI6IldlYiIsInJlZmVycmFsTW9kZSI6InZpZXcifX0%3D&share=cQqu45HyMlQpTbQKwOKQMLDbEgUB2X_5iK0ZPJqI8WXLT0vuhw

### Turn messy notes into organised, actionable work.

ActionFlow AI is an AI-powered notes and task organiser
that transforms meeting notes, voice transcripts and
unstructured conversations into structured summaries
and manageable action items.

Developed by Thabang Rakeng for the Innoverse Junior
Developer technical assessment.

## Features

- AI-generated summaries and structured action items.
- Owner, deadline and priority extraction.
- Missing information detection.
- Source evidence verification.
- Editable AI results before saving.
- Human approval workflow.
- Persistent notes and task management.
- Search and advanced task filtering.
- Project grouping and completion analytics.
- Daily focus recommendations.
- Duplicate note protection.
- Responsive user interface.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS, Lucide |
| Backend | Node.js, Express, TypeScript |
| Artificial Intelligence | Google Gemini API |
| Database | SQLite, better-sqlite3 |
| Validation | Zod |
| Testing | Vitest, Supertest |
| Version Control | Git |

## Getting Started

### Prerequisites

- Node.js 20
- npm
- Git
- Google Gemini API key

Obtain an API key from:

https://aistudio.google.com/apikey

### Backend Setup

From the repository root:

```bash
cd server
npm ci
```

Create the environment file.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS or Linux:

```bash
cp .env.example .env
```

Configure the server environment:

```env
PORT=4000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_PATH=./data/actionflow.db
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Use a compatible Gemini model available to your API
account if the configured model is unavailable.

Never commit your actual API key.

Start the backend:

```bash
npm run dev
```

Backend: http://localhost:4000

Health check: http://localhost:4000/api/health

### Frontend Setup

Open another terminal from the repository root:

```bash
cd client
npm ci
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS or Linux:

```bash
cp .env.example .env
```

Frontend environment:

```env
VITE_API_URL=http://localhost:4000/api
```

Start the frontend:

```bash
npm run dev -- --port 5173 --strictPort
```

Open http://localhost:5173

The database is created automatically.

A fresh installation starts with the default General
project and an empty notes and tasks workspace.

## How to Use

1. Open Analyse notes.
2. Enter a title and select a project.
3. Select a reference date.
4. Paste meeting notes or a sample input.
5. Click Analyse with AI.
6. Review the generated summary and action items.
7. Correct owners, deadlines and priorities as needed.
8. Approve and save the reviewed results.
9. Manage tasks through the workspace.

## Example Input

```text
Sarah must complete the API documentation by 2027-01-08.

Someone needs to review the deployment checklist.

Prepare the customer demonstration slides.
```

The application should identify three action items.

Unknown owners and deadlines should remain unassigned
unless the user supplies the missing information.

## Sample Notes

Six fictional sample inputs are provided:

| Sample | Purpose |
|---|---|
| 01-meeting-notes.txt | Explicit owners and deadlines |
| 02-voice-transcript.txt | Conversational commitments |
| 03-missing-information.txt | Unassigned tasks |
| 04-no-action-items.txt | Non-actionable discussion |
| 05-unseen-validation.txt | Additional AI validation |
| 06-product-launch-demo.txt | Complete workflow demonstration |

For reproducing the documented AI evaluations, use
22 December 2026 as the reference date.

## Architecture

The React frontend communicates with an Express REST API.

Gemini produces structured summaries and action items.
Zod validates the response, and the evidence service checks
source quotations against the original notes.

Users review and approve the results before saving them
transactionally in SQLite.

See [Architecture Documentation](docs/ARCHITECTURE.md).

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Health check |
| POST | /api/ai/analyse | Analyse notes |
| GET | /api/projects | List projects |
| POST | /api/projects | Create project |
| GET | /api/notes | List notes |
| POST | /api/notes | Save notes |
| GET | /api/notes/:id | Retrieve note |
| DELETE | /api/notes/:id | Delete note |
| GET | /api/tasks | List and filter tasks |
| GET | /api/tasks/:id | Retrieve task |
| PATCH | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |
| GET | /api/dashboard | Workspace analytics |

## Engineering Decisions

### SQLite

SQLite provides persistent relational storage without
requiring a separate database server.

### Structured AI Output

Structured JSON makes AI responses easier to validate,
test and integrate into application workflows.

### Human Review

AI can omit commitments or misinterpret information.
Users can correct generated results before saving.

### Source Evidence

Original quotations help users trace extracted action
items back to their source notes.

### Duplicate Protection

Repeated submissions can distort project analytics.
Identical notes within the same project are rejected.

## How AI Was Used During Development

ChatGPT was used extensively to assist with architecture,
implementation, code generation, debugging, test design
and documentation.

I executed the development steps, ran the application,
performed browser and API verification, inspected test
results and maintained the Git commit history.

Generated code and AI outputs were checked through
compilation, automated tests and manual verification.

Gemini is used by the application to extract summaries
and structured action items.

## Where AI Got It Wrong

The initial Gemini evaluation omitted two valid tasks:

- Someone needs to check the mobile layout.
- Review the database backup strategy.

Both tasks lacked complete assignment information.

The extraction prompt was improved to explicitly recognise
unassigned commitments and imperative statements.

The revised prompt was evaluated against the original
samples and an additional unseen input.

| Evaluation | Expected | Extracted |
|---|---:|---:|
| Initial sample evaluation | 9 | 7 |
| Improved sample evaluation | 9 | 9 |
| Unseen validation sample | 4 | 4 |
| Product launch demonstration | 6 | 6 |

These results apply only to the evaluated samples and
do not establish general AI accuracy.

See [AI Evaluation](docs/ai-evaluation/EVALUATION.md).

## Testing

Backend:

```bash
cd server
npm test
npm run typecheck
npm run build
```

Frontend:

```bash
cd client
npm run lint
npm run build
```

### Automated Test Results

| Test Suite | Passed |
|---|---:|
| Organiser API | 15 |
| AI Analysis API | 10 |
| Duplicate Note Protection | 6 |
| Health API | 4 |
| Evidence Verification | 7 |
| Total | 42 |

Manual end-to-end testing also covered:

- Human-review persistence.
- Task filtering and lifecycle management.
- Project analytics.
- Database restart persistence.
- Duplicate protection.
- Cascade deletion.

See [End-to-End Verification](docs/quality/END-TO-END.md).

## Security and Privacy

- Gemini credentials remain on the backend.
- Environment files and databases are ignored by Git.
- Request payloads are validated.
- AI requests are rate limited.
- SQL queries are parameterised.

Notes are transmitted to Gemini for analysis.
Do not submit confidential or sensitive information.

## Known Limitations

- AI outputs require human verification.
- Evidence matching does not prove semantic correctness.
- Authentication and multi-user isolation are not implemented.
- Human approval is enforced by the frontend workflow.
- Identical notes cannot be saved twice in the same project.
- Automated frontend regression coverage remains limited.
- An earlier human-review persistence failure was not
  reproduced in the successful controlled test.

See [Human Review Investigation](docs/quality/AF-AI-003.md).

## Future Improvements

- Authentication and isolated user workspaces.
- Automated browser regression tests.
- Calendar integration and deadline reminders.
- Semantic evidence verification.
- Larger AI evaluation datasets.
- Secure cloud deployment.
- Voice transcription and file uploads.

## Author

**Thabang Rakeng**

BSc Mathematical Sciences
Computer Science and Mathematics

GitHub: https://github.com/thabang56R

LinkedIn: https://www.linkedin.com/in/thabang-rakeng-24b36336b

## Project Status

Functional technical assessment prototype with automated
backend testing and manual end-to-end verification.

## Application Screenshots

### Dashboard

Monitor task completion, deadlines, priorities and items requiring clarification.

![ActionFlow AI Dashboard](docs/screenshots/01-dashboard.png)

### AI-Powered Notes Analysis

Transform unstructured meeting notes into summaries and actionable tasks.

![AI Notes Analysis](docs/screenshots/02-ai-analysis.png)

### Human Review and Approval

Review extracted information, inspect source evidence and correct missing details before saving.

![Human Review](docs/screenshots/03-human-review.png)

### Task Management

Manage task priorities, deadlines, ownership, status and project filters.

![Task Management](docs/screenshots/04-task-management.png)

### Saved Notes

Access previously analysed notes and their associated action items.

![Saved Notes](docs/screenshots/05-saved-notes.png)

### Project Management

Organise work into projects and monitor completion progress.

![Project Management](docs/screenshots/06-projects.png)
