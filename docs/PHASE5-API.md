# Phase 5 API

All endpoints require `Authorization: Bearer <access-token>`.

## Entry domains

- `GET /api/v1/phase5/:domain?page=1&limit=50&q=term`
- `POST /api/v1/phase5/:domain`
- `PATCH /api/v1/phase5/:domain/:id`
- `DELETE /api/v1/phase5/:domain/:id`

Domains: `finance`, `education`, `career`, `wellness`, `family`, `knowledge`, `journal`.

Create/update body:

```json
{
  "title": "Monthly groceries",
  "description": "Household food expenses",
  "status": "completed",
  "dueDate": null,
  "metadata": {
    "direction": "expense",
    "amount": 12500,
    "currency": "PKR",
    "category": "Food",
    "recurring": false
  }
}
```

Metadata is validated separately for each domain. Finance requires direction, positive amount, currency and category. Education validates progress in the 0–100 range. Wellness accepts tracking metrics only and does not provide medical diagnosis.

## Documents

- `POST /api/v1/phase5/documents/upload?title=optional-name` with raw file bytes and one of these content types: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `text/plain`. Optional `X-File-Name` header supplies the download filename. Maximum size: 8 MB.
- `GET /api/v1/phase5/documents` lists the authenticated user's document metadata without binary data.
- `GET /api/v1/phase5/documents/:id/download` downloads a document only if it belongs to the authenticated user.
- `DELETE /api/v1/phase5/documents/:id` deletes the user's document and its binary.

All list, update, delete and download queries include the authenticated `userId`; client-supplied ownership fields are never accepted.
