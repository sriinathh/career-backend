# Quick start script for CareerNexus backend
# Run this in PowerShell from the backend directory

Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "🚀 CareerNexus Backend Startup" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Cyan
Write-Host ""

# Check if MongoDB is accessible
Write-Host "Checking MongoDB connection..." -ForegroundColor Yellow
$mongoCheck = Test-NetConnection -ComputerName "localhost" -Port 27017 -WarningAction SilentlyContinue
if ($mongoCheck.TcpTestSucceeded) {
    Write-Host "✅ MongoDB is running" -ForegroundColor Green
} else {
    Write-Host "⚠️  MongoDB might not be running on localhost:27017" -ForegroundColor Yellow
    Write-Host "   Start MongoDB with: mongod" -ForegroundColor Yellow
}
Write-Host ""

# Start backend
Write-Host "Starting Node.js server..." -ForegroundColor Green
Write-Host "Server will run on: http://localhost:5000" -ForegroundColor Cyan
Write-Host ""

node server.js
