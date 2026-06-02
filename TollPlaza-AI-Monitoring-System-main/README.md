# 🚗 Toll Plaza AI Monitoring System
### DBMS Mini Project

A futuristic, fully functional Toll Plaza Management System with real-time monitoring, AI-powered analytics, and complete database integration.

## ✨ Features
- 🔐 Authentication (Login/Register, Admin/User roles)
- 🎨 Futuristic Landing Page with animations
- 📊 Interactive Dashboard with live analytics & charts
- 🚗 Vehicle Management (CRUD, RFID simulation)
- 💳 Payment System with automatic toll calculation
- 🛣️ Toll Lane Management (open/close lanes)
- 📸 Camera & Alert System
- 📈 Revenue reports and transaction history

## 🛠 Tech Stack
| Frontend | Backend | Database |
|----------|---------|----------|
| React + Vite | Node.js + Express | MySQL (XAMPP) |
| Tailwind CSS | REST APIs | phpMyAdmin |
| Framer Motion | JWT Auth | MySQL2 Pool |
| Chart.js | CORS enabled | |

## 📂 Project Structure
```
TollPlaza/
├── client/          # React + Vite frontend
├── server/          # Node.js + Express backend
├── database/
│   └── tollplaza.sql
├── package.json     # Root config (concurrently)
└── README.md
```

## 🚀 Quick Setup

### Step 1: Install XAMPP
- Download & install XAMPP
- Start **Apache** and **MySQL** modules

### Step 2: Import Database
- Open phpMyAdmin: http://localhost/phpmyadmin
- Create new database: `tollplaza`
- Import `database/tollplaza.sql`

### Step 3: Configure Server
```bash
cd server
copy .env.example .env
```
Edit `.env` with your MySQL credentials:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=tollplaza
JWT_SECRET=your_secret_key
PORT=5000
```

### Step 4: Install Dependencies
```bash
# In project root
npm run install-all
```

### Step 5: Run the Project
```bash
npm run dev
```
- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## 🔑 Default Credentials
| Role | Email | Password |
|------|--------|----------|
| Admin | admin@tollplaza.com | admin123 |
| User | user1@tollplaza.com | user123 |

## 📝 Scripts
- `npm run dev` - Start frontend + backend concurrently
- `npm run client` - Start frontend only
- `npm run server` - Start backend only
- `npm run install-all` - Install all dependencies

## 🎯 API Endpoints
| Endpoint | Method | Description |
|----------|---------|-------------|
| /api/auth/register | POST | Register user |
| /api/auth/login | POST | Login user |
| /api/vehicles | GET/POST | List/Add vehicles |
| /api/vehicles/:id | PUT/DELETE | Update/Delete vehicle |
| /api/transactions | GET/POST | List/Add transactions |
| /api/toll-lanes | GET | List lanes |
| /api/toll-lanes/:id/status | PUT | Update lane status |
| /api/cameras | GET | List cameras |
| /api/alerts | GET/POST | List/Add alerts |
| /api/dashboard/stats | GET | Dashboard statistics |
