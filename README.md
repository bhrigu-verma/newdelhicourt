# Court Data Fetcher & Mini-Dashboard

A comprehensive web application for fetching and displaying case information from Indian courts with a focus on the Delhi High Court.

## 🎯 Project Overview

This application allows users to search for court cases by Case Type, Case Number, and Filing Year, then displays comprehensive case information including parties, dates, and downloadable order/judgment PDFs.

**Target Court:** Delhi High Court (https://delhihighcourt.nic.in/)

## 🏗️ Architecture & Tech Stack

- **Frontend:** React 18 with TypeScript, Tailwind CSS, Lucide React icons
- **Backend:** Node.js with Express.js and TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Web Scraping:** Playwright with stealth plugin
- **File Handling:** Multer for PDF downloads
- **Validation:** Zod for schema validation
- **Security:** Helmet, CORS, rate limiting
- **Development:** Nodemon, Concurrently for hot reloading

## 📁 Project Structure

```
court-data-fetcher/
├── README.md
├── package.json
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── .gitignore
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── backend/
│   │   ├── server.ts
│   │   ├── config/
│   │   │   ├── database.ts
│   │   │   └── constants.ts
│   │   ├── controllers/
│   │   │   ├── caseController.ts
│   │   │   └── healthController.ts
│   │   ├── services/
│   │   │   ├── courtScraperService.ts
│   │   │   ├── pdfDownloadService.ts
│   │   │   └── databaseService.ts
│   │   ├── middleware/
│   │   │   ├── rateLimiter.ts
│   │   │   ├── errorHandler.ts
│   │   │   └── validation.ts
│   │   ├── models/
│   │   │   └── case.ts
│   │   ├── routes/
│   │   │   ├── caseRoutes.ts
│   │   │   └── healthRoutes.ts
│   │   └── utils/
│   │       ├── logger.ts
│   │       ├── captchaSolver.ts
│   │       └── helpers.ts
│   └── frontend/
│       ├── public/
│       │   ├── index.html
│       │   └── favicon.ico
│       ├── src/
│       │   ├── App.tsx
│       │   ├── index.tsx
│       │   ├── components/
│       │   │   ├── CaseSearchForm.tsx
│       │   │   ├── CaseDetails.tsx
│       │   │   ├── LoadingSpinner.tsx
│       │   │   ├── ErrorMessage.tsx
│       │   │   └── PDFViewer.tsx
│       │   ├── hooks/
│       │   │   └── useCaseSearch.ts
│       │   ├── services/
│       │   │   └── api.ts
│       │   ├── types/
│       │   │   └── case.ts
│       │   └── utils/
│       │       └── constants.ts
├── tests/
│   ├── backend/
│   │   ├── controllers/
│   │   ├── services/
│   │   └── integration/
│   └── frontend/
│       └── components/
├── docs/
│   ├── API.md
│   └── DEPLOYMENT.md
└── scripts/
    ├── setup.sh
    └── deploy.sh
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Docker & Docker Compose (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/court-data-fetcher.git
   cd court-data-fetcher
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Setup database**
   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

Visit http://localhost:3000 for the frontend and http://localhost:5000/api for the backend.

### Docker Setup (Alternative)

```bash
docker-compose up -d
```

## 🔧 Environment Variables

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/court_data_db"

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# CAPTCHA Service (optional)
CAPTCHA_API_KEY=your_2captcha_api_key
CAPTCHA_SERVICE_URL=http://2captcha.com

# Security
JWT_SECRET=your_jwt_secret_here
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log
```

## 🔍 CAPTCHA Strategy

### Current Approach: Multi-layered Bypass Strategy

1. **Stealth Mode:** Using Playwright with stealth plugin to avoid detection
2. **Session Management:** Maintaining browser sessions to reduce CAPTCHA frequency
3. **Request Throttling:** Implementing delays between requests
4. **User Agent Rotation:** Cycling through different browser signatures
5. **Manual Override:** Fallback option for users to solve CAPTCHA manually
6. **External Service Integration:** Optional integration with 2captcha service

### Implementation Details

The scraper service implements multiple strategies:
- **Primary:** Automated bypass using stealth techniques
- **Secondary:** Manual CAPTCHA solving interface
- **Tertiary:** External CAPTCHA solving service (2captcha)

## 📊 Database Schema

```sql
-- Cases table
CREATE TABLE cases (
  id SERIAL PRIMARY KEY,
  case_number VARCHAR(50) NOT NULL,
  case_type VARCHAR(100) NOT NULL,
  filing_year INTEGER NOT NULL,
  petitioner_name TEXT,
  respondent_name TEXT,
  filing_date DATE,
  next_hearing_date DATE,
  case_status VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders/Judgments table
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  case_id INTEGER REFERENCES cases(id),
  order_date DATE,
  order_type VARCHAR(50),
  pdf_url TEXT,
  pdf_filename VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Query logs table
CREATE TABLE query_logs (
  id SERIAL PRIMARY KEY,
  case_number VARCHAR(50),
  case_type VARCHAR(100),
  filing_year INTEGER,
  query_params JSONB,
  response_data JSONB,
  success BOOLEAN,
  error_message TEXT,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔌 API Endpoints

### Case Search
- `POST /api/cases/search` - Search for case by case number, type, and year
- Returns case details with orders/judgments

### PDF Download
- `GET /api/cases/:caseId/orders/:orderId/download` - Download specific order/judgment PDF

### Query History
- `GET /api/cases/history` - Get search history with pagination

### Health Check
- `GET /api/health` - System health and database connectivity

## 🧪 Testing

```bash
# Run all tests
npm test

# Run backend tests only
npm run test:backend

# Run frontend tests only
npm run test:frontend

# Run with coverage
npm run test:coverage
```

## 🐳 Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build manually
docker build -t court-data-fetcher .
docker run -p 3000:3000 -p 5000:5000 court-data-fetcher
```

## 📝 Usage Examples

### Basic Case Search

```javascript
const searchData = {
  caseType: "CRL.M.C.",
  caseNumber: "12345",
  filingYear: 2023
};

const response = await fetch('/api/cases/search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(searchData)
});
```

### Download PDF

```javascript
const downloadUrl = `/api/cases/${caseId}/orders/${orderId}/download`;
window.open(downloadUrl, '_blank');
```

## 🛡️ Security Features

- Rate limiting (100 requests per 15 minutes)
- CORS protection
- Helmet security headers
- Input validation with Zod
- SQL injection prevention with Prisma
- Error handling without information leakage

## 🚨 Error Handling

The application provides user-friendly error messages for:
- Invalid case numbers
- Court website downtime
- Network connectivity issues
- CAPTCHA failures
- PDF download errors
- Database connection issues

## 📈 Performance Features

- Database query optimization
- Response caching
- Concurrent request handling
- Connection pooling
- PDF streaming for large files

## 🔄 CI/CD Pipeline

GitHub Actions workflow included for:
- Automated testing
- Code quality checks
- Docker image building
- Deployment to staging/production

## 📚 Documentation

- [API Documentation](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Contributing Guidelines](CONTRIBUTING.md)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Delhi High Court for providing public access to case information
- Playwright team for excellent browser automation tools
- Prisma team for the amazing ORM
- React and Node.js communities

## 📞 Support

For issues and questions:
- Create an issue on GitHub
- Check existing documentation
- Review troubleshooting guide

---

**Note:** This application is designed for educational and legitimate research purposes. Please ensure compliance with the target court's terms of service and robots.txt guidelines. 