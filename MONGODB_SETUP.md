# MongoDB Setup Guide

## Option 1: Local MongoDB Installation (Recommended for Development)

### Windows:
1. Download MongoDB Community Edition from: https://www.mongodb.com/try/download/community
2. Install it on your system (default installation works fine)
3. MongoDB runs automatically on `localhost:27017`

### Mac:
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

### Linux (Ubuntu):
```bash
sudo apt-get install -y mongodb
sudo systemctl start mongodb
```

## Option 2: MongoDB Atlas (Cloud Database - Free Tier Available)

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Get your connection string
4. Update `.env` file with your MongoDB Atlas URI:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/careernexus
   ```

## Quick Start - Local MongoDB

1. **Install MongoDB locally** (see above)

2. **Verify MongoDB is running:**
   ```bash
   mongosh
   # or
   mongo
   ```

3. **Update `.env` in backend folder:**
   ```
   PORT=5000
   JWT_SECRET=your-super-secret-key-change-this-in-production
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/careernexus
   ```

4. **Start the backend:**
   ```bash
   npm start
   ```

Expected output:
```
✅ Connected to MongoDB
🚀 CareerNexus Backend Server running on http://localhost:5000
📱 API endpoints available at http://localhost:5000/api/
```

## Database Collections

The backend automatically creates:
- **users** collection with:
  - `name` (String, Required)
  - `email` (String, Required, Unique)
  - `password` (String, Required, Hashed)
  - `createdAt` (Timestamp, Auto)
  - `updatedAt` (Timestamp, Auto)

## Testing with Postman/Thunder Client

### Register:
```
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```

### Login:
```
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Get Profile (Protected):
```
GET http://localhost:5000/api/auth/profile
Authorization: Bearer YOUR_JWT_TOKEN_HERE
```

## Troubleshooting

**Error: connect ECONNREFUSED 127.0.0.1:27017**
- MongoDB is not running
- Start MongoDB: `mongod` (Windows) or `brew services start mongodb-community` (Mac)

**Error: MongoServerSelectionError**
- Check MongoDB connection URI in `.env`
- Verify MongoDB is running

**Port 5000 already in use**
- Change PORT in `.env` file or stop other services using port 5000
