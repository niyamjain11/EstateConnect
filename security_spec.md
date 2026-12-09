# EstateConnect Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants

1. **Authentication & Verification Invariant**: Unauthenticated users cannot read or write any document in Firestore. All write operations require an authenticated user with a verified email (`request.auth.token.email_verified == true`).
2. **PII Isolation Invariant**: Customer records contain personally identifiable information (`fullName`, `phoneNumber`, `dob`, `email`, `address`). A user can only read (`get`, `list`), create, update, or delete customer documents where `ownerId == request.auth.uid`. Blanket `isSignedIn()` reads are forbidden.
3. **Schema & Boundary Invariant**: Every customer document must contain the exact allowed keys (`customerId`, `fullName`, `phoneNumber`, `dob`, `email`, `address`, `ownerId`, `createdAt`, `updatedAt`) with strict type, regex, and `.size()` limits matching `firebase-blueprint.json`.
4. **Immutability Invariant**: On update, `ownerId`, `customerId`, and `createdAt` are immutable and cannot be modified.
5. **Temporal Integrity Invariant**: `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time` (Firestore `serverTimestamp()`).
6. **Path Variable Hardening**: Single-document operations (`get`, `create`, `update`, `delete`) validate `docId` with `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Operation | Malicious Payload / Context | Expected Result |
|---|---------------|------------------|-----------------------------|-----------------|
| 1 | Unauthenticated Read | `LIST /customers` | `auth = null` | `PERMISSION_DENIED` |
| 2 | Unauthenticated Create | `CREATE /customers/c1` | `auth = null`, valid customer JSON | `PERMISSION_DENIED` |
| 3 | Identity Spoofing | `CREATE /customers/c2` | `auth.uid = "userA"`, `ownerId: "userB"` | `PERMISSION_DENIED` |
| 4 | Unverified Email Write | `CREATE /customers/c3` | `auth.uid = "userA"`, `email_verified = false` | `PERMISSION_DENIED` |
| 5 | Shadow / Ghost Field Injection | `CREATE /customers/c4` | Valid customer + `isAdmin: true` | `PERMISSION_DENIED` |
| 6 | Client Timestamp Forgery | `CREATE /customers/c5` | `createdAt: "2020-01-01T00:00:00Z"` (not `request.time`) | `PERMISSION_DENIED` |
| 7 | Path ID Poisoning | `CREATE /customers/bad$id...` | `docId` containing spaces/symbols or > 128 chars | `PERMISSION_DENIED` |
| 8 | PII Cross-User Read | `GET /customers/userB_doc` | `auth.uid = "userA"` reading `ownerId == "userB"` | `PERMISSION_DENIED` |
| 9 | Unscoped Query Scraping | `LIST /customers` | `auth.uid = "userA"` querying without `where("ownerId", "==", "userA")` | `PERMISSION_DENIED` |
| 10 | Immutable Field Tampering | `UPDATE /customers/c1` | Owner attempts to change `ownerId` or `createdAt` | `PERMISSION_DENIED` |
| 11 | Value Poisoning on Update | `UPDATE /customers/c1` | Owner sets `fullName` to a 500-char string or boolean | `PERMISSION_DENIED` |
| 12 | Cross-User Deletion | `DELETE /customers/userB_doc` | `auth.uid = "userA"` deleting `ownerId == "userB"` | `PERMISSION_DENIED` |

## 3. Red Team Audit Checklist

- **Shadow Update Test**: Rejected via `data.keys().hasOnly(...)` on create and `incoming().diff(existing()).affectedKeys().hasOnly(...)` on update.
- **Email Spoofing Test**: All email-based checks mandate `request.auth.token.email_verified == true`.
- **PII Blanket Test**: `get` and `list` explicitly enforce `existing().ownerId == request.auth.uid` (no blanket `isSignedIn()` reads).
- **Query Trust Test**: `allow list` directly enforces `resource.data.ownerId == request.auth.uid`.
- **Value Poisoning Test**: `isValidCustomer(incoming())` wraps the entire `allow update` block.
