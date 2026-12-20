# Strelema – Constituency Operations Dashboard

**Strelema** is a web-based constituency management system designed to help administrators and coordinators monitor constituency activities, manage citizen grievances, and track their resolution through a centralized dashboard.

## 1. Key Features

- **Interactive Dashboard:** Displays key performance indicators, ward-wise statistics, and grievance analytics.
- **Grievance Management:** Register, view, search, filter, and manage citizen complaints.
- **Grievance Tracking:** Monitor grievance progress through Pending, In Progress, and Resolved statuses.
- **Draft Recovery:** Automatically saves incomplete grievance forms locally to prevent data loss.
- **Authentication:** Secure login using JWT-based authentication.
- **Role-Based Access:** Provides different access levels for Admin, Coordinator, and Viewer roles.
- **Duplicate Prevention:** Uses idempotency mechanisms to prevent duplicate grievance submissions.
- **Data Visualization:** Displays grievance statistics through charts, including bar and pie charts.

## 2. Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Backend | Node.js, Express.js |
| Database | SQLite |
| Authentication | JWT, bcryptjs |
| Testing | Jest, Supertest |
| Deployment | Vercel (Frontend) |

## 3. System Architecture

Strelema follows a layered architecture to separate frontend presentation, backend processing, and database operations.

- **Frontend:** Provides the dashboard, grievance forms, and management interface.
- **Backend:** Handles API requests, authentication, validation, and business logic.
- **Routes:** Define the REST API endpoints.
- **Controllers:** Handle incoming requests and responses.
- **Services:** Manage application-level business logic.
- **Repositories:** Handle database operations.
- **Middleware:** Manages authentication and access control.
- **Database:** SQLite stores application and grievance records.

## 4. Project Structure

```text
Strelema/
├── frontend/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── middleware/
│   └── tests/
└── README.md
```

## 5. Application Workflow

1. The user logs into the application.
2. The dashboard displays constituency-level information and grievance statistics.
3. Authorized users register new citizen grievances.
4. Incomplete forms can be saved as drafts and recovered later.
5. Submitted grievances are processed by the backend and stored in the database.
6. Users can search, filter, and track grievances.
7. Authorized users update grievance statuses as issues progress toward resolution.
8. Dashboard analytics reflect grievance information.

## 6. Installation and Setup

### Prerequisites

- Node.js
- npm
- Git

### Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Strelema
```

### Backend Setup

```bash
cd backend
npm install
```

Configure the required environment variables using the provided `.env.example` file, if available.

Start the backend:

```bash
npm run dev
```

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

## 7. Testing

Run backend tests using:

```bash
cd backend
npm test
```

The project uses Jest and Supertest for backend testing.

## 8. Deployment

- **Frontend:** Can be deployed using Vercel.
- **Backend:** Requires a Node.js-compatible hosting platform.
- **Database:** Configure persistent storage for SQLite when deploying the backend.

Set the frontend API base URL to the deployed backend URL rather than localhost.

## 9. Project Objective

The objective of Strelema is to provide a centralized and structured platform for constituency operations, improve grievance tracking, support accountability, and make administrative decision-making more data-driven.
