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
