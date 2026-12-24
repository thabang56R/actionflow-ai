# ActionFlow AI - System Architecture

## Overview

ActionFlow AI is a full-stack AI-powered notes and task
organiser designed for a local single-user workspace.

## Architecture

```mermaid
flowchart TD
    UI[React and TypeScript] --> API[Express REST API]
    API --> AI[AI Analysis Service]
    AI --> Gemini[Google Gemini API]
    Gemini --> Validation[Structured Output Validation]
    Validation --> Evidence[Evidence Verification]
    Evidence --> UI
    UI --> Review[Human Review]
    Review --> API
    API --> Organiser[Organiser Service]
    Organiser --> DB[(SQLite Database)]
```

## Database Design

```mermaid
erDiagram
    PROJECTS ||--o{ NOTES : contains
    NOTES ||--o{ ACTION_ITEMS : generates

    PROJECTS {
        integer id PK
        string name
        datetime created_at
    }

    NOTES {
        integer id PK
        integer project_id FK
        string title
        string raw_text
        string summary
        datetime created_at
    }

    ACTION_ITEMS {
        integer id PK
        integer note_id FK
        string title
        string owner
        string due_date
        string priority
        string status
        string source_evidence
        datetime created_at
        datetime updated_at
    }
```

## Application Layers

| Layer | Responsibility |
|---|---|
| React | Responsive workspace and human review |
| Express | REST endpoints and request handling |
| Zod | Input and AI response validation |
| Gemini Service | Structured AI extraction |
| Evidence Service | Source quotation verification |
| Organiser Service | Business logic and persistence |
| SQLite | Relational data storage |
| Vitest | Automated backend verification |

## Engineering Decisions

- SQLite simplifies local installation.
- TypeScript provides typed application contracts.
- Structured JSON enables predictable AI integration.
- Human review allows users to correct AI-generated results.
- Transactions prevent partially saved notes.
- Database uniqueness prevents duplicate note submissions.
- Source evidence improves traceability.
- Unknown owners and deadlines can remain null.

## Security

- API credentials remain on the backend.
- SQL queries use parameterised statements.
- AI requests are rate limited.
- Request payloads are validated.
- Environment files and local databases are ignored by Git.

## Limitations

Authentication and multi-user isolation are not implemented.
Human approval is enforced through the frontend workflow.
Evidence matching does not guarantee semantic correctness.
