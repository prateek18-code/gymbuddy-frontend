<<<<<<< HEAD
# GymBuddy Frontend

React + Vite, react-router (data router with `AppLayout`), Redux Toolkit (RTK Query), react-hook-form, Tailwind v4, GSAP + ScrollTrigger, Lenis, Framer Motion, socket.io-client.

## Run
```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:3000/api
npm run dev              # http://localhost:5173
```

## Backend .env (required for this frontend to work)
```
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173   # must match exactly: CORS, socket.io and cookies
API_URL=http://localhost:3000      # used in the password-reset email link
MONGODB_URI=...
REDIS_URI=...
ACCESS_TOKEN_SECRET=...
REFRESH_TOKEN_SECRET=...
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d
EMAIL_USER=...
EMAIL_PASS=...
IMAGEKIT_PUBLIC_KEY=...
IMAGEKIT_PRIVATE_KEY=...
IMAGEKIT_URL_ENDPOINT=...
```

## Structure
```
src/
  app/         store.js, api.js (every backend endpoint), router.jsx (loaders + guards)
  features/    auth, theme, discover (redux slices)
  lib/         socket.js, gsap.js, payloads.js, constants.js, utils.js
  components/  layout/ motion/ buddy/ forms/ ui/
  pages/       Landing, Login, Register, ForgotPassword, Onboarding, Discover,
               Requests, Buddies, Chat, Notifications, Profile, Preferences, Settings
```
=======
# GymBuddy 🏋️

### Find Your Gym Buddy. Build Consistency. Grow Together.

GymBuddy is a fitness-focused social platform that helps people discover gym partners, connect with like-minded fitness enthusiasts, and stay consistent with their fitness goals.

### ✨ What is GymBuddy?

Finding motivation to stay consistent at the gym isn't always easy. GymBuddy aims to solve this by connecting people with compatible workout partners.

### 🚀 Key Features

- User Authentication
- Fitness Profile Creation
- Gym Buddy Discovery
- Personalized Matching
- Connection Requests
- Real-Time Chat
- Notifications
- Fitness Preferences

### 🛠️ Tech Stack

React.js • Vite • Redux Toolkit • Tailwind CSS • React Router • Axios • Socket.IO

---

**GymBuddy — Better Together, Stronger Together.**
>>>>>>> 30409b005fe5f1cccfeae598261d568b9f3caa29
