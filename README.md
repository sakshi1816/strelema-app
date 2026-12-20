# Strelema – Constituency Operations Dashboard

A full-stack web application designed to manage constituency operations, monitor ward-level statistics, and track citizen grievances through a centralized dashboard.

## Features

- **Interactive Dashboard:** KPI cards, ward-wise statistics, bar charts, and pie charts.
- **Grievance Management:** Register, search, filter, and track citizen complaints.
- **Draft Recovery:** Automatically saves incomplete forms using localStorage.
- **Authentication:** JWT-based authentication and role-based access control.
- **Duplicate Prevention:** Idempotency mechanism to prevent duplicate grievance submissions.
- **REST API:** Structured backend architecture for managing application data.

## Tech Stack

- **Frontend:** React.js, Vite, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** SQLite
- **Authentication:** JWT, bcryptjs
- **Testing:** Jest, Supertest
- **Deployment:** Vercel (Frontend)

## Project Structure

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

## Installation

**1. Clone the repository**

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <PROJECT_FOLDER>
```

**2. Setup Backend**

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example`, configure the required variables, and run:

```bash
npm run seed
npm run dev
```

**3. Setup Frontend**

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Testing

```bash
cd backend
npm test
```

## Deployment

The frontend can be deployed through Vercel by connecting the GitHub repository, selecting `frontend` as the root directory, and configuring the Vite build settings. The backend must be hosted separately.

## Objective

To simplify constituency operations through centralized grievance management, secure data handling, and interactive analytics.
