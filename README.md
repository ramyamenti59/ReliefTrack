# ReliefTrack – Disaster Relief Donation Tracker

ReliefTrack is a student full-stack project for managing disaster-relief campaigns and tracking donations transparently. It includes Donor, NGO and Admin roles, campaign approval, donation records, receipt uploads and impact updates.

> **Demo payment notice:** Donations use a local demo-recording flow. The app records the entered amount in MongoDB and updates the campaign total, but it does **not** connect to a bank, payment gateway or transfer real money. Do not describe demo donations as real payments.

## Features
- Donor and NGO registration/login; Admin login
- Role-based API permissions (Donor / NGO / Admin)
- Campaign browsing and demo donation records
- NGO campaign requests with supporting document upload
- Admin campaign approval/rejection
- NGO expense receipt uploads and Admin verification
- NGO impact updates and donor donation history
- MongoDB persistence and responsive React dashboard

## Requirements
- Node.js 18 or later
- MongoDB Community Server running locally (or a MongoDB Atlas connection string)

## Quick start (Windows)

### 1. Configure the backend environment
Open a terminal in the `backend` folder and copy the example environment file:

```powershell
Copy-Item .env.example .env
```

Open `backend/.env` and replace:
- `ADMIN_EMAIL` with the Admin email you want to use.
- `ADMIN_PASSWORD` with a unique password of at least 12 characters.
- `JWT_SECRET` with a randomly generated secret of at least 32 characters.

Keep `backend/.env` private. It is ignored by Git and must never be uploaded to GitHub. The example file contains placeholders only.

### 2. Start MongoDB
Make sure MongoDB is installed and its service is running. The default database connection is `mongodb://127.0.0.1:27017/relieftrack`. You can change `MONGO_URI` in `backend/.env` if needed.

### 3. Start the backend
Open a terminal in the `backend` folder and run:

```powershell
npm install
npm run dev
```

The backend starts at `http://localhost:5000`. On the first startup, it creates an Admin account using the credentials in `backend/.env`. The password is stored as a bcrypt hash.

**Existing database note:** If an Admin account with the configured email already exists, startup does not overwrite its password. This avoids unexpectedly changing an existing account. Use the existing account password or follow a deliberate password-reset process.

### 4. Start the frontend
Open a **second** terminal in the main project folder (the one containing the root `package.json`) and run:

```powershell
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`.

## Demo workflow
1. Register a Donor account and explore campaigns.
2. Record a demo donation. The amount is saved to MongoDB and added to the campaign total; no real payment is made.
3. Register an NGO account and submit a campaign request with a document.
4. Sign in as Admin and approve/reject the request.
5. Sign in as the NGO and upload expense receipts or publish impact updates.
6. Sign in as Admin to verify/reject submitted receipts.

## GitHub upload
This ZIP is prepared as a clean source folder: it does not include `.git` history, `node_modules`, local `.env` files, or uploaded private documents.

1. Extract the ZIP.
2. Open the extracted `ReliefTrack_Fullstack` folder in VS Code.
3. Create a new **empty** GitHub repository (do not add a README or license on GitHub).
4. In the project folder terminal, run:

```bash
git init
git add .
git status
```

Before committing, confirm that `.env`, `backend/.env`, `node_modules` and uploaded documents are not listed. Then run:

```bash
git commit -m "Initial ReliefTrack project"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the remote URL with your own GitHub repository URL. Never use `git add -f` on private files.

## Important limitations and deployment notes
- Demo donations are records for demonstration only; there is no real payment gateway and no money is transferred.
- Uploaded files are stored locally in `backend/uploads`; they are intentionally excluded from Git commits.
- This is an academic prototype, not a production donation service. Before public deployment, use HTTPS, rate limiting, upload content validation and malware scanning, secure cloud file storage, database backups, and production-grade secrets management.
