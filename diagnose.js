#!/usr/bin/env node

/**
 * CareerNexus Diagnostic Tool
 * Run this to test if backend is working
 */

const http = require('http');

console.log('\n================================');
console.log('🔍 CareerNexus Diagnostic Tool');
console.log('================================\n');

// Test 1: Check if backend is running
console.log('1️⃣  Testing Backend Connection...');
const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/health',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log(`✅ Backend is RUNNING on port 5000`);
    console.log(`   Response: ${data}\n`);
    
    // Test 2: Try a register request
    console.log('2️⃣  Testing Register Endpoint...\n');
    testRegister();
  });
});

req.on('error', (error) => {
  console.log(`❌ Backend is NOT running on port 5000`);
  console.log(`   Error: ${error.message}\n`);
  console.log('💡 SOLUTION:');
  console.log('   1. Open Command Prompt in: c:\\Users\\srinath\\Downloads\\NRCM\\mobile-app\\backend');
  console.log('   2. Run: node server.js');
  console.log('   3. Wait for message: "✅ Connected to MongoDB"\n');
  process.exit(1);
});

req.on('timeout', () => {
  req.destroy();
  console.log(`❌ Backend request timeout\n`);
  process.exit(1);
});

req.end();

// Test register endpoint
function testRegister() {
  const testData = JSON.stringify({
    name: 'Test User',
    email: 'test' + Date.now() + '@example.com',
    password: '123456',
    confirmPassword: '123456'
  });

  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/register',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': testData.length
    },
    timeout: 5000
  };

  const req = http.request(options, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const response = JSON.parse(data);
        if (res.statusCode === 201) {
          console.log(`✅ Register endpoint is WORKING`);
          console.log(`   Status: ${res.statusCode}`);
          console.log(`   Token received: ${response.token ? 'YES' : 'NO'}`);
          console.log(`   User: ${response.user?.email}\n`);
          
          console.log('✨ Everything looks good! 🎉');
          console.log('   - Backend is running');
          console.log('   - MongoDB is connected');
          console.log('   - Registration endpoint works\n');
          console.log('📱 Now start your Expo app and try registering!\n');
        } else {
          console.log(`⚠️  Register returned status ${res.statusCode}`);
          console.log(`   Response: ${JSON.stringify(response, null, 2)}\n`);
        }
      } catch (e) {
        console.log(`❌ Could not parse response: ${data}`);
      }
      process.exit(0);
    });
  });

  req.on('error', (error) => {
    console.log(`❌ Register endpoint error: ${error.message}`);
    console.log('   Check backend console for more details\n');
    process.exit(1);
  });

  req.on('timeout', () => {
    req.destroy();
    console.log(`❌ Register request timeout`);
    console.log('   Backend might be too slow or not responding\n');
    process.exit(1);
  });

  req.write(testData);
  req.end();
}
