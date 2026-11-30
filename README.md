# InsightPro – Data Analytics & Business Intelligence Dashboard

A full-stack Business Intelligence platform for managing datasets, analysing sales performance, creating dashboards, monitoring KPIs, and generating downloadable reports.

## Overview

InsightPro is a web-based analytics application built with React, Node.js, Express, and PostgreSQL. It provides authenticated access to business data and interactive visualizations to support data-driven decision-making.

## Features

### Authentication & Security
- User registration and login
- Password hashing using bcrypt
- JWT-based authentication
- Protected frontend routes
- Role-based access control for administrators and analysts

### Dashboard Management
- Create, view, update, and delete dashboards
- Dashboard ownership and access permissions
- Dashboard overview with platform statistics
- Dashboard widget management
- Analytics API for dashboard widgets

### Dataset Management
- Upload CSV and Excel (XLSX) files
- Store dataset metadata and imported records in PostgreSQL
- View dataset details and tabular previews
- Paginated dataset-row retrieval
- Dataset analysis and aggregation

### Data Analytics
- Calculate total, average, minimum, and maximum values
- Group numerical results by selected columns
- Filter analysis by date range
- Interactive bar, line, pie, and doughnut charts

### Data Source Management
- Manage CSV, Excel, API, and database source definitions
- Create, update, view, and delete data sources
- Manage source status

### KPI Management
- Create and manage KPI definitions
- Configure formulas, targets, units, and descriptions
- Associate KPIs with datasets

### Reports Management
- Generate PDF, CSV, and Excel reports
- Download generated reports
- View report history
- Delete generated reports

**Current report limitation:** Report exports currently contain dashboard metadata and widget configuration information. They do not yet include the underlying dataset rows or rendered chart visualizations.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite |
| Routing | React Router |
| Charts | Chart.js, react-chartjs-2 |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| File Upload | Multer |
| CSV Processing | csv-parse |
| Excel Processing | ExcelJS |
| PDF Generation | PDFKit |
| API Communication | Fetch API |

## Project Structure

```text
data-analytics-& Business_Intelligence_dashboard/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/
│   ├── utils/
│   ├── uploads/
│   ├── reports/
│   │   └── generated/
│   ├── database/
│   ├── .env
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── charts/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env
│   └── package.json
│
├── database/
│   ├── schema.sql
│   └── migrations/
│       └── 001_create_dataset_rows.sql
│
├── screenshots/
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the application:

- Node.js (20.19+ or 22.12+ recommended)
- npm
- PostgreSQL
- Git
- A modern web browser

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd data-analytics-&\ Business_Intelligence_dashboard
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Set up PostgreSQL

Create the database and application user.

Open PostgreSQL:

```bash
sudo -u postgres psql
```

Execute the following SQL, replacing the password placeholder with a strong private password:

```sql
CREATE USER bi_user WITH PASSWORD 'YOUR_SECURE_PASSWORD';
CREATE DATABASE bi_dashboard OWNER bi_user;
```

Exit PostgreSQL:

```sql
\q
```

Apply the database schema from the project root:

```bash
psql -U bi_user -d bi_dashboard -h localhost -f database/schema.sql
```

The schema creates the application's main tables:

- users
- data_sources
- datasets
- dataset_rows
- dashboards
- dashboard_widgets
- kpi_definitions
- reports

If the database or user already exists, do not create them again.

### 3. Configure the backend

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the backend directory:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=bi_dashboard
DB_USER=bi_user
DB_PASSWORD=YOUR_SECURE_PASSWORD

JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=1d
```

Use a strong, randomly generated JWT secret. Never commit the actual `.env` file.

Start the backend:

```bash
npm start
```

The API will run at:

```text
http://localhost:5000
```

### 4. Configure the frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside `frontend`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

## API Endpoints

All application modules except the health endpoint require authentication where protected by the backend.

| Module | Base endpoint | Operations |
|---|---|---|
| Authentication | `/api/auth` | Register, login, current user |
| Dashboard | `/api/dashboard` | Dashboard CRUD, overview, analytics, widgets |
| Datasets | `/api/datasets` | Upload, list, details, rows, analysis |
| Data Sources | `/api/data-sources` | Create, read, update, delete |
| KPIs | `/api/kpis` | Create, read, update, delete |
| Reports | `/api/reports` | Generate, list, download, delete |

### Health Check

```http
GET /api/health
```

Example response:

```json
{
  "success": true,
  "message": "Business Intelligence Dashboard API is running",
  "database": "bi_dashboard",
  "user": "bi_user"
}
```

### Authentication

```http
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

Protected endpoints use a bearer token:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## Production Build

To build the frontend for production:

```bash
cd frontend
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Testing and Verification

The application has been manually tested for:

- Backend health and PostgreSQL connectivity
- User authentication and protected routes
- Dashboard CRUD operations
- Dashboard widget operations
- CSV and XLSX dataset uploads
- Dataset detail and pagination APIs
- Dataset aggregation and date filtering
- Data source CRUD operations
- KPI CRUD operations
- CSV, Excel, and PDF report generation
- Report downloads and deletion
- Frontend production build

Run the frontend build using:

```bash
npm run build
```

## Screenshots

Application screenshots can be added to the `screenshots/` directory.

Example Markdown:

```markdown
![Login Page](screenshots/login.png)

![Dashboard Overview](screenshots/dashboard-overview.png)

![Sales Analytics](screenshots/sales-analytics.png)

![Dataset Management](screenshots/datasets.png)
```

## Security Notes

- Never commit `.env` files, passwords, JWT secrets, or private credentials.
- Use strong database credentials and JWT secrets.
- Keep generated reports and uploaded datasets out of public source control unless intentionally sharing sample data.
- Use HTTPS and production-grade environment configuration when deploying.

## Future Improvements

- Export underlying dataset records and rendered charts in reports
- Advanced dashboard customization
- Additional chart types and analytical operations
- Automated backend and frontend tests
- Production deployment
- Improved reporting and data visualization

## Author

**Your Name**

Developed as a Data Analytics and Business Intelligence Dashboard project.

---

If you find this project useful, feel free to explore the code and suggest improvements.