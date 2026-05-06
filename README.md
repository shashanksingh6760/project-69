# 🚀 Team Task Manager

A full-stack, production-ready MERN (MongoDB, Express, React, Node.js) application designed for teams to manage projects, assign tasks, and track productivity with a beautiful, responsive, glassmorphism-inspired UI.

## ✨ Features

- **Role-Based Access Control (RBAC):**
  - **Admins:** Full access to create projects, manage team members, and view all workspace metrics.
  - **Members:** Focused view showing only assigned tasks and projects they belong to.
- **Advanced Dashboard:** 
  - Real-time parallel aggregations showing completion rates, priority breakdowns, and overdue alerts.
  - Interactive UI with custom conic-gradient ring charts and progress bars.
- **Kanban & List Views:** Intuitive drag-and-drop style Kanban board (To Do, In Progress, Done) with optimistic UI updates.
- **Robust Security:** JWT-based authentication, password hashing with bcrypt, and strict input validation.
- **Centralized API Service:** Clean, typed Axios API interceptors handling automatic token injection and graceful 401/403 redirects.

## 🛠️ Technology Stack

- **Frontend:** React, Vite, Tailwind CSS v3, React Router DOM v7, Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (Mongoose)
- **Authentication:** JSON Web Tokens (JWT)

## 📦 Local Development Setup

### 1. Prerequisites
Ensure you have Node.js and MongoDB installed (or use a free MongoDB Atlas cloud cluster).

### 2. Clone and Install
Clone the repository and install all dependencies for both the client and server using the unified root script:
```bash
# Installs root, client, and server dependencies
npm run install:all
```

### 3. Environment Variables
Create a `.env` file inside the `server/` directory and configure the following variables:
```env
PORT=5000
MONGO_URI=mongodb+srv://<db_user>:<db_password>@cluster0.mongodb.net/team-task-manager?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_change_me_in_production
JWT_EXPIRE=7d
```

### 4. Run the Application
Start both the React frontend and Express backend concurrently:
```bash
npm run dev
```
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

## 🚀 Production Deployment (Railway)

This project is configured as a monorepo specifically designed for easy deployment on platforms like **Railway.app**.

1. Push your repository to GitHub.
2. Connect your GitHub repository to a new Railway project.
3. In the Railway dashboard, configure the following Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=your_production_mongodb_connection_string`
   - `JWT_SECRET=your_secure_random_string`
4. Railway will automatically detect the root `package.json`, run `npm run build` (which builds the React frontend), and use `npm start` to spin up the Express server.
5. In production, the Express backend acts as the single web server, serving the compiled React static files from `/client/dist` while handling `/api` requests natively!

## 🔐 Default Behavior Note
When testing the application, note that **the first user registered must be set to `admin`** manually in the database if you want administrative privileges, as the registration route defaults all new signups to the `member` role for security.

---
*Built with ❤️ using the MERN stack.*
