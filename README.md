# HomeVault Backend

A Node.js + TypeScript backend for personal cloud storage with photo management, face recognition, sharing, and intelligent organization features.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Development (hot reload)
npm run dev

# Production
npm run build
npm start

# Run tests
npm test
```

Server runs at: `http://localhost:3000`

---

## 📋 Prerequisites

**Required:**
- Node.js 20+ (LTS)
- npm or yarn

**Optional (for advanced features):**
- PostgreSQL (or use SQLite for simpler setup)
- Redis (for background job queues)
- SMTP server (Gmail, SendGrid, or local MailHog for testing)
- Tailscale (for secure remote access)

---

## 🏗️ Project Structure

```
backend/
├── src/
│   ├── server.ts              # HTTP server entry point
│   ├── app.ts                 # Express app configuration
│   ├── config/
│   │   └── index.ts           # Environment configuration
│   ├── core/
│   │   ├── errors.ts          # Custom error classes
│   │   ├── logger.ts          # Logging utilities
│   │   └── middleware.ts      # Request logging, error handling
│   ├── storage/
│   │   ├── filesystem.ts      # File save/read/delete operations
│   │   └── buckets.ts         # (Future) Cloud storage abstraction
│   ├── db/
│   │   ├── index.ts           # Database connection
│   │   └── models/            # Data models (users, files, photos, etc.)
│   ├── auth/
│   │   ├── jwt.ts             # JWT token generation/validation
│   │   ├── security.ts        # Password hashing, rate limiting
│   │   └── sessions.ts        # Session management
│   ├── api/
│   │   ├── routes/            # Route definitions
│   │   │   ├── index.ts       # Route registration
│   │   │   ├── files.ts       # File operations
│   │   │   ├── uploads.ts     # Resumable uploads
│   │   │   ├── shares.ts      # Sharing & tokens
│   │   │   ├── search.ts      # Search photos/files
│   │   │   ├── contacts.ts    # Contact management
│   │   │   └── cleanup.ts     # Cleanup game
│   │   └── controllers/       # Request handlers
│   ├── services/              # Business logic
│   │   ├── uploadService.ts
│   │   ├── shareService.ts
│   │   ├── emailService.ts
│   │   ├── searchService.ts
│   │   └── contactService.ts
│   ├── workers/               # Background jobs
│   │   ├── mediaAnalyzer.ts   # EXIF, thumbnails, face detection
│   │   └── queues.ts          # Job queue setup
│   └── utils/                 # Helper functions
│       ├── crypto.ts
│       ├── validator.ts
│       └── resumable.ts
├── tests/
│   ├── integration/
│   └── unit/
├── uploads/                   # Local file storage (dev)
├── .env                       # Environment variables
├── package.json
├── tsconfig.json
└── jest.config.js
```

---

## 🔑 Environment Variables

Create a `.env` file in the root directory:

```bash
# Server
PORT=3000
NODE_ENV=development

# Database (choose one)
# SQLite (simple)
DB_PATH=./data/homevault.db

# PostgreSQL (production)
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=homevault

# Storage
DATA_ROOT=X:\HomeVault           # Main storage root
LOCAL_STORAGE_PATH=./uploads     # Dev/fallback path

# Authentication
JWT_SECRET=your-super-secret-key-change-this
JWT_EXPIRES_IN=7d

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# ML Services (optional, for future)
# FACE_RECOGNITION_API_KEY=...
# OBJECT_DETECTION_API_KEY=...

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000      # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 📡 API Documentation

### Base URL
```
http://localhost:3000
```

---

### 🏥 Health Check

#### `GET /health`
Check if the server is running.

**Response:**
```json
{
  "ok": true,
  "timestamp": "2025-12-17T10:30:00Z"
}
```

---

### 📁 File Management

#### `POST /api/files/upload`
Upload a file.

**Headers:**
```
Content-Type: multipart/form-data
Authorization: Bearer <token>
```

**Body (form-data):**
- `file`: File to upload
- `folderId`: (optional) Target folder ID

**Response (201):**
```json
{
  "id": "abc123",
  "name": "photo.jpg",
  "size": 2048576,
  "mimeType": "image/jpeg",
  "path": "/uploads/abc123.jpg",
  "createdAt": "2025-12-17T10:30:00Z"
}
```

---

#### `GET /api/files`
List all files for the authenticated user.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `folderId`: Filter by folder
- `limit`: Max results (default: 50)
- `offset`: Pagination offset

**Response (200):**
```json
{
  "files": [
    {
      "id": "abc123",
      "name": "photo.jpg",
      "size": 2048576,
      "mimeType": "image/jpeg",
      "createdAt": "2025-12-17T10:30:00Z"
    }
  ],
  "total": 42
}
```

---

#### `GET /api/files/:id/download`
Download a file.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
- Binary file stream

---

#### `PATCH /api/files/:id`
Rename or move a file.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**
```json
{
  "name": "new-name.jpg",
  "folderId": "folder456"
}
```

**Response (200):**
```json
{
  "id": "abc123",
  "name": "new-name.jpg",
  "folderId": "folder456"
}
```

---

#### `DELETE /api/files/:id`
Move file to trash (soft delete).

**Headers:**
```
Authorization: Bearer <token>
```

**Response (204):**
No content.

---

### 📂 Folder Management

#### `GET /api/folders/:id`
Get folder details with children.

**Response (200):**
```json
{
  "id": "folder123",
  "name": "Vacation 2025",
  "parentId": null,
  "files": [...],
  "subfolders": [...]
}
```

---

#### `POST /api/folders`
Create a new folder.

**Body:**
```json
{
  "name": "New Folder",
  "parentId": "parent123"
}
```

---

#### `PATCH /api/folders/:id`
Rename or move a folder.

---

#### `DELETE /api/folders/:id`
Move folder to trash.

---

### 🔐 Authentication

#### `POST /api/auth/register`
Register a new user.

**Body:**
```json
{
  "email": "user@example.com",
  "password": "SecureP@ss123",
  "name": "John Doe"
}
```

**Response (201):**
```json
{
  "user": {
    "id": "user123",
    "email": "user@example.com",
    "name": "John Doe"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

#### `POST /api/auth/login`
Log in an existing user.

**Body:**
```json
{
  "email": "user@example.com",
  "password": "SecureP@ss123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "7d"
}
```

---

### 🔗 Sharing

#### `POST /api/shares`
Create a share link.

**Body:**
```json
{
  "type": "file",
  "targetId": "file123",
  "password": "optional-password",
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

**Response (201):**
```json
{
  "shareId": "share789",
  "token": "abc-def-ghi",
  "url": "http://localhost:3000/s/abc-def-ghi",
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

---

#### `GET /s/:token`
Access a shared item (public).

**Query Parameters:**
- `password`: (if required)

**Response (200):**
Returns file metadata or folder contents.

---

#### `POST /api/shares/:id/send-email`
Email a share link to recipients.

**Body:**
```json
{
  "recipients": ["friend@example.com"],
  "message": "Check out these photos!"
}
```

---

### 🔍 Search

#### `GET /api/search/photos`
Search photos with filters.

**Query Parameters:**
- `startDate`, `endDate`: Date range
- `personId`: Filter by detected person
- `location`: Geo search (bbox or text)
- `label`: Object/scene label (e.g., "dog", "beach")
- `tag`: User-added tag
- `isSelfie`: Boolean
- `description`: Full-text search

**Response (200):**
```json
{
  "photos": [
    {
      "id": "photo123",
      "fileId": "file123",
      "dateTaken": "2025-06-15T14:30:00Z",
      "location": "Paris, France",
      "labels": ["tower", "landmark"],
      "tags": ["vacation"],
      "faces": [...]
    }
  ],
  "total": 15
}
```

---

#### `GET /api/search/files`
Search files by name, type, folder.

**Query Parameters:**
- `query`: Text search
- `type`: MIME type filter
- `folderId`: Folder filter

---

### 👥 People & Contacts

#### `GET /api/persons`
List detected people (faces).

**Response (200):**
```json
{
  "persons": [
    {
      "id": "person123",
      "label": "Mom",
      "photoCount": 42,
      "contactId": "contact456"
    }
  ]
}
```

---

#### `PATCH /api/persons/:id`
Update person label or link to contact.

**Body:**
```json
{
  "label": "Mom",
  "contactId": "contact456"
}
```

---

#### `GET /api/contacts`
List contacts.

---

#### `POST /api/contacts`
Create a new contact.

**Body:**
```json
{
  "displayName": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1234567890"
}
```

---

### 🗑️ Trash

#### `GET /api/trash`
List trashed items.

---

#### `POST /api/trash/restore`
Restore item from trash.

**Body:**
```json
{
  "id": "file123",
  "type": "file"
}
```

---

#### `DELETE /api/trash/purge`
Permanently delete items older than N days.

---

### 🎮 Cleanup Game

#### `GET /api/cleanup/session`
Start a cleanup session (batch of photos to review).

**Query Parameters:**
- `startDate`, `endDate`: Date range
- `folderId`: Folder to clean

**Response (200):**
```json
{
  "sessionId": "session123",
  "photos": [
    {
      "id": "photo123",
      "url": "/api/files/abc123/download",
      "dateTaken": "2025-06-15T14:30:00Z"
    }
  ]
}
```

---

#### `POST /api/cleanup/decision`
Make a keep/trash decision.

**Body:**
```json
{
  "photoId": "photo123",
  "decision": "trash"
}
```

**Decisions:**
- `keep`: Mark reviewed, keep file
- `trash`: Move to trash

---

### 🔄 Resumable Uploads

#### `POST /api/uploads/start`
Initialize a resumable upload.

**Body:**
```json
{
  "fileName": "large-video.mp4",
  "fileSize": 524288000,
  "chunkSize": 5242880,
  "folderId": "folder123"
}
```

**Response (201):**
```json
{
  "uploadId": "upload789",
  "totalChunks": 100
}
```

---

#### `PUT /api/uploads/:uploadId/chunk`
Upload a chunk.

**Headers:**
```
Content-Type: application/octet-stream
X-Chunk-Index: 0
```

**Body:** Binary chunk data

**Response (200):**
```json
{
  "uploadId": "upload789",
  "receivedChunks": 1,
  "totalChunks": 100
}
```

---

#### `POST /api/uploads/:uploadId/finish`
Finalize upload after all chunks received.

**Response (201):**
```json
{
  "fileId": "file123",
  "name": "large-video.mp4",
  "size": 524288000
}
```

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- files.test.ts
```

---

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Windows Service (NSSM)
```powershell
# Install NSSM
choco install nssm

# Create service
nssm install HomeVault "C:\Program Files\nodejs\node.exe"
nssm set HomeVault AppDirectory "C:\path\to\backend"
nssm set HomeVault AppParameters "dist\server.js"
nssm set HomeVault AppEnvironmentExtra "NODE_ENV=production"

# Start service
nssm start HomeVault
```

---

## 📦 Dependencies

### Runtime
- `express` - Web framework
- `dotenv` - Environment variables
- `better-sqlite3` / `pg` - Database
- `drizzle-orm` - Type-safe ORM
- `multer` - File uploads
- `helmet` - Security headers
- `cors` - Cross-origin requests
- `pino` / `winston` - Logging
- `joi` - Validation
- `nanoid` - ID generation

### Development
- `typescript` - Type safety
- `ts-node-dev` - Hot reload
- `jest` - Testing
- `eslint` / `prettier` - Code quality
- `supertest` - API testing

---

## 🛠️ Development Phases

### ✅ Completed
- [x] Phase 1: Core setup (Express, TypeScript, env config)
- [x] Phase 2 (partial): Basic file storage & API

### 🚧 In Progress
- [ ] Phase 2: Complete storage service (streams, housekeeping)
- [ ] Phase 3: Database schema & migrations

### 📋 Planned
- [ ] Phase 4: Authentication & security
- [ ] Phase 5: Folder API
- [ ] Phase 6: Resumable uploads
- [ ] Phase 7: Sharing & email
- [ ] Phase 8: Search API
- [ ] Phase 9: People, faces & contacts
- [ ] Phase 10: Media analyzer worker
- [ ] Phase 11: Cleanup game
- [ ] Phase 12: Health checks & Windows service

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

---

## 📄 License

ISC

---

## 📞 Support

For issues and questions, please open an issue on the repository.