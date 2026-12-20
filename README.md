## Deployment on Vercel

The frontend of the Strelema Constituency Operations Dashboard can be deployed using Vercel.

### 1. Push Code to GitHub

Run the following commands from the project root directory:

```bash
git add .
git commit -m "Update dashboard UI and charts"
git push origin main
```

### 2. Deploy on Vercel

1. Visit [Vercel](https://vercel.com/).
2. Log in using your GitHub account.
3. Import the Strelema GitHub repository or open the existing Vercel project.
4. Configure the following build settings:

| Configuration | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

5. Configure the required environment variables.
6. Click **Deploy**.

### 3. Automatic Deployment

Once the GitHub repository is connected to Vercel, every new commit pushed to the configured production branch automatically triggers a new deployment.

### 4. Environment Configuration

Configure the frontend API URL using the appropriate environment variable:

```env
VITE_API_URL=https://your-backend-url
```

Replace the example URL with your actual deployed backend URL.

**Note:** The backend must be hosted separately on a server that supports Node.js and provides access to persistent storage. Vercel frontend deployment alone does not deploy the SQLite database or backend server.

### 5. Verify Deployment

After successful deployment:

- Open the generated Vercel URL.
- Verify that the login page loads.
- Check dashboard analytics and charts.
- Test grievance submission and tracking.
- Verify API connectivity and status updates.

The application is now accessible through its Vercel deployment URL.
