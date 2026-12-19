# SunShare – Community Renewable Energy Exchange

**Category:** Renewable Energy · Sustainability · Community Energy Management

SunShare is a community-based renewable energy **information, analysis, and coordination platform** built with **Java Spring Boot (JDBC)**, **React (Vite)**, and **MySQL**. It helps prosumers, community members, and cooperative coordinators monitor solar electricity generation, track household consumption, validate meter readings, analyse potential surplus energy, and coordinate community energy opportunities.

> **Important Scope Clarification:**  
> SunShare is an **information, analysis, and coordination platform**—it does **not** physically transfer electricity between locations, control solar inverters or electricity meters, perform grid switching, trade electricity, or settle utility bills. Any surplus or matching opportunity identified by SunShare is informational and requires external electrical infrastructure, utility arrangements, and regulatory approvals outside the platform.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [User Roles and Responsibilities](#4-user-roles-and-responsibilities)
5. [Key Features and Modules](#5-key-features-and-modules)
6. [Technology Stack](#6-technology-stack)
7. [Authentication and Security Architecture](#7-authentication-and-security-architecture)
8. [System Architecture](#8-system-architecture)
9. [Database Design](#9-database-design)
10. [Energy Calculation and Business Logic](#10-energy-calculation-and-business-logic)
11. [Application Workflow](#11-application-workflow)
12. [Project Folder Structure](#12-project-folder-structure)
13. [Installation and Setup Instructions](#13-installation-and-setup-instructions)
14. [API Documentation](#14-api-documentation)
15. [Screenshots and User Interface](#15-screenshots-and-user-interface)
16. [Testing and Validation](#16-testing-and-validation)
17. [Advantages and Benefits](#17-advantages-and-benefits)
18. [Limitations](#18-limitations)
19. [Future Enhancements](#19-future-enhancements)
20. [Hackathon Demonstration Scenario](#20-hackathon-demonstration-scenario)
21. [Contributors](#21-contributors)
22. [License](#22-license)

---

## 1. Project Overview

Many households and small businesses with rooftop solar installations generate more electricity than they consume during peak daylight hours, while nearby farms, clinics, and residences experience higher electricity demand. SunShare centralizes energy reporting, coordinator verification, surplus analysis, and community initiative tracking in one role-based web application.

---

## 2. Problem Statement

1. **Limited Visibility:** Solar households often lack clear monthly visibility into generation versus consumption patterns.
2. **Undocumented Surplus:** Potential renewable surplus is rarely analysed or documented consistently.
3. **Disconnected Demand:** Nearby consumers have limited awareness of local renewable energy opportunities.
4. **Fragmented Records:** Energy data is scattered across inverter apps, utility bills, and manual logs.
5. **No Central Community Hub:** Communities lack a shared platform to track renewable participation.
6. **Difficult Coordination:** Group purchasing, shared solar, and energy-saving drives are hard to organize without a common board.
7. **Unverified Data:** Raw user-submitted readings require validation and coordinator approval before powering official community analytics.

SunShare addresses these challenges by enforcing a status-driven reading workflow (`PENDING` → `APPROVED` / `REJECTED`), validating physical capacity and period overlaps, and aggregating only verified `APPROVED` records for official dashboards and reports.

---

## 3. Project Objectives

- Provide a centralized platform for community renewable energy information.
- Allow prosumers to register and manage solar installations (`capacity_kw`, type, location, commissioning date).
- Allow prosumers and community members to submit generation and consumption readings in kWh.
- Validate readings for overlaps, energy consistency, and physical capacity limits before coordinator approval.
- Identify potential surplus energy and coordination opportunities from `APPROVED` readings.
- Provide personal and community-level dashboards, trends, and CSV/PDF reports.
- Enable community members to propose and join sustainability initiatives.
- Estimate avoided CO₂e emissions using configured `emission_factors` with explicit units and sources.

---

## 4. User Roles and Responsibilities

### 4.1 Prosumer (`PROSUMER`)
A user who both generates solar electricity and consumes electricity:
- Register, log in, and manage personal profile.
- Register, view, edit, and delete own solar installations.
- Submit `INSTALLATION` energy readings (generation, consumption, grid import/export, self-consumption) and track approval status.
- View personal energy analytics, reading completeness, and potential surplus.
- Create and manage surplus energy offers (`AVAILABLE` / `CANCELLED`) backed by verified `APPROVED` grid export.
- Create and participate in community initiatives.

### 4.2 Community Member (`MEMBER`)
An electricity consumer without a registered solar installation:
- Register, log in, and manage personal profile.
- Submit `MEMBER_METER` consumption readings (`installation_id = NULL`, `generation_kwh = 0`).
- View personal consumption analytics and reading review remarks.
- Browse `AVAILABLE` community energy offers and submit `energy_requests`.
- Participate in community initiatives and view notifications.

### 4.3 Cooperative Coordinator (`COORDINATOR`)
A community administrator overseeing verification and coordination:
- Access the Coordinator Control Center and community-level analytics.
- Review `PENDING` readings, inspect details, and `APPROVED` / `REJECTED` them with comments (`reading_reviews`).
- Manage communities, user account statuses (`ACTIVE` / `INACTIVE`), and installations.
- Approve/reject `energy_requests` and create transactional `energy_allocations` matching offers and requests.
- Moderate `community_posts` (`PUBLISHED` / `REJECTED` / `CLOSED`), configure `emission_factors`, and export CSV/PDF reports.

### Role Permissions Matrix

| Capability | Prosumer | Community Member | Coordinator |
|---|:---:|:---:|:---:|
| Register / Login / Update Own Profile | Yes | Yes | Yes |
| Register & Manage Own Installations | Yes | No | Yes (All) |
| Submit `INSTALLATION` Readings | Yes | No | Yes |
| Submit `MEMBER_METER` Readings | Yes | Yes | Yes |
| Approve / Reject Readings (`reading_reviews`) | No | No | Yes |
| Create Surplus Energy Offers | Yes | No | Yes |
| Submit Energy Requests | Yes | Yes | Yes |
| Create / Manage Energy Allocations | No | No | Yes |
| View Full User Directory (`/api/users`) | No | No | Yes |
| View Minimal Display Directory (`/api/users/directory`) | Yes | Yes | Yes |
| Moderate Community Posts & Emission Factors | No | No | Yes |

---

## 5. Key Features and Modules

| Module | Feature | Implementation Status | Notes |
|---|---|---|---|
| **5.1 User Auth & Management** | Registration, Login, BCrypt, HMAC-SHA256 Token, RBAC, User Directory Privacy | **Implemented** | Custom HMAC-SHA256 Bearer tokens via `AuthTokenService` + `AuthInterceptor`; `GET /api/users` restricted to `COORDINATOR`, `/api/users/directory` returns `{ userId, displayName }` only. |
| **5.2 Solar Installation Mgmt** | Register, View, Edit, Delete Installations with Ownership Checks | **Implemented** | Enforces positive `capacity_kw`, `PROSUMER`/`COORDINATOR` role, and owner verification. |
| **5.3 Energy Reading Mgmt** | Submit `INSTALLATION` & `MEMBER_METER` Readings (`1 unit = 1 kWh`) | **Implemented** | Manual submission from inverter apps, meters, or bills (no direct hardware/smart-meter API integration). |
| **5.4 Reading Validation & Approval** | Overlap Check, Capacity Ceiling (`capacityKw * 24 * days`), `gridExport <= generation`, Coordinator Review | **Implemented** | Uses `PENDING`, `APPROVED`, `REJECTED` statuses; coordinator reviews persist in `reading_reviews` transactionally and trigger notifications. |
| **5.5 Personal Energy Dashboard** | Approved Generation, Consumption, Potential Surplus, Monthly Charts | **Implemented** | Prosumer & Member dashboards with Recharts visualizations. |
| **5.6 Community Energy Dashboard** | Community Totals, Monthly Trends, Participation, Approval Breakdown | **Implemented** | Aggregated in MySQL via `AnalyticsDAO` strictly from `APPROVED` readings. |
| **5.7 Potential Opportunity Matching** | Offers (`energy_offers`), Requests (`energy_requests`), Allocations (`energy_allocations`) | **Implemented** | Informational coordination records with row-level `FOR UPDATE` locking; does not transfer physical electricity. |
| **5.8 Community Opportunity Board** | Create, View, Moderate Posts & Express Interest (`INTERESTED`/`WITHDRAWN`) | **Implemented** | Supports group purchasing, shared solar, battery storage, energy-saving, and awareness categories. |
| **5.9 Environmental Impact Analysis** | Estimated CO₂e Avoided from `emission_factors` | **Implemented** | Uses configured regional factors (`kg CO2e/kWh`); displays `"Not Configured"` when no factor exists. |
| **5.10 Reports & Notifications** | CSV/PDF Report Exports (`jspdf`) & In-App Notifications (`READ`/`UNREAD`) | **Implemented** | Email/SMS/push notifications are **Planned / Future Enhancement**. |
| **5.11 Optional Insights & Weather** | AI/ML Insights (`/api/ai/**`) & WeatherAPI.com Context (`/api/weather/current`) | **Implemented (Optional)** | Requires running the optional Python FastAPI service (`datasets/sunshare-ml/`) and setting `WEATHER_API_KEY`. |

---

## 6. Technology Stack

### Frontend
- **React** `19.3.1` & **Vite** `8.4.3`
- **React Router DOM** `7.18.8` — Role-guarded client-side routing (`ProtectedRoute.jsx`)
- **Axios** `1.22.0` — REST API client with `Authorization: Bearer` request interceptor
- **Recharts** `3.11.3` — Bar, Line, Area, and Pie charts
- **Lucide React** `1.94.0` — UI icons
- **jsPDF** `4.2.1` & **jspdf-autotable** `5.0.9` — PDF & CSV report exports
- **Oxlint** `1.97.0` — Frontend static linting

### Backend
- **Java 17** & **Spring Boot** `4.2.0`
- **Spring Web MVC** (`spring-boot-starter-webmvc`) — REST controllers & `HandlerInterceptor`
- **Spring JDBC** (`spring-boot-starter-jdbc`) — `JdbcTemplate` queries and `@Transactional` services
- **Spring Validation** (`spring-boot-starter-validation`)
- **Spring Security Crypto** (`spring-security-crypto`) — `BCryptPasswordEncoder`

### Database
- **MySQL 8** (`sunshare_db`) via **MySQL Connector/J** & **JDBC**

### Development Tools
- Maven Wrapper (`mvnw` / `mvnw.cmd`), Git & GitHub, MySQL Workbench, VS Code / Spring Tools For Eclipse, Browser Developer Tools.

---

## 7. Authentication and Security Architecture

SunShare uses a **custom signed-token mechanism based on HMAC-SHA256** (not standard JWT and not `spring-boot-starter-security` filter chains).

| Technology | Purpose |
|---|---|
| **BCrypt** | Password hashing (`BCryptPasswordEncoder` in `UserService`) so raw passwords are never stored in MySQL |
| **HMAC-SHA256** | Custom token signing and constant-time verification (`AuthTokenService`) |
| **Bearer Token** | Sent by Axios in the `Authorization: Bearer <token>` header |
| **ThreadLocal** | `AuthContextHolder` stores `AuthenticatedUser(userId, role)` for the active request and clears it in `afterCompletion()` |
| **AuthInterceptor** | `HandlerInterceptor` validating token signature, 24-hour expiration, and `ACTIVE` user status in MySQL |
| **RBAC** | Controller-level role checks (`PROSUMER`, `MEMBER`, `COORDINATOR`) and resource ownership verification |
| **CORS** | Configured in `CorsConfig.java` for `http://localhost:5173` (`GET, POST, PUT, PATCH, DELETE, OPTIONS`) |
| **Session Storage** | Frontend stores the signed-in user object and `authToken` in `sessionStorage` (`sunshare_auth_user`) |

> **Security Note:** `sessionStorage` is accessible to JavaScript in the browser tab and does not provide the same XSS protection as `HttpOnly` cookies. Token TTL is 24 hours (`86400` seconds). Unless `sunshare.auth.token-secret` is configured, `AuthTokenService` generates a random 256-bit key per JVM startup.

### Authentication Flow

```mermaid
flowchart TD
    A[User Login] --> B[Backend Credential Verification]
    B --> C[BCrypt Password Verification]
    C --> D[Generate Custom HMAC-SHA256 Signed Token]
    D --> E[Return User + authToken to Frontend]
    E --> F[Store Token in Session Storage]
    F --> G[Send API Request with Bearer Token]
    G --> H[AuthInterceptor]
    H --> I[Validate Signature and 24h Expiry]
    I --> J[Verify ACTIVE User in MySQL]
    J --> K[Store User Context in ThreadLocal]
    K --> L[RBAC and Ownership Check]
    L --> M[Protected API Response]
```

---

## 8. System Architecture

```mermaid
flowchart TD
    A[Users: Prosumer / Community Member / Coordinator] --> B[React + Vite Frontend]
    B -->|Axios + Bearer Token| C[Spring Boot REST Controllers]
    C --> D[AuthInterceptor + AuthContextHolder]
    D --> E[Service Layer + Business Validations]
    E --> F[DAO Layer / Spring JdbcTemplate]
    F -->|JDBC| G[(MySQL sunshare_db)]
    G --> F
    F --> E
    E --> C
    C --> B
```

---

## 9. Database Design

Verified from [sunshare_backup.sql](file:///c:/Users/noore/OneDrive/Desktop/Java%20FullStack/SunShare-Hackathon/sunshare_backup.sql) (`sunshare_db`):

| Table | Purpose | Primary Key | Key Foreign Keys & Constraints |
|---|---|---|---|
| `users` | Accounts & roles | `user_id` | `UNIQUE (email)`, `CHECK (role IN ('PROSUMER','MEMBER','COORDINATOR'))` |
| `communities` | Energy cooperatives | `community_id` | `coordinator_id → users(user_id)` |
| `community_members` | User memberships | `membership_id` | `community_id → communities`, `user_id → users`, `UNIQUE (community_id, user_id)` |
| `installations` | Solar PV assets | `installation_id` | `user_id → users`, `community_id → communities`, `CHECK (capacity_kw > 0)` |
| `energy_readings` | Monthly/period readings | `reading_id` | `user_id → users`, `installation_id → installations` (`NULL` for `MEMBER_METER`), `community_id → communities`, `CHECK (period_end >= period_start)`, non-negative kWh checks |
| `reading_reviews` | Coordinator audit trail | `review_id` | `reading_id → energy_readings`, `coordinator_id → users`, `CHECK (review_status IN ('APPROVED','REJECTED'))` |
| `energy_offers` | Prosumer surplus offers | `offer_id` | `user_id`, `installation_id`, `community_id`, `reading_id`, `CHECK (offered_kwh > 0)` |
| `energy_requests` | Member energy requests | `request_id` | `user_id`, `community_id`, `CHECK (requested_kwh > 0)` |
| `energy_allocations` | Coordination matches | `allocation_id` | `offer_id → energy_offers`, `request_id → energy_requests`, `CHECK (allocated_kwh > 0)` |
| `community_posts` | Initiative board posts | `post_id` | `community_id`, `created_by → users`, `CHECK (post_status IN ('PENDING','PUBLISHED','REJECTED','CLOSED'))` |
| `energy_initiative_participants` | Post participation | `participation_id` | `post_id → community_posts`, `user_id → users`, `UNIQUE (post_id, user_id)` |
| `emission_factors` | Regional CO₂e factors | `factor_id` | `CHECK (factor_value >= 0)`, `effective_from`, `effective_to` |
| `notifications` | In-app user alerts | `notification_id` | `user_id → users`, `is_read` |

```mermaid
erDiagram
    USERS ||--o{ INSTALLATIONS : owns
    USERS ||--o{ ENERGY_READINGS : submits
    USERS ||--o{ READING_REVIEWS : reviews
    COMMUNITIES ||--o{ INSTALLATIONS : hosts
    COMMUNITIES ||--o{ ENERGY_READINGS : tracks
    INSTALLATIONS ||--o{ ENERGY_READINGS : records
    ENERGY_READINGS ||--o{ READING_REVIEWS : audited_by
    ENERGY_READINGS ||--o{ ENERGY_OFFERS : backs
    ENERGY_OFFERS ||--o{ ENERGY_ALLOCATIONS : matched_in
    ENERGY_REQUESTS ||--o{ ENERGY_ALLOCATIONS : fulfilled_by

    USERS {
        bigint user_id PK
        varchar full_name
        varchar email
        varchar role
        varchar account_status
    }
    INSTALLATIONS {
        bigint installation_id PK
        bigint user_id FK
        bigint community_id FK
        varchar installation_name
        decimal capacity_kw
    }
    ENERGY_READINGS {
        bigint reading_id PK
        bigint user_id FK
        bigint installation_id FK
        varchar reading_source
        date period_start
        date period_end
        decimal generation_kwh
        decimal consumption_kwh
        varchar status
    }
    READING_REVIEWS {
        bigint review_id PK
        bigint reading_id FK
        bigint coordinator_id FK
        varchar review_status
        text review_comments
    }
```

---

## 10. Energy Calculation and Business Logic

### 10.1 Potential Surplus Energy
Computed in `SurplusEnergyDAO` and `AnalyticsDAO` strictly from `APPROVED` readings:
$$\text{Potential Surplus (kWh)} = \sum \max(\text{generation\_kwh} - \text{consumption\_kwh},\ 0)$$
*(Example: `50 kWh` generation − `30 kWh` consumption = `20 kWh` potential surplus. Potential surplus is an estimate and may differ from `grid_export_kwh`.)*

### 10.2 Energy Units & Plausibility
- **kW** = Rated solar power capacity (`installations.capacity_kw`).
- **kWh** = Electrical energy generated or consumed over a reporting period (`1 electricity unit = 1 kWh`).
- **Physical Capacity Bound (`EnergyReadingService`):** Rejects `INSTALLATION` readings where $\text{generation\_kwh} > \text{capacity\_kw} \times 24 \times \text{days}$, and logs a warning if $\text{generation\_kwh} > \text{capacity\_kw} \times 10 \times \text{days}$.
- **Consistency Checks:** `grid_export_kwh <= generation_kwh` and `self_consumption_kwh <= generation_kwh`.

---

## 11. Application Workflow

```mermaid
flowchart LR
    P1[Prosumer Registers Installation] --> P2[Submits Reading - PENDING]
    M1[Member Submits Consumption - PENDING] --> C1[Coordinator Reviews Queue]
    P2 --> C1
    C1 -->|APPROVED| A1[Official Analytics & Surplus Updated]
    C1 -->|REJECTED + Reason| N1[Notification Sent to User]
    A1 --> O1[Prosumer Creates Offer from Verified Export]
    M1 --> R1[Member Submits Request]
    O1 --> C2[Coordinator Creates Allocation]
    R1 --> C2
```

---

## 12. Project Folder Structure

```text
SunShare-Hackathon/
├── src/
│   ├── main/
│   │   ├── java/com/sample/sunshare/
│   │   │   ├── SunshareApplication.java      # Spring Boot entry point
│   │   │   ├── config/                       # CorsConfig, GlobalExceptionHandler
│   │   │   ├── controller/                   # REST Controllers (/api/**)
│   │   │   ├── dao/                          # JdbcTemplate Repositories
│   │   │   ├── dto/                          # UserDirectoryDTO, UserAdminDTO, UserProfileDTO
│   │   │   ├── model/                        # Domain POJOs matching MySQL tables
│   │   │   ├── security/                     # AuthInterceptor, AuthContextHolder, exceptions
│   │   │   └── service/                      # Business logic, AuthTokenService, WeatherService
│   │   └── resources/
│   │       └── application.properties        # Datasource & external service config
│   └── test/java/com/sample/sunshare/        # Unit & MockMvc security/phase tests
├── frontend/
│   ├── public/                               # Static icons
│   ├── src/
│   │   ├── components/                       # StatCard, ChartCard, DataTable, Modal, ProtectedRoute
│   │   ├── context/                          # AuthContext, AppDataContext
│   │   ├── layouts/                          # ProsumerLayout, MemberLayout, CoordinatorLayout
│   │   ├── pages/                            # auth/, prosumer/, member/, coordinator/, common/
│   │   ├── services/                         # Axios API clients (api.js + domain services)
│   │   ├── styles/                           # variables.css, global.css, layout.css, components.css, auth.css
│   │   ├── utils/                            # formatters.js, validators.js, exportUtils.js
│   │   ├── App.jsx                           # Router configuration
│   │   └── main.jsx                          # React entry point
│   ├── package.json
│   └── vite.config.js
├── pom.xml                                   # Maven build (Spring Boot 4.2.0, Java 17)
├── mvnw / mvnw.cmd                           # Maven Wrapper
├── sunshare_backup.sql                       # MySQL schema & baseline data dump
├── seed_demo_data.sql                        # Idempotent demo user/installation seed script
└── README.md
```

---

## 13. Installation and Setup Instructions

### Prerequisites
- **Java JDK 17+** (configured in `pom.xml`)
- **MySQL Server 8.0+**
- **Node.js 18+** & **npm**
- **Git**

### Step 1: Clone the Repository
```bash
git clone https://github.com/SHEIKTASMIYA/SunShare.git
cd SunShare
```

### Step 2: Database Configuration
1. Start MySQL and create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS sunshare_db;
   ```
2. Import the schema dump:
   ```bash
   mysql -u root -p sunshare_db < sunshare_backup.sql
   ```
3. *(Optional)* Load demo users and installations:
   ```bash
   mysql -u root -p sunshare_db < seed_demo_data.sql
   ```

### Step 3: Configure Environment Variables
- **Backend** ([application.properties](file:///c:/Users/noore/OneDrive/Desktop/Java%20FullStack/SunShare-Hackathon/src/main/resources/application.properties)):
  - `DB_USERNAME` — MySQL username (required)
  - `DB_PASSWORD` — MySQL password (required)
  - `SUNSHARE_AUTH_TOKEN_SECRET` *(optional)* — HMAC-SHA256 signing secret
  - `WEATHER_API_KEY` *(optional)* — WeatherAPI.com key
- **Frontend** (`frontend/.env`):
  ```env
  VITE_API_BASE_URL=http://localhost:8080
  ```

### Step 4: Run the Backend (`http://localhost:8080`)
```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
.\mvnw.cmd spring-boot:run
```

### Step 5: Run the Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

### Step 6: Access the Application
Open `http://localhost:5173/login` in your browser.

---

## 14. API Documentation

All `/api/**` endpoints require `Authorization: Bearer <token>` except `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/communities`, and `OPTIONS` preflight requests.

| Category | Method | Endpoint | Purpose | Role |
|---|---|---|---|---|
| **Auth** | `POST` | `/api/auth/register` | Register user & return `authToken` | Public |
| **Auth** | `POST` | `/api/auth/login` | Verify BCrypt password & return `authToken` | Public |
| **Users** | `GET` | `/api/users` | Administrative user list (`UserAdminDTO`) | `COORDINATOR` |
| **Users** | `GET` | `/api/users/directory` | Minimal `{ userId, displayName }` list | Authenticated |
| **Users** | `GET` / `PUT` | `/api/users/{id}` | View (`UserProfileDTO`) / update profile | Self or `COORDINATOR` |
| **Users** | `PUT` | `/api/users/{id}/status` | Activate/deactivate user account | `COORDINATOR` |
| **Users** | `PUT` | `/api/users/{id}/password` | Change password (verifies current password) | Self or `COORDINATOR` |
| **Communities** | `GET` | `/api/communities` | List communities | Public |
| **Communities** | `POST` / `PUT` / `DELETE` | `/api/communities/**` | Manage communities | `COORDINATOR` |
| **Installations** | `GET` | `/api/installations/user/{userId}` | List installations for user | Self or `COORDINATOR` |
| **Installations** | `POST` / `PUT` / `DELETE` | `/api/installations/**` | Create / update / delete installation | `PROSUMER` (owner) or `COORDINATOR` |
| **Readings** | `POST` | `/api/readings` | Submit `INSTALLATION` or `MEMBER_METER` reading | Authenticated (owner) |
| **Readings** | `GET` | `/api/readings/user/{userId}` | View user readings | Self or `COORDINATOR` |
| **Readings** | `GET` | `/api/readings/pending` | View `PENDING` readings queue | `COORDINATOR` |
| **Readings** | `GET` | `/api/readings/quality` | Missing-period & completeness summary | Authenticated (scoped) |
| **Reviews** | `POST` | `/api/reading-reviews` | Approve/reject reading & notify owner | `COORDINATOR` |
| **Offers** | `POST` / `PUT` | `/api/offers/**` | Create/update surplus offer from verified export | `PROSUMER` (owner) or `COORDINATOR` |
| **Requests** | `POST` / `PUT` | `/api/requests/**` | Submit/cancel or approve/reject requests | Owner (create/cancel) or `COORDINATOR` |
| **Allocations** | `POST` / `PUT` | `/api/allocations/**` | Create/update coordination allocations | `COORDINATOR` |
| **Analytics** | `GET` | `/api/analytics/community/{id}` | Approved community totals & surplus | Authenticated |
| **Analytics** | `GET` | `/api/analytics/monthly/{id}` | Approved monthly generation/consumption | Authenticated |
| **Analytics** | `GET` | `/api/analytics/environmental/{id}` | Estimated CO₂e avoided | Authenticated |
| **Surplus** | `GET` | `/api/surplus/user/{userId}` | User estimated surplus from approved readings | Self or `COORDINATOR` |
| **Community Board** | `GET` / `POST` / `PUT` / `DELETE` | `/api/community-posts/**` | Manage & moderate initiative posts | Creator / `COORDINATOR` |
| **Notifications** | `GET` / `PUT` | `/api/notifications/user/{id}`, `/{id}/status` | View & mark notifications `READ`/`UNREAD` | Self or `COORDINATOR` |

---

## 15. Screenshots and User Interface

### Login Page
![Login Page](docs/screenshots/login.png)

### Registration Page
![Registration Page](docs/screenshots/register.png)

### Prosumer Dashboard
![Prosumer Dashboard](docs/screenshots/prosumer-dashboard.png)

### Community Member Dashboard
![Community Member Dashboard](docs/screenshots/member-dashboard.png)

### Coordinator Dashboard
![Coordinator Dashboard](docs/screenshots/coordinator-dashboard.png)

### Solar Installation Management
![Solar Installation Management](docs/screenshots/installations.png)

### Pending Readings & Coordinator Approval
![Pending Reading Approvals](docs/screenshots/pending-readings.png)

### Energy Analytics
![Prosumer Energy Analytics](docs/screenshots/analytics.png)

### Community Opportunity Board
![Community Initiatives Board](docs/screenshots/community-board.png)
<img width="505" height="517" alt="image" src="https://github.com/user-attachments/assets/9bb11406-b23b-41b1-a82a-301467b1e163" />


### Registration Page
<img width="1600" height="768" alt="image" src="https://github.com/user-attachments/assets/999773f4-56c7-4270-aff0-09e973152f89" />


### Prosumer Dashboard
<img width="1600" height="866" alt="image" src="https://github.com/user-attachments/assets/712b7d1c-d5d0-4762-a3d0-ecd972bbccd5" />


### Community Member Dashboard
<img width="1600" height="862" alt="image" src="https://github.com/user-attachments/assets/a0ba9fd3-ec54-4c8d-864f-82919275a3ad" />


### Coordinator Dashboard
<img width="1600" height="861" alt="image" src="https://github.com/user-attachments/assets/e070b838-3e3f-4b71-9412-789ada334207" />


### Solar Installation Management
<img width="1600" height="862" alt="image" src="https://github.com/user-attachments/assets/10a6c4e4-2cbc-4d9a-a2aa-50e0f21b8ff6" />


### Pending Readings & Coordinator Approval
<img width="1600" height="798" alt="image" src="https://github.com/user-attachments/assets/fc9bd5bb-be2f-4a70-85c6-88206544b526" />


### Energy Analytics
<img width="1600" height="856" alt="image" src="https://github.com/user-attachments/assets/83101c37-e47b-46ab-bbe2-a5bd0a1f851c" />


### Community Opportunity Board
<img width="1600" height="860" alt="image" src="https://github.com/user-attachments/assets/09fdc831-f75a-4488-ab1c-662b9fe52b12" />


---

## 16. Testing and Validation

Verified automated checks in this repository:
- **Backend Unit & MockMvc Tests:**
  ```bash
  ./mvnw test -Dtest=Phase3DataQualityTest,Phase2EnergyManagementTest,UserControllerPrivacyTest,AuthSecurityIntegrationTest,AuthTokenServiceTest,WeatherServiceTest
  ```
  Covers registration/login (`401`/`200`), token expiry (`401`), role/ownership enforcement (`403`), user directory privacy, reading overlap/capacity/consistency rules, missing-period completeness, offer/request limits, and allocation row-locking.
- **Frontend Lint & Production Build:**
  ```bash
  cd frontend
  npm run lint
  npm run build
  ```

---

## 17. Advantages and Benefits

- Centralizes solar generation and household consumption records in one relational database.
- Prevents unverified or physically impossible readings from skewing community analytics.
- Increases transparency with auditable `reading_reviews` records and in-app notifications.
- Helps communities identify surplus opportunities and coordinate sustainability initiatives.

---

## 18. Limitations

- **No Physical Electricity Transfer:** SunShare does not switch circuits, meter hardware, or settle utility bills.
- **Manual Meter Entry:** Readings are entered manually from inverter apps or utility bills; no live smart-meter or inverter hardware integration exists.
- **Estimated Environmental Impact:** CO₂e avoided figures depend on configured `emission_factors` and approved generation readings.
- **Data Accuracy Dependency:** Analytics quality depends on accurate user submissions and timely coordinator review.

---

## 19. Future Enhancements

1. Direct smart-meter and solar inverter API telemetry ingestion.
2. Automated billing/credit settlement integration with authorized utility programs.
3. Geographic map-based community opportunity matching.
4. Email/SMS/push notification delivery channels.
5. Dedicated mobile companion app for field reading verification.

---

## 20. Hackathon Demonstration Scenario

1. A **Prosumer** logs in, registers a `5.0 kW` rooftop solar installation, and submits a monthly reading showing `50 kWh` solar generation and `0 kWh` household consumption (`50 kWh` potential surplus).
2. A **Cooperative Coordinator** reviews the `PENDING` reading and marks it `APPROVED` in `reading_reviews`.
3. A nearby **Farm / Community Member** submits an energy request for `20 kWh`.
4. The **Prosumer** creates an `energy_offer` backed by their verified export, and the **Coordinator** records an `energy_allocation` for `20 kWh`—demonstrating how SunShare identifies and coordinates local renewable opportunities without claiming physical electricity transfer.

---

## 21. Contributors

Observed from repository commit history (`git log`):
- **Fathima**
- **Sahitya**
- **SHEIK TASMIYA**

*(Update with full academic details, roll numbers, and individual module responsibilities as needed.)*

---

## 22. License

No `LICENSE` file is currently present in the repository. Add a `LICENSE` file if you wish to publish under an open-source license.
