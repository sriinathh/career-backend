const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Database = require('better-sqlite3');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'careernexus-secret-key-2026';

// Initialize SQLite Database
const dbPath = path.join(__dirname, 'careernexus.db');
const db = new Database(dbPath);

console.log('📦 Using SQLite database at:', dbPath);

// Create users table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    profile_image TEXT DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Add profile_image column if not exists
try {
  db.exec(`ALTER TABLE users ADD COLUMN profile_image TEXT DEFAULT NULL`);
} catch (error) {
  // Column might already exist
}

// Create user_skills table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS user_skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    skill_name TEXT NOT NULL,
    proficiency_level TEXT DEFAULT 'Beginner',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )
`);

// Create skill_assessments table
db.exec(`
  CREATE TABLE IF NOT EXISTS skill_assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    technical_skills TEXT NOT NULL,
    soft_skills TEXT NOT NULL,
    tools TEXT,
    technologies TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )
`);

// Create interest_analyses table
db.exec(`
  CREATE TABLE IF NOT EXISTS interest_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    responses TEXT NOT NULL,
    interests TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )
`);

// Create career_recommendations table
db.exec(`
  CREATE TABLE IF NOT EXISTS career_recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    recommendations TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )
`);

// Create learning_roadmaps table
db.exec(`
  CREATE TABLE IF NOT EXISTS learning_roadmaps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    roadmap_data TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )
`);

console.log('✅ Database initialized');

// Add sample skills for testing (only if no skills exist)
const sampleSkills = [
  { userId: 1, skillName: 'JavaScript', proficiencyLevel: 'Advanced' },
  { userId: 1, skillName: 'React Native', proficiencyLevel: 'Intermediate' },
  { userId: 1, skillName: 'Node.js', proficiencyLevel: 'Intermediate' },
  { userId: 1, skillName: 'Python', proficiencyLevel: 'Beginner' },
];

try {
  const existingSkills = db.prepare('SELECT COUNT(*) as count FROM user_skills').get();
  if (existingSkills.count === 0) {
    console.log('📝 Adding sample skills...');
    const insertSkill = db.prepare('INSERT INTO user_skills (user_id, skill_name, proficiency_level) VALUES (?, ?, ?)');
    sampleSkills.forEach(skill => {
      insertSkill.run(skill.userId, skill.skillName, skill.proficiencyLevel);
    });
    console.log('✅ Sample skills added');
  }
} catch (error) {
  console.log('⚠️ Could not add sample skills:', error.message);
}

// Middleware - CORS Configuration
const corsOptions = {
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));
// Increase body size limit for image uploads (base64)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Serve static files from uploads directory with CORS headers
app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Cache-Control', 'public, max-age=3600');
  next();
}, express.static(uploadsDir));

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Debug middleware - Log all requests with details
app.use((req, res, next) => {
  console.log(`\n📨 ${req.method} ${req.path}`);
  if (Object.keys(req.body).length > 0) {
    console.log('   Body:', JSON.stringify(req.body, null, 2).substring(0, 100));
  }
  if (req.headers.authorization) {
    console.log('   Authorization: Bearer ' + req.headers.authorization.substring(7, 20) + '...');
  }
  if (req.files) {
    console.log('   Files:', Object.keys(req.files));
  }
  if (req.file) {
    console.log('   File:', req.file.originalname, 'Size:', req.file.size);
  }
  next();
});


// ============ ROUTES ============

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

// Register Endpoint
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Validation
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!email.includes('@')) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const result = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(
      name,
      email,
      hashedPassword
    );

    const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(result.lastInsertRowid);

    // Generate JWT token
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    console.log('✅ User registered:', email);
    res.status(201).json({ token, user });
  } catch (error) {
    console.error('❌ Register error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Login Endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    console.log('✅ User logged in:', email);
    res.status(200).json({ 
      token, 
      user: { id: user.id, name: user.name, email: user.email } 
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get User Profile (Protected)
app.get('/api/auth/profile', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, name, email, profile_image FROM users WHERE id = ?').get(decoded.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user skills
    const skills = db.prepare('SELECT skill_name FROM user_skills WHERE user_id = ? ORDER BY created_at DESC').all(decoded.userId);
    const skillNames = skills.map(skill => skill.skill_name);

    res.json({
      ...user,
      skills: skillNames
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Upload Profile Image (Protected) - Handle JSON with base64 image
app.post('/api/auth/upload-profile-image', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      console.error('❌ No token provided');
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.userId;

    const { image, filename, type } = req.body;
    
    if (!image) {
      console.error('❌ No image data received');
      return res.status(400).json({ error: 'No image data provided' });
    }

    console.log('📸 Processing image upload for user:', userId);
    console.log('   Filename:', filename);
    console.log('   Image data size:', image.length);

    // Create filename with timestamp
    const uniqueFilename = Date.now() + '-' + Math.round(Math.random() * 1E9) + '.jpg';
    const filepath = path.join(uploadsDir, uniqueFilename);

    // Convert base64 to buffer and save
    const buffer = Buffer.from(image, 'base64');
    fs.writeFileSync(filepath, buffer);
    
    const imageUrl = `/uploads/${uniqueFilename}`;
    console.log('   Saved to:', filepath);
    console.log('   URL:', imageUrl);

    // Update user profile_image in database
    const updateStmt = db.prepare('UPDATE users SET profile_image = ? WHERE id = ?');
    const updateResult = updateStmt.run(imageUrl, userId);
    
    console.log('✅ Database updated for user', userId);

    res.json({ message: 'Profile image uploaded successfully', imageUrl });
  } catch (error) {
    console.error('❌ Upload error:', error);
    res.status(500).json({ error: 'Failed to upload image: ' + error.message });
  }
});

// Add User Skill (Protected)
app.post('/api/auth/add-skill', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const { skillName, proficiencyLevel = 'Beginner' } = req.body;

    if (!skillName) {
      return res.status(400).json({ error: 'Skill name is required' });
    }

    // Check if skill already exists for user
    const existingSkill = db.prepare('SELECT id FROM user_skills WHERE user_id = ? AND skill_name = ?').get(decoded.userId, skillName);
    if (existingSkill) {
      return res.status(400).json({ error: 'Skill already exists' });
    }

    // Add skill
    const result = db.prepare('INSERT INTO user_skills (user_id, skill_name, proficiency_level) VALUES (?, ?, ?)').run(
      decoded.userId,
      skillName,
      proficiencyLevel
    );

    res.status(201).json({ message: 'Skill added successfully', skillId: result.lastInsertRowid });
  } catch (error) {
    console.error('Add skill error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Skill Assessment Endpoint (Protected)
app.post('/api/auth/skill-assessment', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const { technical, soft, tools, technologies } = req.body;

    if (!technical || !soft) {
      return res.status(400).json({ error: 'Technical and soft skills are required' });
    }

    // Save skill assessment
    const result = db.prepare(`
      INSERT INTO skill_assessments (user_id, technical_skills, soft_skills, tools, technologies)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      decoded.userId,
      JSON.stringify(technical),
      JSON.stringify(soft),
      tools || '',
      technologies || ''
    );

    console.log('✅ Skill assessment saved for user:', decoded.userId);
    res.status(201).json({
      message: 'Skill assessment saved successfully',
      assessmentId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Skill assessment error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Interest Analysis Endpoint (Protected)
app.post('/api/auth/interest-analysis', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const { responses, interests } = req.body;

    if (!responses || !interests) {
      return res.status(400).json({ error: 'Responses and interests are required' });
    }

    // Save interest analysis
    const result = db.prepare(`
      INSERT INTO interest_analyses (user_id, responses, interests)
      VALUES (?, ?, ?)
    `).run(
      decoded.userId,
      JSON.stringify(responses),
      JSON.stringify(interests)
    );

    console.log('✅ Interest analysis saved for user:', decoded.userId);
    res.status(201).json({
      message: 'Interest analysis saved successfully',
      analysisId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Interest analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Career Recommendations Endpoint (Protected)
app.get('/api/auth/career-recommendations', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    // Get user's latest skill assessment and interest analysis
    const skillAssessment = db.prepare(`
      SELECT * FROM skill_assessments
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(decoded.userId);

    const interestAnalysis = db.prepare(`
      SELECT * FROM interest_analyses
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(decoded.userId);

    // Generate recommendations based on skills and interests
    const recommendations = generateCareerRecommendations(skillAssessment, interestAnalysis);

    // Save recommendations
    db.prepare(`
      INSERT INTO career_recommendations (user_id, recommendations)
      VALUES (?, ?)
    `).run(decoded.userId, JSON.stringify(recommendations));

    console.log('✅ Career recommendations generated for user:', decoded.userId);
    res.json(recommendations);
  } catch (error) {
    console.error('Career recommendations error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Learning Roadmap Endpoint (Protected)
app.get('/api/auth/learning-roadmap', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    // Get user's skill assessment and recommendations
    const skillAssessment = db.prepare(`
      SELECT * FROM skill_assessments
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(decoded.userId);

    const recommendations = db.prepare(`
      SELECT * FROM career_recommendations
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(decoded.userId);

    // Generate personalized roadmap
    const roadmap = generateLearningRoadmap(skillAssessment, recommendations);

    // Save roadmap
    db.prepare(`
      INSERT INTO learning_roadmaps (user_id, roadmap_data)
      VALUES (?, ?)
    `).run(decoded.userId, JSON.stringify(roadmap));

    console.log('✅ Learning roadmap generated for user:', decoded.userId);
    res.json(roadmap);
  } catch (error) {
    console.error('Learning roadmap error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Download Report Endpoint (Protected)
app.get('/api/auth/download-report', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    // Get all user data
    const user = db.prepare('SELECT name, email FROM users WHERE id = ?').get(decoded.userId);
    const skills = db.prepare('SELECT * FROM user_skills WHERE user_id = ?').all(decoded.userId);
    const skillAssessment = db.prepare('SELECT * FROM skill_assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(decoded.userId);
    const interestAnalysis = db.prepare('SELECT * FROM interest_analyses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(decoded.userId);
    const recommendations = db.prepare('SELECT * FROM career_recommendations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(decoded.userId);

    // Generate PDF report (simplified - in real app, use pdfkit or similar)
    const reportData = {
      user: user,
      skills: skills,
      assessment: skillAssessment,
      interests: interestAnalysis,
      recommendations: recommendations,
      generatedAt: new Date().toISOString()
    };

    // For now, return JSON - in production, generate actual PDF
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="career-report.json"');
    res.json(reportData);

    console.log('✅ Career report generated for user:', decoded.userId);
  } catch (error) {
    console.error('Download report error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Help/Support Endpoint
app.get('/api/auth/help', (req, res) => {
  res.json({
    faqs: [
      {
        question: 'How do I complete the skill assessment?',
        answer: 'Rate your skills on a scale of 1-10 for each category. Be honest about your current proficiency level.'
      },
      {
        question: 'What should I include in the interest analysis?',
        answer: 'Answer based on your genuine preferences. There are no right or wrong answers.'
      },
      {
        question: 'How are career recommendations generated?',
        answer: 'Recommendations are based on your skill assessment and interest analysis results.'
      },
      {
        question: 'Can I retake the assessments?',
        answer: 'Yes, you can update your assessments anytime to get new recommendations.'
      }
    ],
    contact: {
      email: 'support@careernexus.com',
      phone: '+91-XXXXXXXXXX'
    },
    resources: [
      'Career Guidance Blog',
      'Skill Development Courses',
      'Industry Reports',
      'Mentorship Program'
    ]
  });
});

// Helper Functions
function generateCareerRecommendations(skillAssessment, interestAnalysis) {
  // Mock recommendations based on skills and interests
  // In a real app, this would use ML/AI algorithms
  const recommendations = [
    {
      rank: 1,
      role: 'Software Engineer',
      match_percentage: 92,
      match_color: '#10B981',
      description: 'Build scalable applications using your strong programming skills',
      skills_required: ['Python', 'JavaScript', 'System Design', 'Problem Solving'],
      salary_range: '₹60L - ₹120L',
      growth_potential: 'Very High',
      reasoning: 'Your programming skills and problem-solving abilities align perfectly with this role.',
    },
    {
      rank: 2,
      role: 'Data Science Engineer',
      match_percentage: 87,
      match_color: '#F59E0B',
      description: 'Leverage data to drive business decisions',
      skills_required: ['Python', 'Statistics', 'Machine Learning', 'SQL'],
      salary_range: '₹55L - ₹110L',
      growth_potential: 'Very High',
      reasoning: 'Your analytical skills and technical background make you a great fit.',
    },
    {
      rank: 3,
      role: 'Cloud Solutions Architect',
      match_percentage: 82,
      match_color: '#06B6D4',
      description: 'Design cloud infrastructure for enterprise solutions',
      skills_required: ['AWS/Azure', 'Kubernetes', 'System Architecture', 'DevOps'],
      salary_range: '₹70L - ₹130L',
      growth_potential: 'High',
      reasoning: 'Your technical expertise and cloud knowledge make you ideal for this role.',
    },
    {
      rank: 4,
      role: 'Product Manager',
      match_percentage: 78,
      match_color: '#8B5CF6',
      description: 'Lead product development and strategy',
      skills_required: ['Product Strategy', 'Data Analysis', 'Communication', 'Leadership'],
      salary_range: '₹50L - ₹100L',
      growth_potential: 'High',
      reasoning: 'Your communication and analytical skills suit product management roles.',
    },
    {
      rank: 5,
      role: 'UX/UI Designer',
      match_percentage: 75,
      match_color: '#EC4899',
      description: 'Create intuitive user experiences and interfaces',
      skills_required: ['Design Tools', 'User Research', 'Prototyping', 'Creativity'],
      salary_range: '₹40L - ₹80L',
      growth_potential: 'Medium',
      reasoning: 'Your creative and analytical mindset aligns with design roles.',
    }
  ];

  return recommendations;
}

function generateLearningRoadmap(skillAssessment, recommendations) {
  // Generate personalized roadmap based on user's current skills and target career
  const roadmap = [
    {
      phase: 'Foundation Building',
      duration: '2-3 Months',
      color: '#3B82F6',
      skills: [
        'Programming Fundamentals',
        'Data Structures & Algorithms',
        'Version Control (Git)',
        'Basic Database Concepts'
      ],
      tools: ['Python/JavaScript', 'VS Code', 'Git', 'SQLite'],
      projects: ['Command Line Calculator', 'Todo List App', 'Simple Database CRUD'],
      resources: ['freeCodeCamp', 'Codecademy', 'MDN Web Docs']
    },
    {
      phase: 'Skill Development',
      duration: '3-4 Months',
      color: '#8B5CF6',
      skills: [
        'Web Development (Frontend/Backend)',
        'API Development',
        'Database Design',
        'Testing Fundamentals'
      ],
      tools: ['React/Node.js', 'Express.js', 'PostgreSQL', 'Jest'],
      projects: ['Personal Portfolio Website', 'REST API', 'Full-Stack Blog App'],
      resources: ['React Documentation', 'Node.js Guides', 'PostgreSQL Tutorial']
    },
    {
      phase: 'Specialization',
      duration: '4-6 Months',
      color: '#EC4899',
      skills: [
        'Advanced Frameworks',
        'Cloud Platforms',
        'DevOps & Deployment',
        'System Design'
      ],
      tools: ['AWS/Azure', 'Docker', 'Kubernetes', 'CI/CD Tools'],
      projects: ['E-commerce Platform', 'Microservices Architecture', 'Cloud-Native App'],
      resources: ['AWS Documentation', 'Docker Guides', 'System Design Interview']
    },
    {
      phase: 'Professional Growth',
      duration: 'Ongoing',
      color: '#10B981',
      skills: [
        'Leadership & Communication',
        'Project Management',
        'Industry Best Practices',
        'Continuous Learning'
      ],
      tools: ['Jira/Trello', 'Slack', 'Professional Networking', 'Learning Platforms'],
      projects: ['Open Source Contributions', 'Mentorship Programs', 'Industry Certifications'],
      resources: ['LinkedIn Learning', 'Industry Conferences', 'Professional Communities']
    }
  ];

  return roadmap;
}

// Start Server
const server = app.listen(PORT, () => {
  console.log(`\n================================`);
  console.log(`📨 Server running on port ${PORT}`);
  console.log(`================================`);
  console.log(`\n✅ Backend is ready!`);
  console.log(`\n📱 API URL for Android emulator:`);
  console.log(`   http://10.0.2.2:${PORT}/api/auth\n`);
});

// Handle server errors
server.on('error', (error) => {
  console.error('Server error:', error);
});

server.on('close', () => {
  console.log('Server closed');
});

// Graceful shutdown - only for production
if (process.env.NODE_ENV === 'production') {
  process.on('SIGINT', () => {
    console.log('\n\n🛑 Received SIGINT, shutting down gracefully...');
    server.close(() => {
      console.log('✅ Server closed');
      try {
        db.close();
        console.log('✅ Database closed');
      } catch (err) {
        console.error('Error closing database:', err);
      }
      process.exit(0);
    });
  });
}

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Received SIGTERM, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    try {
      db.close();
      console.log('✅ Database closed');
    } catch (err) {
      console.error('Error closing database:', err);
    }
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});
