# Restaurant Booking and Food Ordering System

This is a full-stack web application for a Restaurant Booking and Food Ordering System. It is built using React (Vite) on the frontend, Node.js (Express) on the backend, and MySQL for the database.

## Project Structure

```text
restomanager/
├── backend/                  # Node.js + Express backend
│   ├── config/              # Configuration files (database, JWT, etc.)
│   ├── controllers/         # Request handlers for routes
│   ├── middleware/          # Express middlewares (auth, validation, etc.)
│   ├── models/              # Database models and queries
│   ├── routes/              # Express API route definitions
│   ├── services/            # Business logic layer
│   ├── utils/               # Helper functions
│   ├── .env.example         # Example backend environment variables
│   ├── index.js             # Entry point for the server
│   └── package.json         # Backend package setup
│
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # React context providers (auth, cart, etc.)
│   │   ├── hooks/           # Custom React hooks
│   │   ├── layouts/         # Layout components (Navbar, Sidebar, etc.)
│   │   ├── pages/           # Page components
│   │   ├── routes/          # React Router setup
│   │   ├── services/        # API integration layer
│   │   ├── index.css        # Tailwind CSS and global styling
│   │   ├── main.jsx         # App entry point
│   │   └── App.jsx          # Root component
│   ├── .env.example         # Example frontend environment variables
│   ├── tailwind.config.js   # Tailwind configuration
│   ├── postcss.config.js    # PostCSS configuration
│   └── package.json         # Frontend package setup
│
├── package.json             # Root package.json for workspace orchestration
└── README.md                # Project documentation
```

## Getting Started

### Prerequisites
- Node.js (v16+ recommended)
- MySQL database instance

### Installation

1. Clone or download the repository.
2. From the root directory, run the following command to install all root, backend, and frontend dependencies:
   ```bash
   npm run install-all
   ```

### Environment Configuration

1. **Backend**:
   - Copy `backend/.env.example` to `backend/.env`
   - Fill in your database configuration and JWT secret key.

2. **Frontend**:
   - Copy `frontend/.env.example` to `frontend/.env`
   - Set the `VITE_API_URL` to point to the backend server (typically `http://localhost:5000/api`).

### Running the Application

To run both the backend server and the frontend development server concurrently, run the following command in the root folder:
```bash
npm run dev
```

- **Frontend**: Runs on `http://localhost:5173`
- **Backend API**: Runs on `http://localhost:5000`

## CI/CD & AWS Deployment

This project is set up with automated Continuous Integration (CI) and Continuous Deployment (CD) pipelines using **GitHub Actions** and **Docker**.

### 1. Backend Docker Container
We have containerized the backend server using Docker. The Docker configuration is located at [backend/Dockerfile](file:///d:/restomanager/backend/Dockerfile). This image is ready to be built and run on container services like AWS App Runner, ECS, or local Docker hosts.

### 2. GitHub Actions Workflow
The workflow file is configured at [.github/workflows/build-test-deploy.yml](file:///d:/restomanager/.github/workflows/build-test-deploy.yml). It does the following:
*   **On Pull Request & Push to `main`**: Automatically runs code compilation checks, installs packages, and tests/builds both backend and frontend.
*   **On Push to `main` (Merge)**: Triggers the deploy job to push the frontend static build to AWS S3 and package/deploy the backend container to AWS.

### 3. Deploying to AWS
To activate automated deployments, you must add the following **Repository Secrets** in your GitHub repository (`Settings -> Secrets and variables -> Actions`):

| Secret Name | Description |
| :--- | :--- |
| `AWS_ACCESS_KEY_ID` | Your AWS IAM access key ID |
| `AWS_SECRET_ACCESS_KEY` | Your AWS IAM secret access key |
| `AWS_REGION` | The target AWS region (e.g. `us-east-1`) |
| `AWS_S3_BUCKET_NAME` | The S3 bucket name for hosting your frontend |
| `AWS_EB_APP_NAME` | The AWS Elastic Beanstalk application name for the backend |
| `AWS_EB_ENV_NAME` | The AWS Elastic Beanstalk environment name for the backend |

*Note: If these secrets are not configured, the GitHub Actions run will safely build and check your code, but skip the deployment step.*
