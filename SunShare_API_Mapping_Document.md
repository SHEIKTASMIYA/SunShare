# SunShare – Frontend & Spring Boot API Endpoint Mapping Document

**Backend:** `sunshare/` (`http://localhost:8080`, Spring Boot 4.2.0 + Spring JDBC + MySQL `sunshare_db`)  
**Frontend:** `frontend/` (`http://localhost:5173`, React + Vite + Axios)  
**MongoDB Status:** Not configured or used in `sunshare/pom.xml` or `application.properties`; MySQL `sunshare_db` is the sole datastore.

---

## 1. Existing Backend Controllers & Endpoints

| Frontend Page | Backend Endpoint | HTTP Method | Request Fields / Params | Response Fields |
|---|---|---|---|---|
| LoginPage | `/api/auth/login` *(added — missing in original backend)* | `POST` | `{ email, password }` | `{ userId, fullName, email, phoneNumber, role, accountStatus }` |
| RegisterPage | `/api/auth/register` *(added — wraps `UserService.addUser` & returns created `User`)* | `POST` | `{ fullName, email, passwordHash, phoneNumber, role }` | `{ userId, fullName, email, phoneNumber, role, accountStatus }` |
| RegisterPage / CommunityManagement | `/api/community-members` | `POST` | `{ communityId, userId, membershipStatus }` | String message (`"User joined community successfully"`) |
| ProfilePage | `/api/users/{id}` | `GET` | Path `id` | `{ userId, fullName, email, phoneNumber, role, accountStatus }` |
| ProfilePage | `/api/users/{id}` | `PUT` | `{ fullName, email, phoneNumber, role }` | String message (`"User updated successfully"`) |
| ProfilePage | `/api/users/{id}/password` *(added)* | `PUT` | `{ currentPassword, newPassword }` | String message |
| UserManagement | `/api/users` | `GET` | — | `[{ userId, fullName, email, phoneNumber, role, accountStatus }]` |
| UserManagement | `/api/users/{id}/status` *(added)* | `PUT` | Query `status=ACTIVE\|INACTIVE` | String message |
| CommunityManagement | `/api/communities` | `GET` | — | `[{ communityId, communityName, description, address, city, state, postalCode, coordinatorId, createdAt }]` |
| CommunityManagement | `/api/communities` | `POST` | `{ communityName, description, address, city, state, postalCode, coordinatorId }` | String message |
| CommunityManagement | `/api/communities/{id}` | `PUT` | `{ communityName, description, address, city, state, postalCode, coordinatorId }` | String message |
| CommunityManagement | `/api/community-members` | `GET` | — | `[{ membershipId, communityId, userId, membershipStatus, joinedAt }]` |
| CommunityManagement | `/api/community-members/community/{communityId}` | `GET` | Path `communityId` | `[{ membershipId, communityId, userId, membershipStatus, joinedAt }]` |
| CommunityManagement / AuthContext | `/api/community-members/user/{userId}` | `GET` | Path `userId` | `[{ membershipId, communityId, userId, membershipStatus, joinedAt }]` |
| CommunityManagement | `/api/community-members/{id}/status` | `PUT` | Query `status=ACTIVE\|INACTIVE` | String message |
| MyInstallations / InstallationManagement | `/api/installations` | `GET` | — | `[{ installationId, userId, communityId, installationName, installationType, capacityKw, location, commissioningDate, installationStatus }]` |
| MyInstallations / ProsumerDashboard | `/api/installations/user/{userId}` | `GET` | Path `userId` | `Installation[]` |
| AddInstallation | `/api/installations` | `POST` | `{ userId, communityId, installationName, installationType, capacityKw, location, commissioningDate }` | String message |
| MyInstallations / InstallationManagement | `/api/installations/{id}` | `PUT` | `{ userId, communityId, installationName, installationType, capacityKw, location, commissioningDate, installationStatus }` | String message |
| MyInstallations | `/api/installations/{id}` | `DELETE` | Path `id` | String message |
| SubmitEnergyReading / SubmitConsumption | `/api/readings` | `POST` | `{ userId, installationId, communityId, readingSource, periodStart, periodEnd, generationKwh, consumptionKwh, gridImportKwh, gridExportKwh, selfConsumptionKwh }` | String message |
| MyReadingsPage / ProsumerDashboard / MemberDashboard | `/api/readings/user/{userId}` | `GET` | Path `userId` | `[{ readingId, userId, installationId, communityId, readingSource, periodStart, periodEnd, generationKwh, consumptionKwh, gridImportKwh, gridExportKwh, selfConsumptionKwh, status }]` |
| PendingReadings / CoordinatorDashboard | `/api/readings/pending` | `GET` | — | `EnergyReading[]` |
| PendingReadings | `/api/reading-reviews` | `POST` | `{ readingId, coordinatorId, reviewStatus, reviewComments }` | String message (transactionally updates `energy_readings.status`) |
| ReadingReviewHistory / MyReadingsPage | `/api/reading-reviews` | `GET` | — | `[{ reviewId, readingId, coordinatorId, reviewStatus, reviewComments, reviewedAt }]` |
| EnergyOffers / CoordinatorOffers / AvailableOffers | `/api/offers` | `GET` | — | `[{ offerId, userId, installationId, communityId, readingId, offeredKwh, pricePerKwh, availableFrom, availableUntil, status, createdAt, updatedAt }]` |
| AvailableOffers | `/api/offers/community/{communityId}` | `GET` | Path `communityId` | `EnergyOffer[]` (`status = 'AVAILABLE'`) |
| EnergyOffers | `/api/offers/user/{userId}` | `GET` | Path `userId` | `EnergyOffer[]` |
| EnergyOffers | `/api/offers` | `POST` | `{ userId, installationId, communityId, readingId, offeredKwh, pricePerKwh, availableFrom, availableUntil }` | String message |
| EnergyOffers / CoordinatorOffers | `/api/offers/{id}/status` | `PUT` | Query `status=AVAILABLE\|RESERVED\|COMPLETED\|CANCELLED` | String message |
| EnergyRequests / CoordinatorRequests | `/api/requests` | `GET` | — | `[{ requestId, userId, communityId, requestedKwh, pricePerKwh, requestDate, requiredUntil, status, createdAt, updatedAt }]` |
| EnergyRequests | `/api/requests/user/{userId}` | `GET` | Path `userId` | `EnergyRequest[]` |
| EnergyRequests | `/api/requests` | `POST` | `{ userId, communityId, requestedKwh, pricePerKwh, requestDate, requiredUntil }` | String message |
| EnergyRequests / CoordinatorRequests | `/api/requests/{id}/status` | `PUT` | Query `status=PENDING\|APPROVED\|REJECTED\|ALLOCATED\|CANCELLED` | String message |
| EnergyAllocations / CoordinatorDashboard | `/api/allocations` | `GET` | — | `[{ allocationId, offerId, requestId, allocatedKwh, pricePerKwh, status, allocatedAt, updatedAt }]` |
| EnergyAllocations | `/api/allocations` | `POST` | `{ offerId, requestId, allocatedKwh }` | String message |
| EnergyAllocations | `/api/allocations/{id}/status` | `PUT` | Query `status=CONFIRMED\|COMPLETED\|CANCELLED` | String message |
| CommunityBoard | `/api/community-posts` | `GET` | — | `[{ postId, communityId, createdBy, title, description, initiativeType, postStatus, createdAt, updatedAt }]` |
| CommunityBoard | `/api/community-posts` | `POST` | `{ communityId, createdBy, title, description, initiativeType, postStatus: "PENDING" }` | String message |
| CommunityBoard (Moderation) | `/api/community-posts/{id}/status` | `PUT` | Query `status=PENDING\|PUBLISHED\|REJECTED\|CLOSED` | String message |
| CommunityBoard (Moderation) | `/api/community-posts/{id}` | `DELETE` | Path `id` | String message |
| CommunityBoard | `/api/initiative-participants` | `GET` | — | `[{ participationId, postId, userId, participationStatus, joinedAt }]` |
| CommunityBoard | `/api/initiative-participants` | `POST` | `{ postId, userId, participationStatus: "INTERESTED" }` | String message |
| CommunityBoard | `/api/initiative-participants/{id}/status` | `PUT` | Query `status=INTERESTED\|WITHDRAWN` | String message |
| EnvironmentalAnalytics | `/api/emission-factors` | `GET` | — | `[{ factorId, region, factorValue, unit, sourceName, effectiveFrom, effectiveTo, createdAt }]` |
| EnvironmentalAnalytics | `/api/emission-factors` | `POST` | `{ region, factorValue, unit, sourceName, effectiveFrom, effectiveTo }` | String message |
| NotificationsPage / NotificationDropdown | `/api/notifications/user/{userId}` | `GET` | Path `userId` | `[{ notificationId, userId, title, message, notificationType, isRead, createdAt }]` |
| NotificationsPage / NotificationDropdown | `/api/notifications/{id}/status` | `PUT` | Query `status=READ\|UNREAD` | String message |
| Dashboards / Analytics | `/api/analytics/community/{communityId}` | `GET` | Path `communityId` | `{ total_readings, total_generation, total_consumption, total_surplus, total_grid_import, total_grid_export }` |
| Dashboards / Analytics | `/api/analytics/user/{userId}` | `GET` | Path `userId` | `{ user_id, full_name, total_generation, total_consumption, total_grid_import, total_grid_export, approved_readings }` |
| Dashboards / Analytics | `/api/analytics/monthly/{communityId}` | `GET` | Path `communityId` | `[{ month, total_generation, total_consumption, total_grid_import, total_grid_export }]` |
| EnvironmentalAnalytics | `/api/analytics/environmental/{communityId}` | `GET` | Path `communityId` | `{ total_renewable_generation, estimated_co2_avoided_kg }` |
| CoordinatorDashboard | `/api/analytics/dashboard/{communityId}` | `GET` | Path `communityId` | `{ total_members, active_installations, pending_readings, pending_posts }` |
| ProsumerDashboard / EnergyOffers | `/api/surplus/user/{userId}` | `GET` | Path `userId` | `{ userId, communityId, generatedKwh, consumedKwh, surplusKwh }` |

---

## 2. Backend Gaps Identified & Targeted Additions

1. **Missing Authentication Endpoints:** `UserController` had no `/api/auth/login` or returning `/api/auth/register` endpoint, and `UserDAO` did not expose a password-lookup query for BCrypt verification (`UserService` already imported `BCryptPasswordEncoder`).
2. **Missing User Status & Password Update Endpoints:** `UserDAO.updateUser` did not update `account_status`, preventing Coordinator Activate/Deactivate from persisting in MySQL.
3. **CORS Methods:** `CorsConfig.java` allowed `GET, POST, PUT, DELETE, OPTIONS` for `http://localhost:5173`; adding `PATCH` ensures full REST compatibility.
4. **Clean Error Responses:** Added `@RestControllerAdvice` (`GlobalExceptionHandler.java`) so SQL constraint errors (`DataIntegrityViolationException` -> `409 Conflict` / `400 Bad Request`) return clean messages instead of raw Java stack traces.
5. **No JWT in Backend:** `pom.xml` only includes `spring-security-crypto` (not `spring-boot-starter-security` or `jjwt`), so frontend uses authenticated user session state verified against `/api/auth/login` and revalidated via `GET /api/users/{id}`.
