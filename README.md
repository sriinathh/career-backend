# CareerNexus Backend Server

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Start the Server
```bash
npm start
```

The server will run on `http://localhost:5000`

### 3. Update Mobile App API URL
In `screens/Login.jsx`, update the `API_URL` to match your machine's IP:
```javascript
const API_URL = 'http://YOUR_MACHINE_IP:5000/api/auth';
```

To find your machine IP:
- **Windows**: Open Command Prompt and run `ipconfig` (look for IPv4 Address)
- **Mac/Linux**: Open Terminal and run `ifconfig` (look for inet)

---

## API Endpoints

### Register
**POST** `/api/auth/register`
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```

### Login
**POST** `/api/auth/login`
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

### Get Profile (Protected)
**GET** `/api/auth/profile`
Headers: `Authorization: Bearer {token}`

### Verify Token
**POST** `/api/auth/verify`
```json
{
  "token": "jwt_token_here"
}
```

---

## Database
- Uses SQLite (careernexus.db)
- Passwords are hashed with bcryptjs
- JWT tokens valid for 7 days

## Features
✅ User registration with validation
✅ User login with bcrypt password hashing
✅ JWT token authentication
✅ Email uniqueness validation
✅ Password confirmation validation
✅ Protected routes
✅ Token verification

---

## Development
For auto-reload on file changes:
```bash
npm run dev
```
(Requires nodemon to be installed)
