# Event Ticket Booking System

A full-stack event ticket booking application built using React, TypeScript, Node.js, Express, PostgreSQL, and Prisma ORM. The system supports user authentication, event discovery, ticket booking, booking management, and administrator controls.

## Features

### User Authentication
- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control for users and administrators.

### Event Management
- Browse upcoming events.
- Search and filter events by name, venue, category, date, and ticket price.
- View event details and ticket availability.
- Administrators can create, update, cancel, and delete events.
- Administrators can add seats to existing events.

### Ticket Booking
- Book tickets for available events.
- Calculate booking totals based on ticket quantity.
- Automatically decrease available seats after successful booking.
- Prevent bookings when sufficient seats are unavailable.
- Store booking details and total price.

### Booking Management
- View personal booking history.
- Cancel eligible bookings.
- Restore available seats when a booking is cancelled.
- Prevent users from cancelling bookings belonging to other users.

### Administrator Features
- Access a dedicated administration dashboard.
- Manage events and ticket availability.
- Control event cancellation and deletion.

## Technology Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- Vitest
- React Testing Library

### Backend
- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- JWT
- bcrypt
- Zod
- Vitest
- Supertest

## Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── validators/
│   └── tests/
│       ├── integration/
│       └── unit/
├── frontend/
│   └── src/
├── prompts/
├── screenshots/
├── test-report/
├── MY_AI_USAGE.md
└── README.md
```

## Installation and Setup

### Prerequisites
- Node.js (v20 or later recommended)
- npm
- PostgreSQL

### 1. Clone the repository

```bash
git clone <repository-url>
cd event-ticket-booking
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using the provided `.env.example` and configure the required environment variables:

- `NODE_ENV`
- `PORT`
- `CORS_ORIGIN`
- `DATABASE_URL`
- `JWT_SECRET`

Configure your PostgreSQL database and run the Prisma migrations as required by the project.

Generate the Prisma Client:

```bash
npm run prisma:generate
```

Start the backend development server:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file using `.env.example` and configure:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The Vite development server runs on port `5173` by default.

## Testing

### Frontend Tests

Run the frontend test suite:

```bash
cd frontend
npx vitest run
```

Run tests with coverage:

```bash
npx vitest run --coverage
```

### Backend Tests

Run the backend test suite:

```bash
cd backend
npx vitest run
```

### Verified Test Results

| Component | Test Files | Tests Passed |
|---|---:|---:|
| Frontend | 1 | 27 |
| Backend | 4 | 27 |
| **Total** | **5** | **54** |

### Frontend Coverage

| Metric | Coverage |
|---|---:|
| Statements | 72.76% |
| Branches | 79.80% |
| Functions | 83.78% |
| Lines | 72.76% |

### Build Verification

- Frontend production build: Passed.
- Frontend TypeScript check: Passed.
- Backend TypeScript build: Passed.

## AI Usage

Refer to [MY_AI_USAGE.md](MY_AI_USAGE.md) for the AI usage disclosure and complete development conversation history.

## Screenshots and Test Reports

## Screenshots

### Login Page
![Login Page](screenshots/01-login.png)

### Events Dashboard
![Events Dashboard](screenshots/02-events-dashboard.png)

### Booking Interface
![Booking Interface](screenshots/04-booking-interface.png)

### My Bookings
![My Bookings](screenshots/05-my-bookings.png)

### Admin Dashboard
![Admin Dashboard](screenshots/06-admin-dashboard.png)

## Test Reports

Test documentation and reports are maintained in the `test-report/` directory.

## Development Approach

The application was developed incrementally using a Test-Driven Development approach. The backend separates request handling, validation, authentication, and business logic into dedicated modules. The frontend uses reusable React components and a separate API communication layer.

The system emphasizes input validation, secure authentication, role-based authorization, booking ownership, and ticket availability consistency.