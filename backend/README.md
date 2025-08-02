# Civic Road Track - Backend API

A comprehensive backend API for the Civic Road Track application, featuring AI-powered civic issue reporting, real-time notifications, and advanced moderation capabilities.

## 🚀 Features

### Core Features

- **Location-based Issue Reporting**: Users can only see and interact with issues within a 3-5 km radius
- **AI-Powered Analysis**: Spam detection, category prediction, severity assessment, and image analysis
- **Real-time Notifications**: Socket.IO integration for live updates
- **Advanced Moderation**: Flagging system with auto-hiding and admin review
- **Comprehensive Analytics**: Public and admin analytics with trends and insights

### Issue Management

- **Quick Issue Reporting**: Support for up to 35 images per issue
- **Anonymous Reporting**: Option to report issues anonymously
- **Status Tracking**: Complete status change logs with timestamps
- **Voting System**: Upvote/downvote functionality for community engagement
- **Category Support**: Roads, Lighting, Water Supply, Cleanliness, Public Safety, Obstructions

### User Management

- **Authentication**: JWT-based authentication with role-based access
- **Profile Management**: User profiles with preferences and statistics
- **Email Verification**: Secure email verification system
- **Password Reset**: Secure password reset functionality
- **Account Security**: Login attempt limiting and account banning

### Admin Features

- **Issue Moderation**: Review and manage flagged issues
- **User Management**: Ban/unban users, manage roles
- **Analytics Dashboard**: Comprehensive statistics and trends
- **Content Moderation**: Visibility controls and spam management

## 🛠️ Technology Stack

- **Runtime**: Node.js with ES6 modules
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with bcrypt
- **File Upload**: Multer with Cloudinary integration
- **AI Integration**: OpenAI GPT-3.5/4 for text and image analysis
- **Real-time**: Socket.IO
- **Email**: Nodemailer
- **Validation**: Express-validator
- **Logging**: Winston
- **Security**: Helmet, CORS, Rate limiting

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud)
- OpenAI API key
- Cloudinary account (for image storage)
- Email service (Gmail, SendGrid, etc.)

## 🚀 Installation

1. **Clone the repository**

   ```bash
   cd Civic_Road_Track-main/backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Setup**

   ```bash
   cp env.example .env
   ```

   Edit `.env` file with your configuration:

   ```env
   # Server Configuration
   NODE_ENV=development
   PORT=5000
   FRONTEND_URL=http://localhost:5173

   # Database
   MONGODB_URI=mongodb://localhost:27017/civic_road_track

   # JWT
   JWT_SECRET=your-super-secret-jwt-key

   # AI Services
   OPENAI_API_KEY=your-openai-api-key

   # File Storage
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret

   # Email
   EMAIL_HOST=smtp.gmail.com
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   ```

4. **Create required directories**

   ```bash
   mkdir -p uploads logs
   ```

5. **Start the server**

   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## 📚 API Documentation

### Authentication Endpoints

#### Register User

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890",
  "location": {
    "coordinates": [longitude, latitude],
    "address": "123 Main St",
    "city": "City",
    "state": "State",
    "country": "Country"
  }
}
```

#### Login User

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Issue Endpoints

#### Get Issues (Location-based)

```http
GET /api/issues?latitude=40.7128&longitude=-74.0060&radius=3&category=roads&status=reported
Authorization: Bearer <token>
```

#### Create Issue

```http
POST /api/issues
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "title": "Pothole on Main Street",
  "description": "Large pothole causing traffic issues",
  "category": "roads",
  "severity": "high",
  "location": {
    "coordinates": [longitude, latitude],
    "address": "123 Main St"
  },
  "images": [file1, file2, ...]
}
```

#### Vote on Issue

```http
POST /api/issues/:id/vote
Authorization: Bearer <token>
Content-Type: application/json

{
  "vote": "upvote"
}
```

#### Flag Issue

```http
POST /api/issues/:id/flag
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "spam",
  "description": "This issue appears to be spam"
}
```

### AI Endpoints

#### Analyze Issue Content

```http
POST /api/ai/issue-analysis
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Pothole on Main Street",
  "description": "Large pothole causing traffic issues",
  "category": "roads",
  "images": [
    {"url": "https://example.com/image1.jpg"}
  ]
}
```

#### Spam Detection

```http
POST /api/ai/spam-detection
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Issue title",
  "description": "Issue description",
  "category": "roads"
}
```

### Admin Endpoints

#### Get All Issues (Admin)

```http
GET /api/admin/issues?flagged=true&visibility=hidden
Authorization: Bearer <token>
```

#### Update Issue Status

```http
PATCH /api/admin/issues/:id/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "in_progress",
  "comment": "Work has begun on this issue"
}
```

#### Ban User

```http
PATCH /api/admin/users/:id/ban
Authorization: Bearer <token>
Content-Type: application/json

{
  "isBanned": true,
  "banReason": "Repeated spam reports",
  "banExpiresAt": "2024-12-31T23:59:59.000Z"
}
```

### Analytics Endpoints

#### Public Analytics

```http
GET /api/analytics
```

#### Location-based Analytics

```http
GET /api/analytics/location?latitude=40.7128&longitude=-74.0060&radius=3
```

#### User Activity

```http
GET /api/analytics/user-activity
```

## 🔧 Configuration

### Environment Variables

| Variable                  | Description                    | Default           |
| ------------------------- | ------------------------------ | ----------------- |
| `NODE_ENV`                | Environment mode               | `development`     |
| `PORT`                    | Server port                    | `5000`            |
| `MONGODB_URI`             | MongoDB connection string      | -                 |
| `JWT_SECRET`              | JWT signing secret             | -                 |
| `JWT_EXPIRE`              | JWT expiration time            | `30d`             |
| `OPENAI_API_KEY`          | OpenAI API key                 | -                 |
| `CLOUDINARY_CLOUD_NAME`   | Cloudinary cloud name          | -                 |
| `CLOUDINARY_API_KEY`      | Cloudinary API key             | -                 |
| `CLOUDINARY_API_SECRET`   | Cloudinary API secret          | -                 |
| `EMAIL_HOST`              | SMTP host                      | -                 |
| `EMAIL_USER`              | SMTP username                  | -                 |
| `EMAIL_PASS`              | SMTP password                  | -                 |
| `MAX_FILE_SIZE`           | Maximum file upload size       | `10485760` (10MB) |
| `RATE_LIMIT_MAX_REQUESTS` | Rate limit requests per window | `100`             |

### AI Configuration

The AI features can be enabled/disabled via environment variables:

```env
AI_SPAM_DETECTION_ENABLED=true
AI_IMAGE_ANALYSIS_ENABLED=true
AI_CATEGORY_PREDICTION_ENABLED=true
AI_SEVERITY_ASSESSMENT_ENABLED=true
```

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with configurable rounds
- **Rate Limiting**: Request rate limiting per IP
- **Input Validation**: Comprehensive request validation
- **CORS Protection**: Configurable CORS settings
- **Helmet Security**: Security headers middleware
- **File Upload Security**: File type and size validation
- **Account Locking**: Automatic account locking after failed attempts

## 📊 Database Schema

### User Model

- Basic info (name, email, phone)
- Location with geospatial indexing
- Preferences and settings
- Statistics and activity tracking
- Role-based access control
- Security features (banning, verification)

### Issue Model

- Issue details (title, description, category)
- Location with geospatial indexing
- Image support with AI analysis
- Status tracking with change logs
- Voting and flagging system
- AI analysis results
- Moderation controls

## 🤖 AI Features

### Text Analysis

- **Spam Detection**: Identifies inappropriate or spam content
- **Category Prediction**: Automatically suggests issue categories
- **Severity Assessment**: Evaluates issue urgency and impact
- **Content Analysis**: Sentiment analysis and keyword extraction
- **Duplicate Detection**: Finds similar existing issues

### Image Analysis

- **Object Detection**: Identifies infrastructure elements
- **Appropriateness Check**: Ensures images are suitable
- **Content Tagging**: Automatic tagging for better categorization

## 📈 Analytics & Reporting

### Public Analytics

- Overall statistics and trends
- Category and status breakdowns
- Recent activity feeds
- Location-based analytics

### Admin Analytics

- Comprehensive dashboard
- User activity tracking
- Issue resolution metrics
- Moderation statistics
- Trend analysis

## 🔄 Real-time Features

### Socket.IO Events

- **Issue Updates**: Real-time status changes
- **New Issues**: Instant notifications for nearby issues
- **User Notifications**: Personal notification delivery
- **Admin Alerts**: Moderation and system alerts

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📝 Logging

The application uses Winston for structured logging:

- **Console logging** in development
- **File logging** in production
- **Error tracking** with stack traces
- **Request logging** with Morgan

## 🚀 Deployment

### Production Setup

1. **Environment Configuration**

   ```bash
   NODE_ENV=production
   MONGODB_URI=mongodb+srv://...
   JWT_SECRET=strong-production-secret
   ```

2. **Process Management**

   ```bash
   # Using PM2
   npm install -g pm2
   pm2 start src/server.js --name civic-backend
   ```

3. **Reverse Proxy (Nginx)**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Check the API documentation
- Review the environment configuration

## 🔄 Updates

Stay updated with the latest features and security patches by regularly pulling from the main branch and updating dependencies.

---

**Civic Road Track Backend** - Empowering communities through AI-powered civic issue reporting.
