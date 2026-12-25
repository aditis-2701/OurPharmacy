# OurPharma Single-Store Security Specification

## 1. Data Invariants
1. This database serves exactly ONE independent pharmacy store (`/store/profile`).
2. Public visitors may read `/store/profile` only when `isPublished == true`, `/licences` only when `isPublished == true`, `/pharmacists` only when `isPublished == true && isActive == true && isVerified == true`, and `/inventory` only when `isPublished == true`.
3. Private collections (`/storeAdmins`, `/storeSettings`, `/licenceDocs`, `/auditLogs`) are never readable or writable by anonymous or unauthorized users.
4. Only verified store administrators (`email_verified == true` and either bootstrapped owner email `adiiti.sngh@gmail.com` or an existing `/storeAdmins/{uid}` record) can create, update, or delete store records.
5. Audit logs (`/auditLogs`) are strictly append-only (no updates or deletes allowed) and require `actorUid == request.auth.uid`.
6. Every document enforces strict `keys().hasAll(...)` / `keys().hasOnly(...)` schema validation and `affectedKeys().hasOnly(...)` on update.
7. Server timestamps (`createdAt == request.time`, `updatedAt == request.time`) are enforced on every write.
8. Every string field carries an explicit `.size()` bound and every document ID matches `^[a-zA-Z0-9_\-]+$`.

## 2. Adversarial Payloads Blocked
- Anonymous write to `/store/profile` -> PERMISSION_DENIED
- Public read of `/licenceDocs/{id}` -> PERMISSION_DENIED
- Public read of unverified pharmacist (`isVerified: false`) -> PERMISSION_DENIED
- Unverified email token spoofing `adiiti.sngh@gmail.com` -> PERMISSION_DENIED
- Shadow field injection (`isSuperAdmin: true`) -> PERMISSION_DENIED
- Invalid price type (`mrp: "abc"`) -> PERMISSION_DENIED
- Forged timestamp (`updatedAt: 2020-01-01`) -> PERMISSION_DENIED
- Deleting an audit log entry -> PERMISSION_DENIED
- Oversized string ID (`"a".repeat(200)`) -> PERMISSION_DENIED
- Self-adding to `/storeAdmins/{uid}` -> PERMISSION_DENIED
