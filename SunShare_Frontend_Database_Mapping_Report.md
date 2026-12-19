# SunShare – Complete Frontend and Database Field Mapping Audit

**Project:** SunShare – Community Renewable Energy Exchange  
**Audited Frontend Directory:** `frontend/` (`frontend/src/`)  
**Target Database Schema:** `sunshare_db` (MySQL – 13 Tables)  
**Audit Scope:** Analysis-only inventory, field extraction, constraint comparison, dependency mapping, and integration readiness assessment. No frontend files or database schemas were modified.

---

## PART 1 – FRONTEND PAGE INVENTORY

Inspection of `frontend/src/App.jsx` and `frontend/src/pages/` confirms **26 unique React page components** mapped across **34 routed views** for Public Auth and the three user roles (`PROSUMER`, `MEMBER`, `COORDINATOR`). Several shared components (`MyReadingsPage`, `CommunityOpportunities`, `CommunityBoard`, `NotificationsPage`, `ProfilePage`) are reused across roles with role-aware actions and sidebar layouts.

### PUBLIC / AUTHENTICATION

#### 1. Login Page (`frontend/src/pages/auth/LoginPage.jsx`)
- **Route:** `/login`
- **User Role:** Public (Unauthenticated)
- **Purpose:** Authenticates existing users, persists remembered email, provides password recovery modal, and offers 1-click demo role logins.
- **Features Available:** Email/password validation, show/hide password toggle, Remember Me local storage persistence, Forgot Password modal, Demo role quick-login (`prosumer@sunshare.org`, `member@sunshare.org`, `coordinator@sunshare.org`), redirect to role home route.
- **Buttons & Actions:** `Sign In` (submit), eye icon toggle, `Forgot password?` (opens modal), `Prosumer` / `Member` / `Coordinator` demo buttons, `Create an account` link (`/register`), `Send Reset Link` / `Cancel` / `Done` inside modal.
- **Forms Available:** Login Form; Reset Password Modal Form.
- **Input Fields:** `email`, `password`, `rememberMe`; `resetEmail`.
- **Displayed Data:** SunShare branding, showcase KPI highlights (`60.3 MWh`, `42.8 t`, `83+`), authentication error alerts, demo credentials hint.

#### 2. Registration Page (`frontend/src/pages/auth/RegisterPage.jsx`)
- **Route:** `/register`
- **User Role:** Public (Unauthenticated)
- **Purpose:** Registers a new user account with contact, address, and role selection (`PROSUMER`, `MEMBER`, `COORDINATOR`).
- **Features Available:** Client-side validation (`validateRegistrationForm`), mock user persistence, automatic login and role-based redirection.
- **Buttons & Actions:** `Create SunShare Account` (submit), `Sign in` link (`/login`).
- **Forms Available:** Registration Form.
- **Input Fields:** `fullName`, `email`, `phone`, `role`, `password`, `confirmPassword`, `address`, `city`, `state`, `pincode`.
- **Displayed Data:** Validation errors, submission errors.

---

### PROSUMER (`frontend/src/layouts/ProsumerLayout.jsx`)

#### 3. Prosumer Dashboard (`frontend/src/pages/prosumer/ProsumerDashboard.jsx`)
- **Route:** `/prosumer/dashboard`
- **User Role:** `PROSUMER`
- **Purpose:** High-level overview of solar generation, household load, estimated potential surplus, installations, reading statuses, and community opportunities.
- **Features Available:** 6 summary `StatCard`s, 4 Recharts visualizations (Monthly Solar Generation bar chart, Monthly Household Consumption line chart, Generation vs Consumption grouped bar chart, Energy History & Estimated Surplus area chart), installation list, reading approval breakdown, recent readings, potential opportunities, CO₂ offset insight.
- **Buttons & Actions:** `Add Installation` (`/prosumer/installations/new`), `Submit Energy Reading` (`/prosumer/submit-reading`), `Manage` (`/prosumer/installations`), `View All` (`/prosumer/readings`), `Explore` (`/prosumer/opportunities`).
- **Forms Available:** None.
- **Input Fields:** None.
- **Displayed Data:** `totalGeneration`, `totalConsumption`, `estimatedSurplus` (calculated), `myInstallations` count & total kW, `pendingCount`, `approvedCount`, `rejectedCount`, `PROSUMER_MONTHLY_HISTORY`, `myReadings.slice(0, 3)`, `myOpportunities.slice(0, 2)`, estimated CO₂ offset (`estimateCo2AvoidedKg`).

#### 4. My Installations (`frontend/src/pages/prosumer/MyInstallations.jsx`)
- **Route:** `/prosumer/installations`
- **User Role:** `PROSUMER`
- **Purpose:** View, search, filter, inspect, edit, activate/deactivate, and delete the prosumer's registered solar installations.
- **Features Available:** Search by name/ID/city, filter by installation type and status, Details modal, Edit Installation modal, Delete confirmation dialog.
- **Buttons & Actions:** `Add Installation`, `Details` (modal), `Edit` (modal), `Activate`/`Deactivate`, Delete trash button (confirmation dialog), `Save Changes`, `Cancel`, `Close`, `Delete Installation`.
- **Forms Available:** Search/Filter Toolbar; Edit Installation Modal Form.
- **Input Fields:** Toolbar (`search`, `typeFilter`, `statusFilter`); Edit Modal (`name`, `type`, `capacityKw`, `status`, `address`, `city`, `state`, `pincode`, `installationDate`, `description`).
- **Displayed Data:** Installation cards (`id`, `type`, `name`, `status`, `capacityKw`, `installationDate`, `address`, `city`, `state`, `pincode`, `description`).

#### 5. Add Installation (`frontend/src/pages/prosumer/AddInstallation.jsx`)
- **Route:** `/prosumer/installations/new`
- **User Role:** `PROSUMER`
- **Purpose:** Registers a new solar PV installation under the logged-in prosumer.
- **Features Available:** Form validation (`validateInstallationForm`), pre-populated user address defaults, redirect to `/prosumer/installations`.
- **Buttons & Actions:** `Back to Installations`, `Cancel`, `Save Installation`.
- **Forms Available:** Register Solar Installation Form.
- **Input Fields:** `name`, `type`, `capacityKw`, `installationDate`, `address`, `city`, `state`, `pincode`, `description`.
- **Displayed Data:** Validation errors, toast notification on creation.

#### 6. Submit Energy Reading (`frontend/src/pages/prosumer/SubmitEnergyReading.jsx`)
- **Route:** `/prosumer/submit-reading`
- **User Role:** `PROSUMER`
- **Purpose:** Submits monthly solar generation and optional household consumption/grid metrics for an active installation.
- **Features Available:** Installation selector, numeric validation, optional supporting file attachment (captures filename only in demo), automated validation alert flags on submission, inline confirmation banner.
- **Buttons & Actions:** `Submit Energy Reading`, `Cancel`, `View My Readings`, `Submit Another Reading`.
- **Forms Available:** Submit Prosumer Energy Reading Form.
- **Input Fields:** `installationId`, `month`, `year`, `generationKwh`, `consumptionKwh`, `gridImportKwh`, `gridExportKwh`, `source`, `evidence` (`evidenceName`).
- **Displayed Data:** Active user installations dropdown, submission success banner (`id`, `generationKwh`, `month`, `year`, `Pending` status).

#### 7. My Readings (`frontend/src/pages/common/MyReadingsPage.jsx`)
- **Route:** `/prosumer/readings`
- **User Role:** `PROSUMER` (shared component)
- **Purpose:** Paginated table of the user's submitted energy readings with status badges, filters, detail view, and coordinator rejection remarks.
- **Features Available:** Search by ID/asset/period, filter by month and status, pagination (6/page), View Details modal.
- **Buttons & Actions:** `Submit Energy Reading`, `View` (modal), pagination buttons, `Close`.
- **Forms Available:** Search/Filter Toolbar.
- **Input Fields:** `search`, `monthFilter`, `statusFilter`.
- **Displayed Data:** `id`, `month`, `year`, `assetName`, `generationKwh`, `consumptionKwh`, `submissionDate`, `status`, and in modal: `source`, `gridImportKwh`, `gridExportKwh`, `evidenceName`, `rejectionRemarks`, `reviewedBy`, `reviewedDate`.

#### 8. Energy Analytics (`frontend/src/pages/prosumer/EnergyAnalytics.jsx`)
- **Route:** `/prosumer/analytics`
- **User Role:** `PROSUMER`
- **Purpose:** Visualizes period-filtered solar generation, household load, estimated potential surplus, and estimated CO₂ emissions avoided.
- **Features Available:** Timeframe dropdown (`Last 3 Months`, `Last 6 Months`, `Current Year`), 4 KPI cards, 3 Recharts charts (Bar, Area, Line).
- **Buttons & Actions:** Timeframe selector.
- **Forms Available:** Filter control only.
- **Input Fields:** `period`.
- **Displayed Data:** Aggregated `totalGen`, `totalCons`, `totalSurplus`, `selfSufficiency` %, `estimateCo2AvoidedKg(totalGen)`, `PROSUMER_MONTHLY_HISTORY`.

#### 9. Community Opportunities (`frontend/src/pages/common/CommunityOpportunities.jsx`)
- **Route:** `/prosumer/opportunities`
- **User Role:** `PROSUMER` (shared component)
- **Purpose:** Displays estimated solar surplus-to-demand matches, allows viewing interested members, and expressing interest.
- **Features Available:** Search and status filter, match score progress bar, View Opportunity details modal, Express Interest modal, coordination disclaimer banner.
- **Buttons & Actions:** `View Opportunity`, `Express Interest` (disabled once recorded), `Confirm Interest`, `Cancel`, `Close`.
- **Forms Available:** Search/Filter Toolbar; Express Interest Modal Form.
- **Input Fields:** `search`, `statusFilter`, `interestNote`.
- **Displayed Data:** `id`, `period`, `title`, `status`, `matchPercentage`, `prosumerName`, `installationName`, `facilityName`, `estimatedAvailableKwh`, `estimatedRequiredKwh`, `location`, `distanceKm`, `notes`, `interestedMembers[]`.

#### 10. Notifications (`frontend/src/pages/common/NotificationsPage.jsx`)
- **Route:** `/prosumer/notifications`
- **User Role:** `PROSUMER` (shared component)
- **Purpose:** Displays role-targeted notification history with read/unread filtering and mark-as-read controls.
- **Features Available:** Filter (`All Notifications`, `Unread`, `Read`), single mark-as-read, mark-all-as-read.
- **Buttons & Actions:** `Mark all as read`, `Mark as read`, filter dropdown.
- **Forms Available:** Filter control only.
- **Input Fields:** `filter`.
- **Displayed Data:** `id`, `title`, `message`, `type`, `createdAt`, `read`, unread count.

#### 11. My Profile (`frontend/src/pages/common/ProfilePage.jsx`)
- **Route:** `/prosumer/profile`
- **User Role:** `PROSUMER` (shared component)
- **Purpose:** Allows viewing and updating personal contact info, address, avatar image, and password.
- **Features Available:** Avatar file-to-DataURL upload, Edit Personal Details form, Change Password form.
- **Buttons & Actions:** Camera icon upload, `Save Profile`, `Update Password`.
- **Forms Available:** Edit Personal Details Form; Change Password Form; Avatar Upload input.
- **Input Fields:** `fullName`, `email` (disabled), `phone`, `address`, `city`, `state`, `pincode`, `currentPassword`, `newPassword`, `confirmPassword`, `avatar-upload`.
- **Displayed Data:** User profile card (`fullName`, `role`, `email`, `phone`, `address`, `city`, `state`, `pincode`, `avatarUrl`).

---

### COMMUNITY MEMBER (`frontend/src/layouts/MemberLayout.jsx`)

#### 12. Member Dashboard (`frontend/src/pages/member/MemberDashboard.jsx`)
- **Route:** `/member/dashboard`
- **User Role:** `MEMBER`
- **Purpose:** Overview of member electricity consumption, meter registration status, recent readings, community solar trends, opportunities, and initiatives.
- **Features Available:** 5 summary `StatCard`s, 3 Recharts charts (Monthly Consumption bar, Consumption History line, Community Generation Trends area), registered meter list, recent readings, community insights, opportunities preview, approved initiatives preview.
- **Buttons & Actions:** `Register Meter`, `Submit Consumption`, `View Meter`, `All Readings`, `View All` (opportunities), `Board`.
- **Forms Available:** None.
- **Input Fields:** None.
- **Displayed Data:** `totalConsumption`, `monthlyConsumption`, `pendingCount`, `approvedCount`, `communityRenewable`, `myMeters`, `myReadings`, `opportunities`, `posts` (approved).

#### 13. My Meter (`frontend/src/pages/member/MyMeter.jsx`)
- **Route:** `/member/meter`
- **User Role:** `MEMBER`
- **Purpose:** Manage registered utility electricity meters (view, edit, activate/deactivate, navigate to log reading).
- **Features Available:** Meter cards, Edit Electricity Meter modal, status toggle.
- **Buttons & Actions:** `Register Meter`, `Edit`, `Activate`/`Deactivate`, `Log Reading`, `Save Changes`, `Cancel`.
- **Forms Available:** Edit Electricity Meter Modal Form.
- **Input Fields:** `meterName`, `meterNumber`, `meterType`, `address`.
- **Displayed Data:** `id`, `meterNumber`, `meterName`, `status`, `meterType`, `facilityType`, `avgMonthlyKwh`, `registeredDate`, `address`, `city`, `state`, `pincode`.

#### 14. Register Meter (`frontend/src/pages/member/RegisterMeter.jsx`)
- **Route:** `/member/register-meter`
- **User Role:** `MEMBER`
- **Purpose:** Registers a household or facility electricity meter for the member.
- **Features Available:** Required field validation, pre-filled user address defaults, redirect to `/member/meter`.
- **Buttons & Actions:** `Back to My Meter`, `Cancel`, `Register Meter`.
- **Forms Available:** Register Electricity Meter Form.
- **Input Fields:** `meterName`, `meterNumber`, `meterType`, `facilityType`, `avgMonthlyKwh`, `address`, `city`, `state`, `pincode`.
- **Displayed Data:** Validation error messages.

#### 15. Submit Consumption (`frontend/src/pages/member/SubmitConsumption.jsx`)
- **Route:** `/member/submit-consumption`
- **User Role:** `MEMBER`
- **Purpose:** Submits monthly electricity consumption (kWh) for an active member meter.
- **Features Available:** Meter selector, positive consumption validation, optional evidence upload, confirmation banner.
- **Buttons & Actions:** `Submit Consumption`, `Cancel`, `View My Readings`, `Log Another`.
- **Forms Available:** Submit Consumption Reading Form.
- **Input Fields:** `meterId`, `month`, `year`, `consumptionKwh`, `source`, `evidence` (`evidenceName`).
- **Displayed Data:** Active member meters dropdown, confirmation banner.

#### 16. My Readings (`frontend/src/pages/common/MyReadingsPage.jsx`)
- **Route:** `/member/readings`
- **User Role:** `MEMBER` (shared component — same structure as Item 7, CTA routes to `/member/submit-consumption`).

#### 17. Consumption Analytics (`frontend/src/pages/member/ConsumptionAnalytics.jsx`)
- **Route:** `/member/analytics`
- **User Role:** `MEMBER`
- **Purpose:** Compares member electricity consumption across 3- or 6-month windows against community solar availability.
- **Features Available:** Timeframe selector (`Last 3 Months`, `Last 6 Months`), 3 KPI cards, 2 Recharts charts.
- **Buttons & Actions:** Period dropdown.
- **Forms Available:** Filter control only.
- **Input Fields:** `period`.
- **Displayed Data:** `totalConsumption`, `avgConsumption`, `communityPool`, `MEMBER_MONTHLY_HISTORY`.

#### 18. Community Opportunities (`frontend/src/pages/common/CommunityOpportunities.jsx`)
- **Route:** `/member/opportunities`
- **User Role:** `MEMBER` (shared component — same structure as Item 9).

#### 19. Community Board (`frontend/src/pages/common/CommunityBoard.jsx`)
- **Route:** `/member/community-board`
- **User Role:** `MEMBER` (shared component)
- **Purpose:** Browse neighborhood energy initiatives, create new initiative posts (queued as `Pending` for coordinator moderation), and express/toggle interest.
- **Features Available:** Search, category filter, View Post modal, Create Post modal, Express Interest toggle button.
- **Buttons & Actions:** `Create Post`, `View`, `Express Interest`/`Interested`, `Publish Initiative`, `Cancel`, `Close`.
- **Forms Available:** Search/Filter Toolbar; Create Community Initiative Post Modal Form.
- **Input Fields:** Toolbar (`search`, `categoryFilter`); Create Modal (`title`, `category`, `location`, `description`).
- **Displayed Data:** `id`, `title`, `description`, `category`, `status`, `location`, `authorName`, `createdAt`, `interestedUserIds.length`.

#### 20. Notifications (`frontend/src/pages/common/NotificationsPage.jsx`)
- **Route:** `/member/notifications`
- **User Role:** `MEMBER` (shared component — same as Item 10).

#### 21. My Profile (`frontend/src/pages/common/ProfilePage.jsx`)
- **Route:** `/member/profile`
- **User Role:** `MEMBER` (shared component — same as Item 11).

---

### COOPERATIVE COORDINATOR (`frontend/src/layouts/CoordinatorLayout.jsx`)

#### 22. Coordinator Dashboard (`frontend/src/pages/coordinator/CoordinatorDashboard.jsx`)
- **Route:** `/coordinator/dashboard`
- **User Role:** `COORDINATOR`
- **Purpose:** Platform-wide operational control center covering users, installations, reading approvals, data quality alerts, opportunities, and activity logs.
- **Features Available:** 6 summary `StatCard`s, 4 Recharts charts (Community Generation Trends area, Community Consumption Trends bar, Monthly Participation line, Reading Approval Statistics pie), Pending Reading Approvals preview, Data Quality Alerts, Recent User Registrations, Opportunity Overview, Recent Community Activities.
- **Buttons & Actions:** `Generate Reports`, `Review Pending (N)`, `Manage Queue`, `Users`, `Manage` (opportunities), `Logs`.
- **Forms Available:** None.
- **Input Fields:** None.
- **Displayed Data:** User counts, installation counts/total kW, `totalApprovedGen`, `totalCommunityConsumption`, `pendingReadings.length`, `activeOpportunities.length`, `MONTHLY_ENERGY_SERIES`, `dataQualityAlerts`, `activityLogs`.

#### 23. User Management (`frontend/src/pages/coordinator/UserManagement.jsx`)
- **Route:** `/coordinator/users`
- **User Role:** `COORDINATOR`
- **Purpose:** Manage registered platform users, view profile details, and activate/deactivate accounts.
- **Features Available:** Search by name/email/city, filter by role and status, User Profile modal, Activate/Deactivate toggle (guards against self-deactivation).
- **Buttons & Actions:** `View` (modal), `Activate` / `Deactivate`, `Close`.
- **Forms Available:** Search/Filter Toolbar.
- **Input Fields:** `search`, `roleFilter`, `statusFilter`.
- **Displayed Data:** `id`, `fullName`, `email`, `role`, `city`, `state`, `joinedDate`, `status`, and in modal: `phone`, `address`, `pincode`.

#### 24. Installation Management (`frontend/src/pages/coordinator/InstallationManagement.jsx`)
- **Route:** `/coordinator/installations`
- **User Role:** `COORDINATOR`
- **Purpose:** Oversee all solar installations across all prosumers, inspect details, and toggle `Active`/`Inactive` status.
- **Features Available:** Search by installation/owner/city, filter by status, View Details modal, Activate/Deactivate toggle.
- **Buttons & Actions:** `View` (modal), `Activate` / `Deactivate`, `Close`.
- **Forms Available:** Search/Filter Toolbar.
- **Input Fields:** `search`, `statusFilter`.
- **Displayed Data:** `id`, `name`, `type`, `ownerName`, `capacityKw`, `city`, `state`, `installationDate`, `status`, `address`, `pincode`, `description`.

#### 25. Pending Readings (`frontend/src/pages/coordinator/PendingReadings.jsx`)
- **Route:** `/coordinator/pending-readings`
- **User Role:** `COORDINATOR`
- **Purpose:** Review pending prosumer and member readings, inspect automated validation alerts, and approve or reject with required remarks.
- **Features Available:** Search, role filter, Inspect Reading modal, Approve Confirmation Dialog, Reject Reading Modal (enforces min 8-char reason).
- **Buttons & Actions:** View eye icon, `Approve`, `Reject`, `Approve Reading`, `Confirm Rejection`, `Cancel`.
- **Forms Available:** Search/Filter Toolbar; Reject Reading Modal Form.
- **Input Fields:** Toolbar (`search`, `roleFilter`); Reject Modal (`rejectionReason`).
- **Displayed Data:** `id`, `userName`, `userRole`, `assetName`, `month`, `year`, `generationKwh`, `consumptionKwh`, `submissionDate`, `validationAlerts[]`, `source`, `evidenceName`.

#### 26. Reading Review History (`frontend/src/pages/coordinator/ReadingReviewHistory.jsx`)
- **Route:** `/coordinator/review-history`
- **User Role:** `COORDINATOR`
- **Purpose:** Audit trail of all `Approved` and `Rejected` readings with reviewer metadata and rejection remarks.
- **Features Available:** Search, decision filter (`Approved`, `Rejected`), pagination (7/page), Review Record modal.
- **Buttons & Actions:** `View`, pagination buttons, `Close`.
- **Forms Available:** Search/Filter Toolbar.
- **Input Fields:** `search`, `statusFilter`.
- **Displayed Data:** `id`, `userName`, `userRole`, `assetName`, `month`, `year`, `generationKwh`, `consumptionKwh`, `status`, `reviewedBy`, `reviewedDate`, `rejectionRemarks`.

#### 27. Community Analytics (`frontend/src/pages/coordinator/CommunityAnalytics.jsx`)
- **Route:** `/coordinator/analytics`
- **User Role:** `COORDINATOR`
- **Purpose:** Cooperative-wide analytics with timeframe filtering (`Current Month`, `Last 3 Months`, `Last 6 Months`, `Current Year`).
- **Features Available:** Timeframe selector, 6 KPI cards, 4 Recharts charts (Generation vs Consumption, Monthly Energy Generation, Monthly Energy Consumption, Community Participation).
- **Buttons & Actions:** Timeframe selector.
- **Forms Available:** Filter control only.
- **Input Fields:** `timeframe`.
- **Displayed Data:** `totalGen`, `totalCons`, `installations.length`, `activeProsumers`, `participatingMembers`, `approvedCount`, `MONTHLY_ENERGY_SERIES`.

#### 28. Opportunity Management (`frontend/src/pages/common/CommunityOpportunities.jsx`)
- **Route:** `/coordinator/opportunities`
- **User Role:** `COORDINATOR` (shared component with coordinator controls)
- **Purpose:** Review identified surplus-to-demand opportunities, update statuses/notes, inspect interested members, and create new opportunity matches.
- **Features Available:** Coordinator Review modal, Create Estimated Energy Opportunity modal, View Opportunity modal, search/status filter.
- **Buttons & Actions:** `Create Opportunity Match`, `View Opportunity`, `Coordinator Review`, `Update Opportunity`, `Publish Opportunity`, `Cancel`, `Close`.
- **Forms Available:** Search/Filter Toolbar; Coordinator Review Modal Form; Create Opportunity Modal Form.
- **Input Fields:** Toolbar (`search`, `statusFilter`); Review Modal (`reviewStatus`, `reviewNotes`); Create Modal (`title`, `prosumerName`, `facilityName`, `estimatedAvailableKwh`, `estimatedRequiredKwh`, `location`, `distanceKm`, `matchPercentage`, `period`, `notes`).
- **Displayed Data:** Same opportunity cards & detail modal as Item 9.

#### 29. Community Post Moderation (`frontend/src/pages/common/CommunityBoard.jsx`)
- **Route:** `/coordinator/moderation`
- **User Role:** `COORDINATOR` (`moderationMode = true`)
- **Purpose:** Moderate all community posts (Pending, Approved, Rejected), create coordinator announcements, or delete posts.
- **Features Available:** Search, category filter, status filter (`Pending`, `Approved`, `Rejected`), Approve/Reject/Delete buttons, Create Post modal, View modal.
- **Buttons & Actions:** `Create Post`, `View`, `Approve`, `Reject`, Delete trash button, `Publish Initiative`, `Cancel`, `Close`.
- **Forms Available:** Search/Filter Toolbar; Create Post Modal Form.
- **Input Fields:** Toolbar (`search`, `categoryFilter`, `statusFilter`); Create Modal (`title`, `category`, `location`, `description`).
- **Displayed Data:** All `posts` regardless of status.

#### 30. Environmental Analytics (`frontend/src/pages/coordinator/EnvironmentalAnalytics.jsx`)
- **Route:** `/coordinator/environmental`
- **User Role:** `COORDINATOR`
- **Purpose:** Displays estimated CO₂ emissions avoided, renewable energy contribution, equivalent tree-years, and sustainability index.
- **Features Available:** Estimation disclosure banner, 4 KPI cards, 2 Recharts charts (Monthly Estimated CO₂ Avoided area chart, Monthly Renewable Offset Ratio bar chart).
- **Buttons & Actions:** None.
- **Forms Available:** None.
- **Input Fields:** None.
- **Displayed Data:** `totalCo2Tonnes`, `totalCo2Kg`, `totalAnnualGen`, `equivTrees`, hardcoded sustainability score (`92 / 100`), hardcoded factor `0.71 kg CO₂/kWh` from `estimateCo2AvoidedKg()`.

#### 31. Reports (`frontend/src/pages/coordinator/ReportsPage.jsx`)
- **Route:** `/coordinator/reports`
- **User Role:** `COORDINATOR`
- **Purpose:** Generates 6 cooperative report previews across selectable periods and exports them as CSV or PDF (`jspdf` + `jspdf-autotable`).
- **Features Available:** Report type selector (6 types), period selector (4 periods), preview table with summary badges, CSV download, PDF download.
- **Buttons & Actions:** `Generate Report`, `Download CSV`, `Download PDF`.
- **Forms Available:** Generate Report Form.
- **Input Fields:** `reportType`, `period`.
- **Displayed Data:** Dynamic table preview (`headers`, `rows`, `summary` badges), `generatedAt` timestamp.

#### 32. Activity Logs (`frontend/src/pages/coordinator/ActivityLogs.jsx`)
- **Route:** `/coordinator/activity-logs`
- **User Role:** `COORDINATOR`
- **Purpose:** Chronological audit log of user and coordinator actions across the platform.
- **Features Available:** Search by actor/action/target, filter by category.
- **Buttons & Actions:** None (filter controls only).
- **Forms Available:** Search/Filter Toolbar.
- **Input Fields:** `search`, `categoryFilter`.
- **Displayed Data:** `id`, `timestamp`, `actor`, `role`, `action`, `target`, `category`.

#### 33. Notifications (`frontend/src/pages/common/NotificationsPage.jsx`)
- **Route:** `/coordinator/notifications`
- **User Role:** `COORDINATOR` (shared component — same as Item 10).

#### 34. My Profile (`frontend/src/pages/common/ProfilePage.jsx`)
- **Route:** `/coordinator/profile`
- **User Role:** `COORDINATOR` (shared component — same as Item 11).

---

## PART 2 – COMPLETE INPUT FIELD EXTRACTION

The application contains **18 distinct forms** totaling **92 form input fields** (including modals and file upload controls), plus **17 search/filter/timeframe toolbar inputs**.

### A. Form Input Fields (92 Fields across 18 Forms)

| # | Role | Page Name | Form Name | Field Label | Variable / State | Input Type | Req / Opt | Dropdown Options | Populated | Submitted to Backend |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Public | LoginPage | Login Form | Email Address | `email` | email | Required | — | Manual (or `localStorage` if remembered) | Yes |
| 2 | Public | LoginPage | Login Form | Password | `password` | password | Required | — | Manual | Yes |
| 3 | Public | LoginPage | Login Form | Remember me | `rememberMe` | checkbox | Optional | — | Manual (`localStorage`) | No (client-only) |
| 4 | Public | LoginPage | Reset Password Modal | Registered Email | `resetEmail` | email | Required | — | Auto-prefilled from `email` / Manual | Yes |
| 5 | Public | RegisterPage | Registration Form | Full Name | `values.fullName` | text | Required | — | Manual | Yes |
| 6 | Public | RegisterPage | Registration Form | Email Address | `values.email` | email | Required | — | Manual | Yes |
| 7 | Public | RegisterPage | Registration Form | Phone Number | `values.phone` | text | Required | — | Manual | Yes |
| 8 | Public | RegisterPage | Registration Form | Role Selection | `values.role` | dropdown | Required | `PROSUMER`, `MEMBER`, `COORDINATOR` | Auto-default `PROSUMER` / Manual | Yes |
| 9 | Public | RegisterPage | Registration Form | Password | `values.password` | password | Required | — | Manual | Yes |
| 10 | Public | RegisterPage | Registration Form | Confirm Password | `values.confirmPassword` | password | Required | — | Manual | No (client check) |
| 11 | Public | RegisterPage | Registration Form | Street Address | `values.address` | text | Required | — | Manual | Yes (in payload) |
| 12 | Public | RegisterPage | Registration Form | City | `values.city` | text | Required | — | Manual | Yes (in payload) |
| 13 | Public | RegisterPage | Registration Form | State | `values.state` | text | Required | — | Manual | Yes (in payload) |
| 14 | Public | RegisterPage | Registration Form | Pincode | `values.pincode` | text | Required | — | Manual | Yes (in payload) |
| 15 | Prosumer | MyInstallations | Edit Installation Modal | Installation Name | `editValues.name` | text | Required | — | Auto-loaded / Manual | Yes |
| 16 | Prosumer | MyInstallations | Edit Installation Modal | Installation Type | `editValues.type` | dropdown | Required | `Residential Rooftop`, `Solar Carport`, `Commercial Rooftop`, `Agricultural Solar`, `Community Microgrid` | Auto-loaded / Manual | Yes |
| 17 | Prosumer | MyInstallations | Edit Installation Modal | Solar Capacity (kW) | `editValues.capacityKw` | number | Required | — | Auto-loaded / Manual | Yes |
| 18 | Prosumer | MyInstallations | Edit Installation Modal | Status | `editValues.status` | dropdown | Optional | `Active`, `Maintenance`, `Inactive` | Auto-loaded / Manual | Yes |
| 19 | Prosumer | MyInstallations | Edit Installation Modal | Address | `editValues.address` | text | Required | — | Auto-loaded / Manual | Yes |
| 20 | Prosumer | MyInstallations | Edit Installation Modal | City | `editValues.city` | text | Required | — | Auto-loaded / Manual | Yes |
| 21 | Prosumer | MyInstallations | Edit Installation Modal | State | `editValues.state` | text | Required | — | Auto-loaded / Manual | Yes |
| 22 | Prosumer | MyInstallations | Edit Installation Modal | Pincode | `editValues.pincode` | text | Required | — | Auto-loaded / Manual | Yes |
| 23 | Prosumer | MyInstallations | Edit Installation Modal | Installation Date | `editValues.installationDate` | date | Required | — | Auto-loaded / Manual | Yes |
| 24 | Prosumer | MyInstallations | Edit Installation Modal | Description | `editValues.description` | textarea | Optional | — | Auto-loaded / Manual | Yes |
| 25 | Prosumer | AddInstallation | Register Solar Installation | Installation Name | `values.name` | text | Required | — | Manual | Yes |
| 26 | Prosumer | AddInstallation | Register Solar Installation | Installation Type | `values.type` | dropdown | Required | `Residential Rooftop`, `Solar Carport`, `Commercial Rooftop`, `Agricultural Solar`, `Community Microgrid` | Default `Residential Rooftop` / Manual | Yes |
| 27 | Prosumer | AddInstallation | Register Solar Installation | Solar Capacity (kW) | `values.capacityKw` | number | Required | — | Manual | Yes |
| 28 | Prosumer | AddInstallation | Register Solar Installation | Installation Date | `values.installationDate` | date | Required | — | Auto-default today / Manual | Yes |
| 29 | Prosumer | AddInstallation | Register Solar Installation | Address | `values.address` | text | Required | — | Auto-prefilled from `user.address` / Manual | Yes |
| 30 | Prosumer | AddInstallation | Register Solar Installation | City | `values.city` | text | Required | — | Auto-prefilled from `user.city` / Manual | Yes |
| 31 | Prosumer | AddInstallation | Register Solar Installation | State | `values.state` | text | Required | — | Auto-prefilled from `user.state` / Manual | Yes |
| 32 | Prosumer | AddInstallation | Register Solar Installation | Pincode | `values.pincode` | text | Required | — | Auto-prefilled from `user.pincode` / Manual | Yes |
| 33 | Prosumer | AddInstallation | Register Solar Installation | System Description | `values.description` | textarea | Optional | — | Manual | Yes |
| 34 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Select Installation | `values.installationId` | dropdown | Required | Dynamic user active installations (`ins.id` / `ins.name`) | Auto-default first installation / Manual | Yes |
| 35 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Reporting Month | `values.month` | dropdown | Required | `January`..`December` | Default `December` / Manual | Yes |
| 36 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Reporting Year | `values.year` | number | Required | — | Default `2026` / Manual | Yes |
| 37 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Solar Generation (kWh) | `values.generationKwh` | number | Required | — | Manual | Yes |
| 38 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Household Consumption (kWh) | `values.consumptionKwh` | number | Optional | — | Manual | Yes |
| 39 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Grid Import (kWh) | `values.gridImportKwh` | number | Optional | — | Manual | Yes |
| 40 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Grid Export (kWh) | `values.gridExportKwh` | number | Optional | — | Manual | Yes |
| 41 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Consumption Source | `values.source` | dropdown | Required | `Inverter application`, `Smart meter`, `Energy monitoring device`, `Calculated`, `Unavailable` | Default `Inverter application` / Manual | Yes |
| 42 | Prosumer | SubmitEnergyReading | Submit Prosumer Energy Reading | Supporting Evidence Upload | `values.evidenceName` | file | Optional | `.pdf,.png,.jpg,.jpeg,.csv` | Manual (filename captured) | Yes (in demo payload) |
| 43 | Member | MyMeter | Edit Electricity Meter Modal | Meter Name | `editValues.meterName` | text | Required | — | Auto-loaded / Manual | Yes |
| 44 | Member | MyMeter | Edit Electricity Meter Modal | Utility Meter Number | `editValues.meterNumber` | text | Required | — | Auto-loaded / Manual | Yes |
| 45 | Member | MyMeter | Edit Electricity Meter Modal | Meter Type | `editValues.meterType` | dropdown | Optional | `Smart Bidirectional Meter`, `Digital Smart Meter`, `Three-Phase Commercial Meter`, `Analog Utility Meter` | Auto-loaded / Manual | Yes |
| 46 | Member | MyMeter | Edit Electricity Meter Modal | Address | `editValues.address` | text | Optional | — | Auto-loaded / Manual | Yes |
| 47 | Member | RegisterMeter | Register Electricity Meter | Meter Display Name | `values.meterName` | text | Required | — | Manual | Yes |
| 48 | Member | RegisterMeter | Register Electricity Meter | Utility Meter Number | `values.meterNumber` | text | Required | — | Manual | Yes |
| 49 | Member | RegisterMeter | Register Electricity Meter | Meter Type | `values.meterType` | dropdown | Optional | `Digital Smart Meter`, `Smart Bidirectional Meter`, `Three-Phase Commercial Meter`, `Analog Utility Meter` | Default `Digital Smart Meter` / Manual | Yes |
| 50 | Member | RegisterMeter | Register Electricity Meter | Facility Category | `values.facilityType` | dropdown | Optional | `Residential Household`, `Agricultural / Cold Storage`, `Healthcare Facility`, `Community Center`, `Small Business` | Default `Residential Household` / Manual | Yes |
| 51 | Member | RegisterMeter | Register Electricity Meter | Estimated Monthly Baseline (kWh) | `values.avgMonthlyKwh` | number | Optional | — | Default `320` / Manual | Yes |
| 52 | Member | RegisterMeter | Register Electricity Meter | Address | `values.address` | text | Required | — | Auto-prefilled from `user.address` / Manual | Yes |
| 53 | Member | RegisterMeter | Register Electricity Meter | City | `values.city` | text | Optional | — | Auto-prefilled from `user.city` / Manual | Yes |
| 54 | Member | RegisterMeter | Register Electricity Meter | State | `values.state` | text | Optional | — | Auto-prefilled from `user.state` / Manual | Yes |
| 55 | Member | RegisterMeter | Register Electricity Meter | Pincode | `values.pincode` | text | Optional | — | Auto-prefilled from `user.pincode` / Manual | Yes |
| 56 | Member | SubmitConsumption | Submit Consumption Reading | Select Meter | `values.meterId` | dropdown | Required | Dynamic active user meters (`m.id` / `m.meterName`) | Auto-default first meter / Manual | Yes |
| 57 | Member | SubmitConsumption | Submit Consumption Reading | Reporting Month | `values.month` | dropdown | Required | `January`..`December` | Default `December` / Manual | Yes |
| 58 | Member | SubmitConsumption | Submit Consumption Reading | Reporting Year | `values.year` | number | Required | — | Default `2026` / Manual | Yes |
| 59 | Member | SubmitConsumption | Submit Consumption Reading | Electricity Consumption (kWh) | `values.consumptionKwh` | number | Required | — | Manual | Yes |
| 60 | Member | SubmitConsumption | Submit Consumption Reading | Reading Source | `values.source` | dropdown | Required | `Electricity bill`, `Smart meter`, `Electricity meter`, `Energy monitoring device` | Default `Electricity bill` / Manual | Yes |
| 61 | Member | SubmitConsumption | Submit Consumption Reading | Supporting Evidence | `values.evidenceName` | file | Optional | `.pdf,.png,.jpg,.jpeg` | Manual (filename captured) | Yes (in demo payload) |
| 62 | Coordinator | PendingReadings | Reject Reading Modal | Rejection Reason | `rejectionReason` | textarea | Required | — | Manual | Yes |
| 63 | Prosumer / Member | CommunityOpportunities | Express Interest Modal | Message / Coordination Note | `interestNote` | textarea | Optional | — | Manual | Yes |
| 64 | Coordinator | CommunityOpportunities | Coordinator Review Modal | Opportunity Status | `reviewStatus` | dropdown | Optional | `Identified`, `Under Review`, `Coordinated`, `Closed` | Auto-loaded / Manual | Yes |
| 65 | Coordinator | CommunityOpportunities | Coordinator Review Modal | Coordinator Notes | `reviewNotes` | textarea | Optional | — | Auto-loaded / Manual | Yes |
| 66 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Opportunity Title | `newOpp.title` | text | Required | — | Manual | Yes |
| 67 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Prosumer Name | `newOpp.prosumerName` | text | Required | — | Default `Aarav Kulkarni` / Manual | Yes |
| 68 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Consumer / Facility Name | `newOpp.facilityName` | text | Required | — | Manual | Yes |
| 69 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Est. Available Surplus (kWh) | `newOpp.estimatedAvailableKwh` | number | Required | — | Manual | Yes |
| 70 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Est. Required Energy (kWh) | `newOpp.estimatedRequiredKwh` | number | Required | — | Manual | Yes |
| 71 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Location Corridor | `newOpp.location` | text | Required | — | Default `Baner – Pashan, Pune` / Manual | Yes |
| 72 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Approx. Distance (km) | `newOpp.distanceKm` | number | Optional | — | Default `2.0` / Manual | Yes |
| 73 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Match Score (%) | `newOpp.matchPercentage` | number | Optional | — | Default `90` / Manual | Yes |
| 74 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Reporting Period | `newOpp.period` | text | Optional | — | Default `December 2026` / Manual | Yes |
| 75 | Coordinator | CommunityOpportunities | Create Opportunity Modal | Coordination Notes | `newOpp.notes` | textarea | Optional | — | Manual | Yes |
| 76 | Member / Coordinator | CommunityBoard | Create Community Post Modal | Initiative Title | `newPost.title` | text | Required | — | Manual | Yes |
| 77 | Member / Coordinator | CommunityBoard | Create Community Post Modal | Category | `newPost.category` | dropdown | Optional | `Shared solar installations`, `Group solar equipment purchasing`, `Battery storage initiatives`, `Energy-saving programmes`, `Renewable-energy awareness` | Default first category / Manual | Yes |
| 78 | Member / Coordinator | CommunityBoard | Create Community Post Modal | Location | `newPost.location` | text | Required | — | Auto-prefilled from `user.city/state` / Manual | Yes |
| 79 | Member / Coordinator | CommunityBoard | Create Community Post Modal | Description | `newPost.description` | textarea | Required | — | Manual | Yes |
| 80 | Coordinator | ReportsPage | Generate Report Form | Select Report Type | `reportType` | dropdown | Optional | `Monthly generation report`, `Monthly consumption report`, `Installation summary`, `Reading approval report`, `Community participation report`, `Environmental impact report` | Default first option / Manual | No (UI query parameter) |
| 81 | Coordinator | ReportsPage | Generate Report Form | Select Reporting Period | `period` | dropdown | Optional | `Current Month (Dec 2026)`, `Last 3 Months (Oct–Dec 2026)`, `Last 6 Months (Jul–Dec 2026)`, `Full Year 2026` | Default `Full Year 2026` / Manual | No (UI query parameter) |
| 82 | All Roles | ProfilePage | Edit Personal Details | Full Name | `profile.fullName` | text | Required | — | Auto-loaded from `user` / Manual | Yes |
| 83 | All Roles | ProfilePage | Edit Personal Details | Email Address | `profile.email` | text (disabled) | Read-only | — | Auto-loaded from `user` | No (disabled) |
| 84 | All Roles | ProfilePage | Edit Personal Details | Phone Number | `profile.phone` | text | Required | — | Auto-loaded / Manual | Yes |
| 85 | All Roles | ProfilePage | Edit Personal Details | Address | `profile.address` | text | Required | — | Auto-loaded / Manual | Yes |
| 86 | All Roles | ProfilePage | Edit Personal Details | City | `profile.city` | text | Required | — | Auto-loaded / Manual | Yes |
| 87 | All Roles | ProfilePage | Edit Personal Details | State | `profile.state` | text | Required | — | Auto-loaded / Manual | Yes |
| 88 | All Roles | ProfilePage | Edit Personal Details | Pincode | `profile.pincode` | text | Required | — | Auto-loaded / Manual | Yes |
| 89 | All Roles | ProfilePage | Change Password | Current Password | `pwForm.currentPassword` | password | Required | — | Manual | Yes |
| 90 | All Roles | ProfilePage | Change Password | New Password | `pwForm.newPassword` | password | Required | — | Manual | Yes |
| 91 | All Roles | ProfilePage | Change Password | Confirm New Password | `pwForm.confirmPassword` | password | Required | — | Manual | No (client check) |
| 92 | All Roles | ProfilePage | Avatar Upload | Profile Picture | `profile.avatarUrl` | file | Optional | `image/*` | Manual (DataURL) | Yes (profile update) |

### B. Search, Filter & Timeframe Controls (17 Non-Submitted UI Query Controls)

- `MyInstallations`: `search` (search), `typeFilter` (dropdown), `statusFilter` (dropdown)
- `MyReadingsPage`: `search` (search), `monthFilter` (dropdown), `statusFilter` (dropdown)
- `EnergyAnalytics`: `period` (dropdown: `Last 3 Months`, `Last 6 Months`, `Current Year`)
- `ConsumptionAnalytics`: `period` (dropdown: `Last 3 Months`, `Last 6 Months`)
- `CommunityOpportunities`: `search` (search), `statusFilter` (dropdown: `Identified`, `Under Review`, `Coordinated`, `Closed`)
- `CommunityBoard`: `search` (search), `categoryFilter` (dropdown), `statusFilter` (dropdown in moderation mode: `Pending`, `Approved`, `Rejected`)
- `NotificationsPage`: `filter` (dropdown: `Unread`, `Read`)
- `UserManagement`: `search` (search), `roleFilter` (dropdown), `statusFilter` (dropdown)
- `InstallationManagement`: `search` (search), `statusFilter` (dropdown)
- `PendingReadings`: `search` (search), `roleFilter` (dropdown)
- `ReadingReviewHistory`: `search` (search), `statusFilter` (dropdown: `Approved`, `Rejected`)
- `CommunityAnalytics`: `timeframe` (dropdown: `Current Month`, `Last 3 Months`, `Last 6 Months`, `Current Year`)
- `ActivityLogs`: `search` (search), `categoryFilter` (dropdown)

---

## PART 3 – DATABASE FIELD MAPPING

### Mapping Status Definitions
- **MATCHED** – Frontend field directly matches a database column.
- **PARTIAL MATCH** – Similar field exists, but its meaning, structure, or data format differs.
- **MISSING IN FRONTEND** – Database column exists, but no corresponding frontend input or display is found.
- **MISSING IN DATABASE** – Frontend field exists, but no corresponding database column exists.
- **AUTO-GENERATED** – Backend/database generates this field.
- **CALCULATED** – Value is calculated using other fields.
- **NEEDS CLARIFICATION** – Mapping cannot be confidently determined without architectural alignment.

### Table-by-Table Schema Comparison (All 13 Tables)

#### 1. `users`
- `user_id` (`BIGINT PK AUTO_INCREMENT`) → **AUTO-GENERATED** (Frontend uses string `USR-101` in `mockUsers.js`).
- `full_name` (`VARCHAR(100) NOT NULL`) → **MATCHED** (`RegisterPage.values.fullName`, `ProfilePage.profile.fullName`).
- `email` (`VARCHAR(150) NOT NULL UNIQUE`) → **MATCHED** (`LoginPage.email`, `RegisterPage.values.email`, `ProfilePage.profile.email`).
- `password_hash` (`VARCHAR(255) NOT NULL`) → **MATCHED** (Receives plain `password` / `newPassword` over HTTPS; backend hashes before persistence).
- `phone_number` (`VARCHAR(15)`) → **MATCHED** (`RegisterPage.values.phone`, `ProfilePage.profile.phone`). Note: Frontend regex allows up to 15 chars; formatted `+91 98201 44210` is 15 chars exact—tight margin!
- `role` (`VARCHAR(30) NOT NULL`, `CHECK IN ('PROSUMER', 'MEMBER', 'COORDINATOR')`) → **MATCHED** (`RegisterPage.values.role`).
- `account_status` (`VARCHAR(20) DEFAULT 'ACTIVE'`) → **PARTIAL MATCH** (Displayed & toggled in `UserManagement.jsx` as `'Active'` / `'Inactive'`; DB defaults `'ACTIVE'` uppercase; not editable on self-profile).
- `created_at` (`DATETIME`) → **AUTO-GENERATED** (Displayed as `joinedDate` in `UserManagement.jsx` & `CoordinatorDashboard.jsx`).
- `updated_at` (`DATETIME`) → **AUTO-GENERATED** / **MISSING IN FRONTEND** (Not displayed in UI).
- **Frontend fields with NO column in `users`:** `address`, `city`, `state`, `pincode` (on `RegisterPage` & `ProfilePage`), `avatarUrl` (`ProfilePage`), `rememberMe` (`LoginPage`), `confirmPassword` (`RegisterPage`, `ProfilePage`).

#### 2. `communities`
- `community_id`, `community_name`, `description`, `address`, `city`, `state`, `postal_code`, `coordinator_id`, `created_at` → **MISSING IN FRONTEND** (`community_id` is hardcoded as text `"Pune Cooperative Microgrid"` in `TopNavbar.jsx`; there is no Communities CRUD page or community selector anywhere in the React app).

#### 3. `community_members`
- `membership_id`, `community_id`, `user_id`, `membership_status`, `joined_at` → **MISSING IN FRONTEND** (No user-to-community enrollment workflow or membership table display exists; `UserManagement.jsx` reads from `usersList` directly without community scoping).

#### 4. `installations`
- `installation_id` (`BIGINT PK AUTO_INCREMENT`) → **AUTO-GENERATED** (Frontend uses `'INS-501'` string IDs; displayed in `MyInstallations.jsx` & `InstallationManagement.jsx`).
- `user_id` (`BIGINT NOT NULL`) → **AUTO-GENERATED** (Derived from authenticated `user.id`, stored as `ownerId`).
- `community_id` (`BIGINT NOT NULL`) → **MISSING IN FRONTEND** (Neither `AddInstallation` nor `MyInstallations` selects or supplies `community_id`).
- `installation_name` (`VARCHAR(150) NOT NULL`) → **MATCHED** (`values.name` / `editValues.name`).
- `installation_type` (`VARCHAR(50)`) → **MATCHED** (`values.type` / `editValues.type`).
- `capacity_kw` (`DECIMAL(10,2) NOT NULL`, `CHECK > 0`) → **MATCHED** (`values.capacityKw` / `editValues.capacityKw`).
- `location` (`VARCHAR(255)`) → **PARTIAL MATCH** (Frontend collects 4 separate inputs: `address`, `city`, `state`, `pincode` — must be concatenated or schema split).
- `commissioning_date` (`DATE`) → **MATCHED** (`values.installationDate` / `editValues.installationDate`).
- `installation_status` (`VARCHAR(20) DEFAULT 'ACTIVE'`) → **PARTIAL MATCH** (Frontend uses `'Active'`, `'Maintenance'`, `'Inactive'`; DB defaults uppercase `'ACTIVE'`).
- `created_at` (`DATETIME`) → **AUTO-GENERATED** / **MISSING IN FRONTEND**.
- **Frontend field with NO column in `installations`:** `description` (`AddInstallation`, `MyInstallations` Edit/Details, `InstallationManagement` Details).

#### 5. `energy_readings`
- `reading_id` (`BIGINT PK`) → **AUTO-GENERATED** (Displayed in `MyReadingsPage`, `PendingReadings`, `ReadingReviewHistory`).
- `user_id` (`BIGINT NOT NULL`) → **AUTO-GENERATED** (From authenticated user session).
- `installation_id` (`BIGINT NULL`) → **PARTIAL MATCH** (`SubmitEnergyReading.values.installationId` uses string `'INS-...'`; `SubmitConsumption` uses `meterId` which has no DB column and must send `installation_id = NULL`).
- `community_id` (`BIGINT NOT NULL`) → **MISSING IN FRONTEND** (Not selected or passed in either reading form).
- `reading_source` (`VARCHAR(30) NOT NULL`, `CHECK IN ('INSTALLATION', 'MEMBER_METER')`) → **PARTIAL MATCH** (Frontend `source` field collects telemetry origin like `'Inverter application'` or `'Electricity bill'` rather than `'INSTALLATION'` / `'MEMBER_METER'`).
- `period_start` (`DATE NOT NULL`) & `period_end` (`DATE NOT NULL`) → **PARTIAL MATCH** (Frontend collects `month` string e.g. `'December'` and `year` e.g. `'2026'`, which must be converted to `YYYY-MM-01` and month-end `YYYY-MM-DD`).
- `generation_kwh` (`DECIMAL(12,2) DEFAULT 0`) → **MATCHED** for Prosumer (`SubmitEnergyReading.values.generationKwh`); **PARTIAL MATCH** for Member (`SubmitConsumption` sets `null`, violating `CHECK (reading_source = 'MEMBER_METER' AND installation_id IS NULL AND generation_kwh = 0)` unless converted to `0`).
- `consumption_kwh` (`DECIMAL(12,2) DEFAULT 0`) → **MATCHED** for Member (`SubmitConsumption.values.consumptionKwh`); **PARTIAL MATCH** for Prosumer (`SubmitEnergyReading.values.consumptionKwh` is optional and may be `''`/`null`, requiring `0` or explicit backend null-to-0 handling).
- `grid_import_kwh` (`DECIMAL(12,2) NULL`) → **MATCHED** (`SubmitEnergyReading.values.gridImportKwh`).
- `grid_export_kwh` (`DECIMAL(12,2) NULL`) → **MATCHED** (`SubmitEnergyReading.values.gridExportKwh`).
- `self_consumption_kwh` (`DECIMAL(12,2) NULL`) → **MISSING IN FRONTEND** (No input or display exists in `SubmitEnergyReading`, `MyReadingsPage`, or `PendingReadings`).
- `status` (`VARCHAR(20) DEFAULT 'PENDING'`) → **PARTIAL MATCH** (Frontend uses `'Pending'`, `'Approved'`, `'Rejected'`; DB enforces uppercase `'PENDING'`, `'APPROVED'`, `'REJECTED'`).
- `submitted_at` (`DATETIME`) → **AUTO-GENERATED** (Displayed as `submissionDate`).
- `updated_at` (`DATETIME`) → **AUTO-GENERATED** / **MISSING IN FRONTEND**.
- **Frontend fields with NO column in `energy_readings`:** `evidenceName` (uploaded file in `SubmitEnergyReading` & `SubmitConsumption`), `meterId` (`SubmitConsumption`), `validationAlerts` (computed client-side in `AppDataContext`), and **all fields of `MyMeter`/`RegisterMeter`** (`meterName`, `meterNumber`, `meterType`, `facilityType`, `avgMonthlyKwh`, `address`, `city`, `state`, `pincode` — `sunshare_db` has no `meters` table).

#### 6. `reading_reviews`
- `review_id` (`BIGINT PK`) → **AUTO-GENERATED** / **MISSING IN FRONTEND**.
- `reading_id` (`BIGINT NOT NULL`) → **MATCHED** (Passed implicitly when Coordinator clicks Approve/Reject on a reading in `PendingReadings.jsx`).
- `coordinator_id` (`BIGINT NOT NULL`) → **AUTO-GENERATED** (From authenticated coordinator session).
- `review_status` (`VARCHAR(20) NOT NULL`, `CHECK IN ('APPROVED', 'REJECTED')`) → **PARTIAL MATCH** (Frontend passes `'Approved'` / `'Rejected'`; DB requires uppercase `'APPROVED'` / `'REJECTED'`).
- `review_comments` (`TEXT`) → **MATCHED** on Reject (`PendingReadings.rejectionReason`); **MISSING IN FRONTEND** on Approve (Approve dialog has no optional comment input).
- `reviewed_at` (`DATETIME`) → **AUTO-GENERATED** (Displayed as `reviewedDate` in `ReadingReviewHistory` and `MyReadingsPage`).

#### 7. `community_posts`
- `post_id` (`BIGINT PK`) → **AUTO-GENERATED** (Displayed in `CommunityBoard.jsx`).
- `community_id` (`BIGINT NOT NULL`) → **MISSING IN FRONTEND**.
- `created_by` (`BIGINT NOT NULL`) → **AUTO-GENERATED** (From authenticated user; displayed as `authorName`).
- `title` (`VARCHAR(200) NOT NULL`) → **MATCHED** (`newPost.title`).
- `description` (`TEXT`) → **MATCHED** (`newPost.description`).
- `initiative_type` (`VARCHAR(50)`) → **MATCHED** (`newPost.category` — max option length is 32 chars, fits `VARCHAR(50)`).
- `post_status` (`VARCHAR(20) DEFAULT 'PENDING'`, `CHECK IN ('PENDING', 'PUBLISHED', 'REJECTED', 'CLOSED')`) → **PARTIAL MATCH** (Frontend uses `'Pending'`, `'Approved'`, `'Rejected'`; DB requires `'PENDING'`, **`'PUBLISHED'`**, `'REJECTED'`, `'CLOSED'` — `'Approved'` conflicts with `'PUBLISHED'`, and `'CLOSED'` is unsupported in UI).
- `created_at` (`DATETIME`) → **AUTO-GENERATED** (Displayed as `createdAt`).
- `updated_at` (`DATETIME`) → **AUTO-GENERATED** / **MISSING IN FRONTEND**.
- **Frontend field with NO column in `community_posts`:** `location` (`newPost.location`).

#### 8. `emission_factors`
- `factor_id`, `region`, `factor_value`, `unit`, `source_name`, `effective_from`, `effective_to`, `created_at` → **MISSING IN FRONTEND** (Except `factor_value` & `unit` are **PARTIAL MATCH / Hardcoded** in `utils/formatters.js` as `0.71` and `'kg CO2/kWh'` vs DB `'kg CO2e/kWh'`). No Coordinator UI exists to view or manage emission factors.

#### 9. `notifications`
- `notification_id` (`BIGINT PK`) → **AUTO-GENERATED**.
- `user_id` (`BIGINT NOT NULL`) → **PARTIAL MATCH** (Frontend mock model filters by `targetRoles[]` instead of per-user `user_id`).
- `title` (`VARCHAR(150) NOT NULL`) → **MATCHED** (Displayed).
- `message` (`TEXT NOT NULL`) → **MATCHED** (Displayed).
- `notification_type` (`VARCHAR(50)`) → **MATCHED** (Displayed via icon switch in `NotificationsPage.jsx`).
- `is_read` (`BOOLEAN DEFAULT FALSE`) → **MATCHED** (Displayed & toggled via `read`).
- `created_at` (`DATETIME`) → **AUTO-GENERATED** (Displayed).

#### 10. `energy_initiative_participants`
- `participation_id` (`BIGINT PK`) → **AUTO-GENERATED**.
- `post_id` (`BIGINT NOT NULL`) → **MATCHED** (Passed to `togglePostInterest(post.id, user.id)`).
- `user_id` (`BIGINT NOT NULL`) → **MATCHED** (Authenticated `user.id`).
- `participation_status` (`VARCHAR(20) DEFAULT 'INTERESTED'`, `CHECK IN ('INTERESTED', 'WITHDRAWN')`) → **PARTIAL MATCH** (Frontend stores an array `interestedUserIds` and toggles membership in/out rather than sending `'INTERESTED'` / `'WITHDRAWN'`).
- `joined_at` (`DATETIME`) → **AUTO-GENERATED** / **MISSING IN FRONTEND**.

#### 11. `energy_offers`
- `offer_id`, `user_id`, `installation_id`, `community_id`, `reading_id`, `offered_kwh`, `price_per_kwh`, `available_from`, `available_until`, `status` (`AVAILABLE/RESERVED/COMPLETED/CANCELLED`), `created_at`, `updated_at` → **MISSING IN FRONTEND** as a dedicated Prosumer/Coordinator workflow. Only `estimatedAvailableKwh` and `prosumerName` in `CommunityOpportunities.jsx` partially approximate `offered_kwh` and `user_id`.

#### 12. `energy_requests`
- `request_id`, `user_id`, `community_id`, `requested_kwh`, `price_per_kwh`, `request_date`, `required_until`, `status` (`PENDING/APPROVED/REJECTED/ALLOCATED/CANCELLED`), `created_at`, `updated_at` → **MISSING IN FRONTEND** as a dedicated Member/Coordinator workflow. Only `estimatedRequiredKwh` and `facilityName` in `CommunityOpportunities.jsx` partially approximate `requested_kwh` and `user_id`.

#### 13. `energy_allocations`
- `allocation_id`, `offer_id`, `request_id`, `allocated_kwh`, `price_per_kwh`, `status` (`PENDING/CONFIRMED/COMPLETED/CANCELLED`), `allocated_at`, `updated_at` → **MISSING IN FRONTEND**. (`CommunityOpportunities.jsx` combines prosumer surplus + consumer requirement + match score into a single synthetic `opportunities` object with `Identified / Under Review / Coordinated / Closed` statuses and `interestedMembers[]` rather than Offer ↔ Request allocations).

#### Unmapped Frontend-Only Entities
- `meters` (`MyMeter.jsx`, `RegisterMeter.jsx`) → **MISSING IN DATABASE** (No `meters` table in `sunshare_db`).
- `activityLogs` (`ActivityLogs.jsx`) → **MISSING IN DATABASE** (No audit/activity log table in `sunshare_db`).

---

## PART 4 – ROLE-WISE MAPPING TABLES

### PUBLIC / AUTHENTICATION FIELD MAPPING

| Page | Frontend Field | Frontend Variable | Database Table | Database Column | Mapping Status | Remarks |
|---|---|---|---|---|---|---|
| LoginPage | Email Address | `email` | `users` | `email` | MATCHED | Lookup key for authentication |
| LoginPage | Password | `password` | `users` | `password_hash` | MATCHED | Plaintext sent over HTTPS; backend verifies hash |
| LoginPage | Remember me | `rememberMe` | — | — | MISSING IN DATABASE | Client-side `localStorage` preference only |
| LoginPage | Registered Email (Reset) | `resetEmail` | `users` | `email` | MATCHED | Requires backend password-reset endpoint |
| RegisterPage | Full Name | `values.fullName` | `users` | `full_name` | MATCHED | Max 100 chars |
| RegisterPage | Email Address | `values.email` | `users` | `email` | MATCHED | Unique, max 150 chars |
| RegisterPage | Phone Number | `values.phone` | `users` | `phone_number` | MATCHED | Max 15 chars |
| RegisterPage | Role Selection | `values.role` | `users` | `role` | MATCHED | Values match `PROSUMER`, `MEMBER`, `COORDINATOR` |
| RegisterPage | Password | `values.password` | `users` | `password_hash` | MATCHED | Backend hashes before save |
| RegisterPage | Confirm Password | `values.confirmPassword` | — | — | MISSING IN DATABASE | Client-side validation field only |
| RegisterPage | Street Address | `values.address` | — | — | MISSING IN DATABASE | `users` table has no `address` column |
| RegisterPage | City | `values.city` | — | — | MISSING IN DATABASE | `users` table has no `city` column |
| RegisterPage | State | `values.state` | — | — | MISSING IN DATABASE | `users` table has no `state` column |
| RegisterPage | Pincode | `values.pincode` | — | — | MISSING IN DATABASE | `users` table has no `postal_code` column |

---

### PROSUMER FIELD MAPPING

| Page | Frontend Field | Frontend Variable | Database Table | Database Column | Mapping Status | Remarks |
|---|---|---|---|---|---|---|
| ProsumerDashboard | Total Solar Generation | `totalGeneration` | `energy_readings` | `generation_kwh` | CALCULATED | Sum of user's reading `generation_kwh` |
| ProsumerDashboard | Household Consumption | `totalConsumption` | `energy_readings` | `consumption_kwh` | CALCULATED | Sum of user's reading `consumption_kwh` |
| ProsumerDashboard | Estimated Potential Surplus | `estimatedSurplus` | `energy_readings` | `generation_kwh`, `consumption_kwh` | CALCULATED | `max(0, totalGeneration - totalConsumption)` |
| ProsumerDashboard | Registered Installations | `myInstallations.length` | `installations` | `installation_id` | CALCULATED | Count + sum of `capacity_kw` |
| ProsumerDashboard | Pending / Approved / Rejected Counts | `pendingCount`, `approvedCount`, `rejectedCount` | `energy_readings` | `status` | CALCULATED | Grouped count by status |
| ProsumerDashboard | Est. CO₂ Offset | `estimateCo2AvoidedKg(totalGeneration)` | `emission_factors` | `factor_value` | CALCULATED | Hardcoded `0.71`; should read `emission_factors` |
| MyInstallations | Installation ID | `ins.id` | `installations` | `installation_id` | AUTO-GENERATED | Frontend `'INS-501'` vs `BIGINT` |
| MyInstallations / AddInstallation | Installation Name | `editValues.name` / `values.name` | `installations` | `installation_name` | MATCHED | Required, max 150 chars |
| MyInstallations / AddInstallation | Installation Type | `editValues.type` / `values.type` | `installations` | `installation_type` | MATCHED | Fits `VARCHAR(50)` |
| MyInstallations / AddInstallation | Solar Capacity (kW) | `editValues.capacityKw` / `values.capacityKw` | `installations` | `capacity_kw` | MATCHED | `DECIMAL(10,2) > 0` |
| MyInstallations | Status | `editValues.status` | `installations` | `installation_status` | PARTIAL MATCH | `'Active'/'Maintenance'/'Inactive'` vs `'ACTIVE'` |
| MyInstallations / AddInstallation | Address | `editValues.address` / `values.address` | `installations` | `location` | PARTIAL MATCH | Concatenate address+city+state+pincode into `location` |
| MyInstallations / AddInstallation | City | `editValues.city` / `values.city` | `installations` | `location` | PARTIAL MATCH | Concatenate into `location` |
| MyInstallations / AddInstallation | State | `editValues.state` / `values.state` | `installations` | `location` | PARTIAL MATCH | Concatenate into `location` |
| MyInstallations / AddInstallation | Pincode | `editValues.pincode` / `values.pincode` | `installations` | `location` | PARTIAL MATCH | Concatenate into `location` |
| MyInstallations / AddInstallation | Installation Date | `editValues.installationDate` / `values.installationDate` | `installations` | `commissioning_date` | MATCHED | ISO `YYYY-MM-DD` matches `DATE` |
| MyInstallations / AddInstallation | Description | `editValues.description` / `values.description` | — | — | MISSING IN DATABASE | No `description` column in `installations` |
| SubmitEnergyReading | Select Installation | `values.installationId` | `energy_readings` | `installation_id` | PARTIAL MATCH | String ID `'INS-...'` vs `BIGINT` FK |
| SubmitEnergyReading | Reporting Month | `values.month` | `energy_readings` | `period_start`, `period_end` | PARTIAL MATCH | Month name must convert to start/end `DATE` |
| SubmitEnergyReading | Reporting Year | `values.year` | `energy_readings` | `period_start`, `period_end` | PARTIAL MATCH | Year int must combine with month into `DATE` |
| SubmitEnergyReading | Solar Generation (kWh) | `values.generationKwh` | `energy_readings` | `generation_kwh` | MATCHED | `DECIMAL(12,2) >= 0` |
| SubmitEnergyReading | Household Consumption (kWh) | `values.consumptionKwh` | `energy_readings` | `consumption_kwh` | PARTIAL MATCH | Optional `''` in UI; DB defaults `0` (`>= 0`) |
| SubmitEnergyReading | Grid Import (kWh) | `values.gridImportKwh` | `energy_readings` | `grid_import_kwh` | MATCHED | Nullable `DECIMAL(12,2) >= 0` |
| SubmitEnergyReading | Grid Export (kWh) | `values.gridExportKwh` | `energy_readings` | `grid_export_kwh` | MATCHED | Nullable `DECIMAL(12,2) >= 0` |
| SubmitEnergyReading | Consumption Source | `values.source` | `energy_readings` | `reading_source` | PARTIAL MATCH | UI telemetry labels vs `CHECK ('INSTALLATION', 'MEMBER_METER')` |
| SubmitEnergyReading | Supporting Evidence Upload | `values.evidenceName` | — | — | MISSING IN DATABASE | No file/evidence column in `energy_readings` |
| MyReadingsPage | Reading ID | `r.id` | `energy_readings` | `reading_id` | AUTO-GENERATED | Displayed in table & modal |
| MyReadingsPage | Reporting Period | `r.month`, `r.year` | `energy_readings` | `period_start`, `period_end` | PARTIAL MATCH | Needs date-to-month/year formatting |
| MyReadingsPage | Asset / Meter | `r.assetName` | `installations` | `installation_name` | PARTIAL MATCH | Joined via `installation_id`; null for members |
| MyReadingsPage | Submission Date | `r.submissionDate` | `energy_readings` | `submitted_at` | AUTO-GENERATED | Displayed |
| MyReadingsPage | Status | `r.status` | `energy_readings` | `status` | PARTIAL MATCH | Title-case UI vs uppercase DB |
| MyReadingsPage | Rejection Remarks | `r.rejectionRemarks` | `reading_reviews` | `review_comments` | MATCHED | Joined from latest `reading_reviews` |
| MyReadingsPage | Reviewed By / Date | `r.reviewedBy`, `r.reviewedDate` | `reading_reviews` | `coordinator_id`, `reviewed_at` | AUTO-GENERATED | Joined from `reading_reviews` + `users` |
| EnergyAnalytics | Timeframe | `period` | — | — | MISSING IN DATABASE | Query filter parameter |
| CommunityOpportunities | Opportunity Status / Match % / Surplus | `opp.*` | `energy_offers` / `energy_allocations` | `offered_kwh`, `status` | PARTIAL MATCH | Frontend uses unified `opportunities` model |
| CommunityOpportunities | Message / Coordination Note | `interestNote` | — | — | MISSING IN DATABASE | No note column in `energy_requests` / `energy_allocations` |
| NotificationsPage | Notification Fields | `title`, `message`, `type`, `read`, `createdAt` | `notifications` | `title`, `message`, `notification_type`, `is_read`, `created_at` | MATCHED | `targetRoles` in UI must map to `user_id` |
| ProfilePage | Full Name / Email / Phone | `profile.fullName`, `email`, `phone` | `users` | `full_name`, `email`, `phone_number` | MATCHED | `email` disabled in UI |
| ProfilePage | Address / City / State / Pincode | `profile.address`, `city`, `state`, `pincode` | — | — | MISSING IN DATABASE | Not in `users` table |
| ProfilePage | Current / New Password | `pwForm.currentPassword`, `newPassword` | `users` | `password_hash` | MATCHED | Verified & hashed by backend |
| ProfilePage | Confirm New Password | `pwForm.confirmPassword` | — | — | MISSING IN DATABASE | Client-side validation only |
| ProfilePage | Profile Picture | `profile.avatarUrl` | — | — | MISSING IN DATABASE | No `avatar_url` column in `users` |

---

### MEMBER FIELD MAPPING

| Page | Frontend Field | Frontend Variable | Database Table | Database Column | Mapping Status | Remarks |
|---|---|---|---|---|---|---|
| MemberDashboard | Total / Monthly Consumption | `totalConsumption`, `monthlyConsumption` | `energy_readings` | `consumption_kwh` | CALCULATED | Aggregated from member's `MEMBER_METER` readings |
| MemberDashboard | Pending / Approved Readings | `pendingCount`, `approvedCount` | `energy_readings` | `status` | CALCULATED | Count by reading status |
| MemberDashboard | Community Renewable Energy | `communityRenewable` | `energy_readings` | `generation_kwh` | CALCULATED | Sum of community approved generation |
| MyMeter | Meter Name | `editValues.meterName` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| MyMeter | Utility Meter Number | `editValues.meterNumber` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| MyMeter | Meter Type | `editValues.meterType` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| MyMeter | Address | `editValues.address` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| RegisterMeter | Meter Display Name | `values.meterName` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| RegisterMeter | Utility Meter Number | `values.meterNumber` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| RegisterMeter | Meter Type | `values.meterType` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| RegisterMeter | Facility Category | `values.facilityType` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| RegisterMeter | Estimated Monthly Baseline | `values.avgMonthlyKwh` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| RegisterMeter | Address / City / State / Pincode | `values.address`, `city`, `state`, `pincode` | — | — | MISSING IN DATABASE | No `meters` table in `sunshare_db` |
| SubmitConsumption | Select Meter | `values.meterId` | — | — | MISSING IN DATABASE | DB requires `installation_id = NULL` for `MEMBER_METER` |
| SubmitConsumption | Reporting Month | `values.month` | `energy_readings` | `period_start`, `period_end` | PARTIAL MATCH | Must convert to `DATE` start/end |
| SubmitConsumption | Reporting Year | `values.year` | `energy_readings` | `period_start`, `period_end` | PARTIAL MATCH | Must convert to `DATE` start/end |
| SubmitConsumption | Electricity Consumption (kWh) | `values.consumptionKwh` | `energy_readings` | `consumption_kwh` | MATCHED | Positive `DECIMAL(12,2)` |
| SubmitConsumption | Reading Source | `values.source` | `energy_readings` | `reading_source` | PARTIAL MATCH | UI `'Electricity bill'` etc. vs `'MEMBER_METER'` |
| SubmitConsumption | Supporting Evidence | `values.evidenceName` | — | — | MISSING IN DATABASE | No evidence column in `energy_readings` |
| SubmitConsumption | (Implicit Generation) | `generationKwh: null` | `energy_readings` | `generation_kwh` | PARTIAL MATCH | **CRITICAL:** DB CHECK requires `generation_kwh = 0`, not `NULL` |
| MyReadingsPage | All Displayed Columns | `r.*` | `energy_readings`, `reading_reviews` | `reading_id`, `period_start`, `consumption_kwh`, `status`, `review_comments` | PARTIAL MATCH | Same format conversions as Prosumer |
| ConsumptionAnalytics | Period Selector | `period` | — | — | MISSING IN DATABASE | UI query parameter |
| CommunityOpportunities | Message / Coordination Note | `interestNote` | — | — | MISSING IN DATABASE | No note column in `energy_requests` / `energy_allocations` |
| CommunityBoard | Initiative Title | `newPost.title` | `community_posts` | `title` | MATCHED | Max 200 chars |
| CommunityBoard | Category | `newPost.category` | `community_posts` | `initiative_type` | MATCHED | Max 50 chars |
| CommunityBoard | Location | `newPost.location` | — | — | MISSING IN DATABASE | No `location` column in `community_posts` |
| CommunityBoard | Description | `newPost.description` | `community_posts` | `description` | MATCHED | `TEXT` |
| CommunityBoard | Express Interest Toggle | `togglePostInterest` | `energy_initiative_participants` | `participation_status` | PARTIAL MATCH | Boolean presence vs `'INTERESTED'` / `'WITHDRAWN'` |
| NotificationsPage | Notification Fields | `title`, `message`, `type`, `read` | `notifications` | `title`, `message`, `notification_type`, `is_read` | MATCHED | Requires `user_id` scoping |
| ProfilePage | Personal & Password Fields | `profile.*`, `pwForm.*` | `users` | `full_name`, `email`, `phone_number`, `password_hash` | PARTIAL MATCH | Same `address`/`city`/`state`/`pincode`/`avatarUrl` gaps |

---

### COORDINATOR FIELD MAPPING

| Page | Frontend Field | Frontend Variable | Database Table | Database Column | Mapping Status | Remarks |
|---|---|---|---|---|---|---|
| CoordinatorDashboard | Registered Users / Active | `usersList.length` | `users` | `user_id`, `account_status` | CALCULATED | Aggregated count |
| CoordinatorDashboard | Total Installations / kW | `installations.length` | `installations` | `installation_id`, `capacity_kw` | CALCULATED | Count + sum |
| CoordinatorDashboard | Approved Gen / Community Cons | `totalApprovedGen`, `totalCommunityConsumption` | `energy_readings` | `generation_kwh`, `consumption_kwh`, `status` | CALCULATED | Sum filtered by `status = 'APPROVED'` |
| CoordinatorDashboard | Pending Readings / Active Opps | `pendingReadings.length`, `activeOpportunities.length` | `energy_readings`, `energy_offers` | `status` | CALCULATED | Counts |
| UserManagement | User Columns & Status Toggle | `u.fullName`, `email`, `role`, `status`, `joinedDate` | `users` | `full_name`, `email`, `role`, `account_status`, `created_at` | PARTIAL MATCH | `'Active'/'Inactive'` vs `'ACTIVE'` |
| UserManagement | View Modal Address Fields | `selectedUser.address`, `city`, `state`, `pincode` | — | — | MISSING IN DATABASE | `users` table has no address columns |
| InstallationManagement | Installation Columns & Toggle | `ins.name`, `type`, `ownerName`, `capacityKw`, `status` | `installations`, `users` | `installation_name`, `installation_type`, `full_name`, `capacity_kw`, `installation_status` | PARTIAL MATCH | `location` split into address/city/state/pincode |
| PendingReadings | Pending Queue Display | `r.userName`, `assetName`, `month`, `year`, `generationKwh`, `consumptionKwh` | `energy_readings`, `users`, `installations` | `reading_id`, `period_start`, `generation_kwh`, `consumption_kwh` | PARTIAL MATCH | Date/source transformations needed |
| PendingReadings | Validation Alerts | `r.validationAlerts` | — | — | CALCULATED | Computed client-side; not stored in DB |
| PendingReadings | Approve Action | `reviewReading(..., 'Approved', '', user)` | `reading_reviews`, `energy_readings` | `review_status`, `status`, `coordinator_id` | PARTIAL MATCH | Needs `'APPROVED'` + optional `review_comments` |
| PendingReadings | Rejection Reason | `rejectionReason` | `reading_reviews` | `review_comments` | MATCHED | Stored with `review_status = 'REJECTED'` |
| ReadingReviewHistory | Decision / Reviewer / Remarks | `r.status`, `reviewedBy`, `reviewedDate`, `rejectionRemarks` | `reading_reviews`, `users` | `review_status`, `coordinator_id`, `reviewed_at`, `review_comments` | PARTIAL MATCH | Joined from `reading_reviews` |
| CommunityAnalytics | Timeframe Filter | `timeframe` | — | — | MISSING IN DATABASE | Query parameter for analytics API |
| CommunityOpportunities | Opportunity Status (Review Modal) | `reviewStatus` | `energy_offers` / `energy_requests` / `energy_allocations` | `status` | NEEDS CLARIFICATION | `'Identified'/'Under Review'/'Coordinated'/'Closed'` do not match 3-table offer/request/allocation enums |
| CommunityOpportunities | Coordinator Notes (Review Modal) | `reviewNotes` | — | — | MISSING IN DATABASE | No notes column on offers/requests/allocations |
| CommunityOpportunities | Opportunity Title | `newOpp.title` | — | — | MISSING IN DATABASE | No title column |
| CommunityOpportunities | Prosumer Name | `newOpp.prosumerName` | `energy_offers` | `user_id` | PARTIAL MATCH | Text name vs `BIGINT` FK |
| CommunityOpportunities | Consumer / Facility Name | `newOpp.facilityName` | `energy_requests` | `user_id` | PARTIAL MATCH | Text name vs `BIGINT` FK |
| CommunityOpportunities | Est. Available Surplus (kWh) | `newOpp.estimatedAvailableKwh` | `energy_offers` | `offered_kwh` | PARTIAL MATCH | Numeric value matches `DECIMAL(12,2)` |
| CommunityOpportunities | Est. Required Energy (kWh) | `newOpp.estimatedRequiredKwh` | `energy_requests` | `requested_kwh` | PARTIAL MATCH | Numeric value matches `DECIMAL(10,2)` |
| CommunityOpportunities | Location Corridor | `newOpp.location` | — | — | MISSING IN DATABASE | No location column on offers/requests/allocations |
| CommunityOpportunities | Approx. Distance (km) | `newOpp.distanceKm` | — | — | MISSING IN DATABASE | No distance column |
| CommunityOpportunities | Match Score (%) | `newOpp.matchPercentage` | — | — | MISSING IN DATABASE | No match score column |
| CommunityOpportunities | Reporting Period | `newOpp.period` | `energy_offers` / `energy_requests` | `available_from`, `available_until`, `request_date` | PARTIAL MATCH | Text `'December 2026'` vs `DATE` columns |
| CommunityOpportunities | Coordination Notes | `newOpp.notes` | — | — | MISSING IN DATABASE | No notes column |
| CommunityBoard (Moderation) | Post Title / Category / Description | `newPost.title`, `category`, `description` | `community_posts` | `title`, `initiative_type`, `description` | MATCHED | Exact match |
| CommunityBoard (Moderation) | Post Location | `newPost.location` | — | — | MISSING IN DATABASE | No `location` column in `community_posts` |
| CommunityBoard (Moderation) | Moderate Status (`Approved`/`Rejected`) | `moderatePost(id, status, user)` | `community_posts` | `post_status` | PARTIAL MATCH | `'Approved'` must map to `'PUBLISHED'`; `'CLOSED'` missing |
| EnvironmentalAnalytics | CO₂ Factor (`0.71`) & Display | `estimateCo2AvoidedKg` | `emission_factors` | `factor_value`, `unit` | PARTIAL MATCH | Hardcoded in `formatters.js` instead of fetched from `emission_factors` |
| ReportsPage | Select Report Type | `reportType` | — | — | MISSING IN DATABASE | Client export configuration |
| ReportsPage | Select Reporting Period | `period` | — | — | MISSING IN DATABASE | Client export filter |
| ActivityLogs | Log ID, Timestamp, Actor, Action, Target, Category | `activityLogs.*` | — | — | MISSING IN DATABASE | No `activity_logs` table in `sunshare_db` |
| NotificationsPage | Notification Fields | `title`, `message`, `type`, `read` | `notifications` | `title`, `message`, `notification_type`, `is_read` | MATCHED | Needs `user_id` scoping |
| ProfilePage | Personal & Password Fields | `profile.*`, `pwForm.*` | `users` | `full_name`, `email`, `phone_number`, `password_hash` | PARTIAL MATCH | Same `address`/`city`/`state`/`pincode`/`avatarUrl` gaps |

---

## PART 5 – DATABASE TABLE COVERAGE

| # | Database Table | Frontend Page Using It | User Role | Fields Used | Coverage |
|---|---|---|---|---|---|
| 1 | `users` | `LoginPage`, `RegisterPage`, `ProfilePage`, `UserManagement`, Dashboards | Public, Prosumer, Member, Coordinator | `full_name`, `email`, `password_hash`, `phone_number`, `role`, `account_status`, `created_at` | **High** (Missing `updated_at`; UI also collects unpersisted address/avatar fields) |
| 2 | `communities` | None (Only static `"Pune Cooperative Microgrid"` label in `TopNavbar`) | Coordinator (expected) | None | **Not Used (0%)** |
| 3 | `community_members` | None | Coordinator / All (expected) | None | **Not Used (0%)** |
| 4 | `installations` | `MyInstallations`, `AddInstallation`, `InstallationManagement`, `SubmitEnergyReading`, `ProsumerDashboard`, `CoordinatorDashboard` | Prosumer, Coordinator | `installation_id`, `user_id`, `installation_name`, `installation_type`, `capacity_kw`, `location` (split), `commissioning_date`, `installation_status` | **Partial** (Missing required `community_id` FK; UI has extra `description`) |
| 5 | `energy_readings` | `SubmitEnergyReading`, `SubmitConsumption`, `MyReadingsPage`, `PendingReadings`, `ReadingReviewHistory`, Dashboards, Analytics, Reports | Prosumer, Member, Coordinator | `reading_id`, `user_id`, `installation_id`, `reading_source` (mismatched), `period_start`/`end` (mismatched), `generation_kwh`, `consumption_kwh`, `grid_import_kwh`, `grid_export_kwh`, `status`, `submitted_at` | **Partial** (Missing `community_id`, `self_consumption_kwh`; period/source/status mismatches) |
| 6 | `reading_reviews` | `PendingReadings`, `ReadingReviewHistory`, `MyReadingsPage` | Coordinator, Prosumer, Member | `reading_id`, `coordinator_id`, `review_status`, `review_comments`, `reviewed_at` | **Partial** (Stored inline on reading objects in UI; no comment field on Approve) |
| 7 | `community_posts` | `CommunityBoard`, `MemberDashboard` | Member, Coordinator | `post_id`, `created_by`, `title`, `description`, `initiative_type`, `post_status`, `created_at` | **Partial** (Missing `community_id`; `'Approved'` vs `'PUBLISHED'`; missing `'CLOSED'`; extra `location`) |
| 8 | `emission_factors` | `ProsumerDashboard`, `EnergyAnalytics`, `EnvironmentalAnalytics`, `ReportsPage` | Prosumer, Coordinator | `factor_value` (hardcoded `0.71`) | **Minimal / Hardcoded** (No API fetch or management UI for `region`, `source_name`, `effective_from`, `effective_to`) |
| 9 | `notifications` | `NotificationDropdown`, `NotificationsPage` | Prosumer, Member, Coordinator | `title`, `message`, `notification_type`, `is_read`, `created_at` | **Partial** (Uses `targetRoles[]` instead of `user_id` FK) |
| 10 | `energy_initiative_participants` | `CommunityBoard` | Member, Coordinator | `post_id`, `user_id`, `participation_status` (boolean toggle) | **Partial** (Missing explicit `INTERESTED` / `WITHDRAWN` status & `joined_at`) |
| 11 | `energy_offers` | `CommunityOpportunities` (conceptual overlap only) | Prosumer, Coordinator | `offered_kwh` (approx.), `user_id` (text name) | **Not Used / Conceptual Mismatch** (Missing `reading_id`, `installation_id`, `community_id`, `price_per_kwh`, `available_from`, `available_until`, `status`) |
| 12 | `energy_requests` | `CommunityOpportunities` (conceptual overlap only) | Member, Coordinator | `requested_kwh` (approx.), `user_id` (text name) | **Not Used / Conceptual Mismatch** (Missing `community_id`, `price_per_kwh`, `request_date`, `required_until`, `status`) |
| 13 | `energy_allocations` | `CommunityOpportunities` (conceptual overlap only) | Coordinator | None directly | **Not Used (0%)** (Missing `offer_id`, `request_id`, `allocated_kwh`, `price_per_kwh`, `status`) |

---

## PART 6 – INPUT FIELD VALIDATION

### 1. Required Fields & Field-Level Constraints

| Check Area | Database Constraint (`sunshare_db`) | Frontend Validation (`frontend/`) | Conflict / Gap |
|---|---|---|---|
| **User Roles** | `CHECK (role IN ('PROSUMER', 'MEMBER', 'COORDINATOR'))` | `RegisterPage` uses `ROLES` (`PROSUMER`, `MEMBER`, `COORDINATOR`) | **Compatible** |
| **User Lengths** | `full_name VARCHAR(100)`, `email VARCHAR(150) UNIQUE`, `phone_number VARCHAR(15)` | `validators.js` checks non-empty name, email regex, phone regex `{10,15}` | **Minor Gap:** Add `maxLength` attributes (`100`, `150`, `15`) and handle HTTP `409 Conflict` for duplicate emails |
| **Password Length** | `password_hash VARCHAR(255) NOT NULL` | Min 6 characters in `RegisterPage` & `ProfilePage` | **Compatible** |
| **Installation Capacity** | `capacity_kw DECIMAL(10,2) NOT NULL CHECK (capacity_kw > 0)` | `capacityKw > 0` in `validators.js`; `min="0.5"` on `AddInstallation` | **Compatible** (Add `min="0.01"` on `MyInstallations` edit modal) |
| **Installation Lengths** | `installation_name VARCHAR(150)`, `installation_type VARCHAR(50)`, `location VARCHAR(255)` | No `maxLength` checks; 4 address inputs concatenated could exceed 255 chars | **Important Gap:** Enforce lengths before combining |
| **Reading Sources** | `CHECK (reading_source IN ('INSTALLATION', 'MEMBER_METER'))` | Prosumer: `'Inverter application'`, `'Smart meter'`, `'Energy monitoring device'`, `'Calculated'`, `'Unavailable'`<br>Member: `'Electricity bill'`, `'Smart meter'`, `'Electricity meter'`, `'Energy monitoring device'` | **CRITICAL CONFLICT:** Every frontend dropdown value violates the DB `CHECK` constraint. UI should map Prosumer submissions to `reading_source: 'INSTALLATION'` and Member submissions to `'MEMBER_METER'` |
| **Member Zero-Gen Rule** | `CHECK ((reading_source = 'MEMBER_METER' AND installation_id IS NULL AND generation_kwh = 0))` | `SubmitConsumption.jsx` sets `generationKwh: null` and supplies `assetId: values.meterId` | **CRITICAL CONFLICT:** Sending `generation_kwh = null` or non-null `installation_id` fails DB `CHECK` |
| **Reading Period & Uniqueness** | `period_start DATE NOT NULL`, `period_end DATE NOT NULL`, `CHECK (period_end >= period_start)`, `UNIQUE (user_id, reading_source, installation_id, period_start, period_end)` | Separate `month` dropdown + `year` number (`min="2020"`) | **CRITICAL CONFLICT:** Must convert `month` + `year` into `period_start` and `period_end` and handle duplicate-period `409` errors |
| **Reading Statuses** | `CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))` | `'Pending'`, `'Approved'`, `'Rejected'` (Title Case) | **CONFLICT:** Must normalize to uppercase (`PENDING`, `APPROVED`, `REJECTED`) |
| **Reading Review Statuses** | `CHECK (review_status IN ('APPROVED', 'REJECTED'))` | `'Approved'`, `'Rejected'` (Title Case) | **CONFLICT:** Must normalize to uppercase (`APPROVED`, `REJECTED`) |
| **Community Post Statuses** | `CHECK (post_status IN ('PENDING', 'PUBLISHED', 'REJECTED', 'CLOSED'))` | `'Pending'`, `'Approved'`, `'Rejected'` | **CRITICAL CONFLICT:** UI uses `'Approved'` instead of **`'PUBLISHED'`**, and lacks `'CLOSED'` status |
| **Post Lengths** | `title VARCHAR(200)`, `initiative_type VARCHAR(50)` | No `maxLength` on `title` | **Minor Gap:** Add `maxLength={200}` |
| **Participation Status** | `CHECK (participation_status IN ('INTERESTED', 'WITHDRAWN'))` | `interestedUserIds` array toggle (add/remove ID) | **CONFLICT:** Must send `'INTERESTED'` / `'WITHDRAWN'` to backend |
| **Offer / Request / Allocation Statuses** | Offers: `AVAILABLE`, `RESERVED`, `COMPLETED`, `CANCELLED`<br>Requests: `PENDING`, `APPROVED`, `REJECTED`, `ALLOCATED`, `CANCELLED`<br>Allocations: `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED` | `CommunityOpportunities`: `Identified`, `Under Review`, `Coordinated`, `Closed` | **CRITICAL CONFLICT:** Completely incompatible status models |
| **Offer / Request / Allocation Numeric & Date Checks** | `offered_kwh > 0`, `price_per_kwh >= 0`, `available_until >= available_from`; `requested_kwh > 0`, `price_per_kwh IS NULL OR price_per_kwh > 0`, `required_until >= request_date`; `allocated_kwh > 0` | `Create Opportunity` has `min="1" max="100"` on `matchPercentage` only; `estimatedAvailableKwh` / `estimatedRequiredKwh` lack `min` checks; `period` is free text | **CRITICAL CONFLICT:** Missing `price_per_kwh`, `DATE` range validations, and positive numeric checks |

---

## PART 7 – RELATIONSHIP AND DATA DEPENDENCY ANALYSIS

In `sunshare_db`, every operational entity is bound by strict `NOT NULL` foreign keys. Currently, the frontend generates local string IDs (`USR-...`, `INS-...`, `MTR-...`, `RDG-...`) or omits parent IDs entirely.

### Foreign Key Dependency Map

1. **Community Membership (`communities` ← `community_members` ← `users`)**
   - `communities.coordinator_id` → `users.user_id` (must come from authenticated Coordinator's `user_id`).
   - `community_members.community_id` + `user_id` → Backend must assign or allow users to join a `community_id` during/after registration so `community_id` is available across the session.

2. **Solar Installation (`installations`)**
   - Requires `user_id` (from JWT / auth session, NOT manual input) and **`community_id`** (currently missing; must be fetched from user's `community_members` record or community dropdown).

3. **Energy Reading (`energy_readings`)**
   - Requires `user_id` (from JWT) and **`community_id`** (missing).
   - If `reading_source === 'INSTALLATION'`: requires **`installation_id`** (`BIGINT`) fetched from `GET /api/installations/my`.
   - If `reading_source === 'MEMBER_METER'`: **`installation_id` MUST be `NULL`** and **`generation_kwh` MUST be `0`**.

4. **Reading Review (`reading_reviews`)**
   - Requires **`reading_id`** (selected from `GET /api/readings?status=PENDING`) and **`coordinator_id`** (from JWT).

5. **Community Post & Participation (`community_posts`, `energy_initiative_participants`)**
   - `community_posts` requires **`community_id`** (missing) and `created_by` (from JWT).
   - `energy_initiative_participants` requires **`post_id`** (from post card) and `user_id` (from JWT).

6. **Energy Offer (`energy_offers`)**
   - Requires `user_id` (from JWT), **`installation_id`** (from user's installations), **`community_id`** (from user's community), and **`reading_id`** (must be fetched from user's **APPROVED** `INSTALLATION` readings). Currently none of these FK selectors exist in `CommunityOpportunities.jsx`.

7. **Energy Request (`energy_requests`)**
   - Requires `user_id` (from JWT) and **`community_id`**. Currently `CommunityOpportunities.jsx` types `facilityName` as a plain text string instead of using a Member's `user_id` / request record.

8. **Energy Allocation (`energy_allocations`)**
   - Requires **`offer_id`** (from `GET /api/offers?status=AVAILABLE`) and **`request_id`** (from `GET /api/requests?status=APPROVED`), with `UNIQUE (offer_id, request_id)`. Currently the frontend has no offer/request pairing UI.

---

## PART 8 – INTEGRATION READINESS REPORT

### Summary Metrics

1. **Total number of frontend pages inspected:** **26 unique `.jsx` page components** across **34 routed views** (2 Public, 9 Prosumer, 10 Member, 13 Coordinator).
2. **Total number of forms inspected:** **18 forms** (plus 17 search/filter/timeframe toolbar controls).
3. **Total number of form input fields identified:** **92 form input fields**.
4. **Number of exact database matches (`MATCHED`):** **29**.
5. **Number of partial matches (`PARTIAL MATCH`):** **22**.
6. **Number of frontend fields missing in the database (`MISSING IN DATABASE`):** **40** (including 4 client-only UI helpers: `rememberMe`, `confirmPassword` ×2, `reportType`/`period` query controls).
7. **Number of database columns missing in the frontend (`MISSING IN FRONTEND`):** **49** operational/attribute columns across the 13 tables (excluding standard auto-generated PKs and `created_at`/`updated_at` timestamps; specifically all columns of `communities`, `community_members`, `energy_allocations`, most of `energy_offers`, `energy_requests`, `emission_factors`, plus `energy_readings.self_consumption_kwh` and `reading_reviews.review_comments` on Approve).
8. **Number of fields requiring clarification (`NEEDS CLARIFICATION`):** **1** (`CommunityOpportunities` coordinator `reviewStatus` enum mapping against the 3 exchange tables).
9. **Database tables completely covered:** **0 of 13** (Nearest is `users` and `notifications`, which still have minor structural gaps such as `users` address fields and `notifications.user_id` vs `targetRoles`).
10. **Database tables not yet used (or only superficially approximated):** **5 tables** (`communities`, `community_members`, `energy_offers`, `energy_requests`, `energy_allocations`), plus `emission_factors` (hardcoded `0.71` only).

---

### Prioritized Frontend Changes Required Before Integration

#### Critical Changes (Must Be Fixed Before Integration)
1. **Add `communities` & `community_members` Support:**
   - Add Coordinator Community Management (`POST/GET /communities`) and Member-to-Community enrollment (`community_members`) or community selection during Registration.
   - Store active `communityId` in `AuthContext` so `installations`, `energy_readings`, `community_posts`, `energy_offers`, and `energy_requests` pass the mandatory `NOT NULL community_id` FK.
2. **Align `CommunityOpportunities` with `energy_offers`, `energy_requests`, and `energy_allocations`:**
   - Decide whether to replace/split `CommunityOpportunities.jsx` into **Energy Offers** (Prosumer selects an `installation_id` + approved `reading_id`, enters `offered_kwh`, `price_per_kwh`, `available_from`, `available_until`), **Energy Requests** (Member enters `requested_kwh`, `price_per_kwh`, `request_date`, `required_until`), and **Coordinator Allocations** (Coordinator pairs `offer_id` + `request_id` with `allocated_kwh` and `price_per_kwh`), OR add a backend view/table for `opportunities`.
3. **Fix `energy_readings` Payload & Constraints:**
   - Transform `month` + `year` into `period_start` (`YYYY-MM-01`) and `period_end` (`YYYY-MM-DD`) dates (or replace with date pickers).
   - Send `reading_source: 'INSTALLATION'` (Prosumer) and `'MEMBER_METER'` (Member) instead of UI labels like `'Inverter application'` or `'Electricity bill'`.
   - For Member readings (`SubmitConsumption`), send `installation_id: null` and `generation_kwh: 0` (never `null`) to satisfy the DB `CHECK` constraint.
   - For Prosumer readings (`SubmitEnergyReading`), default blank `consumption_kwh` to `0` and add optional `self_consumption_kwh` input.
4. **Resolve `MyMeter` / `RegisterMeter` vs `sunshare_db`:**
   - Since `sunshare_db` has **no `meters` table**, either remove/repurpose `MyMeter` & `RegisterMeter` into a Member Account / Utility Profile view or request a `meters` table on the backend.
5. **Normalize All Status Enums to Uppercase & Fix `community_posts` Status:**
   - Map `community_posts` approval from `'Approved'` to **`'PUBLISHED'`** and support `'CLOSED'`.
   - Normalize `energy_readings` (`PENDING`, `APPROVED`, `REJECTED`), `reading_reviews` (`APPROVED`, `REJECTED`), `installations` (`ACTIVE`, `INACTIVE`), `users` (`ACTIVE`, `INACTIVE`), and `energy_initiative_participants` (`INTERESTED`, `WITHDRAWN`).

#### Important Changes (Should Be Fixed for Correct Functionality)
6. **Resolve `users` Address & Avatar Fields:**
   - `RegisterPage` and `ProfilePage` require `address`, `city`, `state`, `pincode` (and `avatarUrl`), which do not exist in `users`. Either drop/make optional on `users` or add columns to `users` / map to `communities`.
7. **Concatenate or Refactor `installations.location` & `description`:**
   - Combine `address, city, state, pincode` into `location` (`VARCHAR(255)`) or add separate columns to `installations`; remove or add `installations.description` and `community_posts.location`.
8. **Connect `emission_factors` Table:**
   - Replace the hardcoded `0.71` in `estimateCo2AvoidedKg()` with live `GET /api/emission-factors` data and add an Emission Factor management panel for Coordinators.
9. **Support Evidence Upload & Activity Logs Persistence (if required):**
   - `SubmitEnergyReading` / `SubmitConsumption` capture `evidenceName` and `ActivityLogs.jsx` displays `activityLogs`, neither of which has a DB table/column. Either store `evidence_url` in `energy_readings` and add `activity_logs` in MySQL, or remove them from the MVP payload.
10. **Replace Mock `AuthContext` & `AppDataContext` Storage with Axios Service Calls:**
    - Wire `apiClient.js` to Spring Boot REST endpoints, replacing `USR-*`/`INS-*` mock IDs with backend `BIGINT` IDs and replacing `notifications.targetRoles` filtering with user-scoped JWT queries.

#### Optional Changes (Improvements That Can Be Done Later)
11. **Add Optional Approval Comments in `PendingReadings.jsx`:**
    - Allow Coordinators to enter optional `review_comments` on approval (not just rejection), matching `reading_reviews.review_comments`.
12. **Add `maxLength` Input Attributes:**
    - Match UI input limits to DB column sizes (`full_name`: 100, `email`: 150, `phone_number`: 15, `installation_name`: 150, `title`: 200).
13. **Expose `self_consumption_kwh` in Analytics & Reading Details:**
    - Display `self_consumption_kwh` on `MyReadingsPage` and `EnergyAnalytics` once collected.

---

## PART 9 – FINAL DELIVERABLE

### **READY FOR BACKEND INTEGRATION?**

**Assessment: NOT YET READY (Requires Structural Alignment First)**

While the `frontend/` UI architecture, routing, role separation, and `apiClient.js` Axios setup are clean and well-structured, **the current `frontend/` data model is NOT directly compatible with `sunshare_db` as-is** due to five blocking structural mismatches:

1. **Missing Community Context (`communities` & `community_members`):** Five core tables (`installations`, `energy_readings`, `community_posts`, `energy_offers`, `energy_requests`) require a `NOT NULL community_id` foreign key, which the frontend does not currently fetch, store, or submit.
2. **Incompatible Exchange Architecture (`opportunities` vs `energy_offers` + `energy_requests` + `energy_allocations`):** `sunshare_db` models a formal 3-table Offer → Request → Allocation pipeline with `reading_id`, `price_per_kwh`, `DATE` windows, and strict status enums, whereas `frontend/` implements a single simplified `opportunities` card model.
3. **Strict `energy_readings` `CHECK` & `DATE` Constraints:** The frontend sends month/year strings, telemetry source names (`'Inverter application'`, `'Electricity bill'`), and `null` generation for members—all of which will be rejected by MySQL `CHECK` and `DATE` constraints unless transformed into `period_start`/`period_end`, `'INSTALLATION'`/`'MEMBER_METER'`, and `generation_kwh = 0`.
4. **Unbacked Frontend Entities (`meters`, `activityLogs`, `users` address/avatar, `evidenceName`):** Several forms collect fields that have no corresponding columns or tables in `sunshare_db`.
5. **Status Enum Mismatches:** Particularly `community_posts` (`'Approved'` vs `'PUBLISHED'`) and mixed-case vs uppercase status strings across tables.

### Exact Action Plan Before Connecting React to Spring Boot
1. Agree with your backend teammate on **Option A** (adapt `frontend/` to use `communities`, `energy_offers`, `energy_requests`, `energy_allocations`, and remove `meters`) or **Option B** (keep the `frontend/` UX and update `sunshare_db` / Spring Boot DTOs to map `opportunities`, `meters`, user addresses, and evidence files).
2. Implement `community_id` selection/hydration in `AuthContext`.
3. Add a DTO mapper layer in `frontend/src/services/` to convert `(month, year)` → `(period_start, period_end)`, address fields → `location`, Member `generation_kwh: 0`, `reading_source` enums, and uppercase status values (`PUBLISHED`, `APPROVED`, `PENDING`, `REJECTED`).
4. Replace `localStorage` CRUD in `AppDataContext` and `AuthContext` with `apiClient` calls using `BIGINT` IDs.
