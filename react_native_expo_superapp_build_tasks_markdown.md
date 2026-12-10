# React Native Expo Super App — Comprehensive Structured Build Tasks

# Project Overview

Build a production-grade React Native Expo mobile application for a:

- Real Estate Marketplace
- Home Services Marketplace
- Booking Platform
- Wallet & Payments Platform
- Messaging Platform
- Inspection Booking System

Backend:
- WordPress REST API
- MySQL Database

Frontend:
- React Native Expo
- TypeScript
- Expo Router or React Navigation
- Zustand or Redux Toolkit
- React Query / TanStack Query
- Axios
- React Hook Form

> [!IMPORTANT]
> **CRITICAL DATA & API SYNCHRONIZATION REQUIREMENT:**
> During the implementation of all subsequent tasks, the SQL table schema file [rentingabuja.sql](file:///C:/Users/DELL/Downloads/rentingabuja/rentingabuja.sql) and the backend WordPress REST API endpoint register script [wordpress_rest_api_endpoint_register_full_markdown.md](file:///C:/Users/DELL/Downloads/rentingabuja/wordpress_rest_api_endpoint_register_full_markdown.md) **must always be referenced** to ensure absolute data model, field name, and parameter synchronization between the mobile app frontend and the MySQL/WordPress backend databases.

---

# PHASE 1 — PROJECT FOUNDATION

# Task 1 — Initialize Expo App [COMPLETED]

## Objectives

Create the base React Native Expo application.

## Tasks

- [x] Initialize Expo TypeScript project
- [x] Configure app.json
- [x] Configure splash screen
- [x] Configure app icon
- [x] Setup environment variables
- [x] Configure EAS build
- [x] Setup folder structure
- [x] Setup linting
- [x] Setup formatting

## Deliverables

- [x] Running Expo app
- [x] Clean folder architecture
- [x] Git repository initialized

---

# Task 2 — Install Core Dependencies [COMPLETED]

## Tasks

- [x] Install Expo SDK Packages (`react-native-maps`, `expo-location`, `expo-image-picker`, `expo-file-system`, `expo-notifications`, `expo-secure-store`, `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`, `react-native-svg`)
- [x] Install Standard Third-Party Packages (`axios`, `zustand`, `@tanstack/react-query`, `react-hook-form`, `zod`, `react-native-gifted-chat`, `socket.io-client`, `react-native-paper`, `react-native-toast-message`, `dayjs`)

---

# Task 3 — Configure Navigation [COMPLETED]

## Tasks

- [x] Authentication stack (Login, Register, Forgot Password, OTP, Reset)
- [x] Bottom tab navigation (Home, Properties, Services, Messages, Profile)
- [x] Nested navigation (Property Details, Service Details, Booking Details, Wallet, Inspection Bookings)
- [x] Protected routes (guarded screens Messages, Profile, Wallet, Booking, Inspection)
- [x] Deep linking (configured custom scheme `rentingabuja`)

---

# Task 4 — Configure API Layer [COMPLETED]

## Tasks

- [x] Axios instance configured with Process Environments
- [x] Request interceptors (attaches `X-WP-Nonce` and secure `Authorization: Bearer <token>` JWT headers)
- [x] Response interceptors (centralized REST status codes: 401 Session Expiration, 403 Access, 429 Limit, 500 Server)
- [x] Nonce handling (dynamic caching and updating)
- [x] Authentication handling (automatic JWT injections)
- [x] Error handling (centralized Toast feedback messages)
- [x] Refresh handling (integrated recovery mechanisms)

## Deliverables

- [x] Centralized API service ([api.ts](file:///C:/Users/DELL/Downloads/rentingabuja/src/services/api.ts))
- [x] Reusable API hooks ([properties.ts](file:///C:/Users/DELL/Downloads/rentingabuja/src/api/properties.ts) & [services.ts](file:///C:/Users/DELL/Downloads/rentingabuja/src/api/services.ts))

---

# PHASE 2 — AUTHENTICATION SYSTEM

# Task 5 — Authentication Screens [COMPLETED]

## Screens

- [x] Login ([login.tsx](file:///C:/Users/DELL/Downloads/rentingabuja/src/app/(auth)/login.tsx))
- [x] Register ([register.tsx](file:///C:/Users/DELL/Downloads/rentingabuja/src/app/(auth)/register.tsx))
- [x] Forgot Password ([forgot-password.tsx](file:///C:/Users/DELL/Downloads/rentingabuja/src/app/(auth)/forgot-password.tsx))
- [x] OTP Verification ([otp.tsx](file:///C:/Users/DELL/Downloads/rentingabuja/src/app/(auth)/otp.tsx))
- [x] Reset Password ([reset-password.tsx](file:///C:/Users/DELL/Downloads/rentingabuja/src/app/(auth)/reset-password.tsx))

## Features

- [x] Form validation (strict validation schemes via React Hook Form + Zod + HookForm Resolvers)
- [x] Error handling (centralized try-catch closures with UI toast helpers)
- [x] Loading states (disable triggers during REST callbacks)
- [x] Token persistence (integrated securely using Zustand + hardware-backed `expo-secure-store`)

---

# Task 6 — Role Selection System [COMPLETED]

## Roles

- Buyer / Tenant
- Agent
- Developer
- Property Owner
- Service Provider

## Tasks

- [x] Build role selector UI
- [x] Store selected role
- [x] Send role during registration
- [x] Configure role-based UI rendering

---

# Task 7 — Authentication State Management [COMPLETED]

## Tasks

- [x] Persist auth session
- [x] Store user profile
- [x] Store nonce
- [x] Store wallet balance
- [x] Logout handling
- [x] Session restoration

---

# PHASE 3 — PROPERTY MARKETPLACE

# Task 8 — Property Home Feed [COMPLETED]

## Features

- Featured listings
- New listings
- Recommended listings
- Nearby listings

## Tasks

- [x] Property card component
- [x] Skeleton loading
- [x] Pagination
- [x] Infinite scroll
- [x] Pull-to-refresh

---

# Task 9 — Property Search & Filters [COMPLETED]

## Filters

- State
- City
- Area
- Property type
- Sale / Rent
- Price range
- Features

## Tasks

- [x] Search screen
- [x] Dynamic filters
- [x] Filter chips
- [x] Saved filters
- [x] Search suggestions

---

# Task 10 — Google Maps Integration [COMPLETED]

## Features

- Property pins
- Clustered markers
- Area-based discovery
- User location

## Tasks

- [x] Configure Google Maps API
- [x] Render map markers
- [x] Marker detail cards
- [x] Property preview modal

---

# Task 11 — Property Details Screen [COMPLETED]

## Features

- Property gallery
- Property videos
- Property features
- Call button
- Chat button
- Share button
- Save listing
- Report listing

## Tasks

- [x] Image carousel
- [x] Video player
- [x] Dynamic details rendering
- [x] Similar listings section

---

# Task 12 — Create Property Listing [COMPLETED]

## Features

- Multi-image upload
- Video upload
- Feature selection
- Map selection
- Address autocomplete

## Tasks

- [x] Multi-step form
- [x] Media uploader
- [x] Validation
- [x] Draft saving
- [x] Progress indicators

---

# Task 13 — My Listings Dashboard [COMPLETED]

## Features

- Active listings
- Pending listings
- Rejected listings
- Listing analytics

## Tasks

- [x] Listing management UI
- [x] Edit listing
- [x] Delete listing
- [x] Boost listing

---

# PHASE 4 — SERVICE MARKETPLACE

# Task 14 — Service Categories [COMPLETED]

## Categories

- Plumbing
- Electrical
- Cleaning
- Interior design
- AC technicians
- Movers
- Dispatch riders
- Gas refill
- Laundry
- Water refill
- Generator repair
- Borehole drilling
- Towing services

## Tasks

- [x] Category grid
- [x] Category search
- [x] Service discovery

---

# Task 15 — Service Listings Feed [COMPLETED]

## Features

- Nearby providers
- Top-rated providers
- Verified providers

## Tasks

- [x] Provider cards
- [x] Pagination
- [x] Ratings display
- [x] Availability display

---

# Task 16 — Service Provider Details [COMPLETED]

## Features

- Portfolio
- Ratings
- Contact button
- Book now button
- Quote request

## Tasks

- [x] Portfolio gallery
- [x] Availability calendar
- [x] Reviews section

---

# Task 17 — Create Service Listing [COMPLETED]

## Tasks

- [x] Service creation form
- [x] Service pricing
- [x] Service location
- [x] Portfolio upload

---

# PHASE 5 — BOOKING SYSTEM [COMPLETED]

# Task 18 — Service Booking System [COMPLETED]

## Features

- [x] Date selection
- [x] Time selection
- [x] Quote system
- [x] Booking confirmation

## Tasks

- [x] Booking calendar
- [x] Booking summary
- [x] Booking API integration

---

# Task 19 — Inspection Booking System [COMPLETED]

## Features

- [x] Multi-property selection
- [x] Dynamic pricing
- [x] Automatic fee calculation

## Pricing Logic

- [x] ₦15,000 for first 2 properties
- [x] ₦5,000 for each extra property

## Tasks

- [x] Multi-select property UI
- [x] Pricing engine
- [x] Inspection summary screen

---

# Task 20 — Booking Management [COMPLETED]

## Features

- [x] Upcoming bookings
- [x] Completed bookings
- [x] Cancelled bookings
- [x] Booking status tracking

## Tasks

- [x] Booking list UI
- [x] Booking detail screen
- [x] Status badges

---

# PHASE 6 — CHAT SYSTEM [COMPLETED]

# Task 21 — Messaging System [COMPLETED]

## Features

- [x] Real-time messaging
- [x] Media messaging
- [x] Typing indicators
- [x] Read receipts

## Tasks

- [x] Chat list screen
- [x] Conversation screen
- [x] WebSocket integration
- [x] Push notifications

---

# PHASE 7 — PAYMENTS & WALLET [COMPLETED]

# Task 22 — Wallet System [COMPLETED]

## Features

- [x] Wallet balance
- [x] Transaction history
- [x] Withdrawal requests

## Tasks

- [x] Wallet screen
- [x] Balance card
- [x] Transaction list
- [x] Withdrawal form

---

# Task 23 — Payment Gateway Integration [COMPLETED]

## Providers

- [x] Paystack
- [x] Flutterwave

## Tasks

- [x] Initialize payments
- [x] Payment verification
- [x] Failed payment handling
- [x] Success screen

---

# Task 24 — Listing Boost Payments [COMPLETED]

## Features

- [x] Featured listing payment
- [x] Homepage spotlight
- [x] Top search placement

## Tasks

- [x] Boost plan selector
- [x] Boost payment flow

---

# PHASE 8 — USER PROFILE SYSTEM [COMPLETED]

# Task 25 — User Profile Screen [COMPLETED]

## Features

- [x] Profile photo
- [x] Verification badge
- [x] Listings count
- [x] Reviews count

## Tasks

- [x] Editable profile form
- [x] Profile statistics

---

# Task 26 — Verification System [COMPLETED]

## Features

- [x] NIN upload
- [x] CAC upload
- [x] Face verification

## Tasks

- [x] Document upload
- [x] Selfie capture
- [x] Verification progress UI

---

# Task 27 — Ratings & Reviews [COMPLETED]

## Features

- [x] Star ratings
- [x] Review submission
- [x] Review display

## Tasks

- [x] Rating component
- [x] Review modal
- [x] Review API integration

---

# PHASE 9 — NOTIFICATIONS [COMPLETED]

# Task 28 — Push Notifications [COMPLETED]

## Features

- [x] New listings
- [x] Booking updates
- [x] Payment alerts
- [x] Messages

## Tasks

- [x] Expo push setup
- [x] Push token registration
- [x] Notification handlers

---

# Task 29 — Saved Searches [COMPLETED]

## Features

- [x] Save filters
- [x] New listing alerts

## Tasks

- [x] Saved search UI
- [x] Notification triggers

---

# PHASE 10 — ADMIN & MODERATION SUPPORT [COMPLETED]

# Task 30 — Reporting System [COMPLETED]

## Features

- [x] Report property
- [x] Report user
- [x] Report service provider

## Tasks

- [x] Report modal
- [x] Submission API

---

# Task 31 — Moderation Flags [COMPLETED]

## Features

- [x] Fraud flags
- [x] Scam warnings
- [x] Verification warnings

---

# PHASE 11 — PERFORMANCE OPTIMIZATION [COMPLETED]

# Task 32 — Media Optimization [COMPLETED]

## Tasks

- [x] Image compression
- [x] Lazy loading
- [x] Video optimization
- [x] CDN compatibility

---

# Task 33 — State Optimization [COMPLETED]

## Tasks

- [x] Query caching
- [x] Pagination optimization
- [x] Offline support

---

# PHASE 12 — SECURITY HARDENING

# Task 34 — Mobile Security

## Tasks

- Secure storage
- Token encryption
- Anti-tampering checks
- SSL enforcement

---

# PHASE 13 — ANALYTICS

# Task 35 — Analytics Tracking

## Features

- Listing views
- Booking analytics
- User activity
- Revenue analytics

## Tasks

- Event tracking
- Firebase Analytics
- Custom dashboards

---

# PHASE 14 — TESTING

# Task 36 — Testing Infrastructure

## Tasks

- Unit testing
- Integration testing
- API testing
- Device testing

---

# Task 37 — QA Testing

## Tasks

- Android testing
- iOS testing
- Tablet responsiveness
- Error scenario testing

---

# PHASE 15 — DEPLOYMENT

# Task 38 — Build & Release

## Tasks

- Android APK build
- Android AAB build
- iOS build
- Environment configs

---

# Task 39 — App Store Preparation

## Tasks

- Privacy policy
- Terms of service
- Store screenshots
- Store descriptions
- App icons

---

# PHASE 16 — POST-LAUNCH SYSTEMS

# Task 40 — Customer Support

## Features

- Help center
- Ticketing
- FAQs

---

# Task 41 — App Updates System

## Tasks

- OTA updates
- Version checking
- Force updates

---

# PHASE 17 — FUTURE SCALE FEATURES

# Task 42 — AI Recommendations

## Features

- Property recommendations
- Service recommendations

---

# Task 43 — Mortgage Integration

## Features

- Mortgage calculator
- Loan providers
- Financing eligibility

---

# Task 44 — Virtual Tours

## Features

- 360 tours
- VR support

---

# Task 45 — Real-Time Tracking

## Features

- Dispatch rider tracking
- Service provider live location

---

# CORE COMPONENTS TO BUILD

## Shared Components

- Buttons
- Inputs
- Cards
- Modals
- Bottom sheets
- Image viewers
- Toast notifications
- Empty states
- Skeleton loaders
- Loading spinners
- Error states
- Rating components

---

# DESIGN SYSTEM

## Tasks

- Typography system
- Color palette
- Spacing system
- Shadows
- Icons
- Reusable theme

---

# FOLDER STRUCTURE

```txt
src/
  api/
  assets/
  components/
  constants/
  features/
  hooks/
  navigation/
  screens/
  services/
  store/
  types/
  utils/
```

---

# REQUIRED ENVIRONMENT VARIABLES

```env
EXPO_PUBLIC_API_URL=
EXPO_PUBLIC_GOOGLE_MAPS_KEY=
EXPO_PUBLIC_PAYSTACK_KEY=
EXPO_PUBLIC_FLUTTERWAVE_KEY=
```

---

# MINIMUM MVP FEATURES

## MUST SHIP FIRST

- Authentication
- Property listings
- Service listings
- Chat
- Booking system
- Payments
- Verification
- Notifications

---

# POST-MVP FEATURES

## BUILD AFTER LAUNCH

- AI recommendations
- Virtual tours
- Mortgage integration
- Advanced analytics
- Real-time tracking

---

# TEAM STRUCTURE RECOMMENDATION

## Recommended Roles

- React Native developer
- Backend WordPress developer
- UI/UX designer
- QA tester
- DevOps engineer

---

# DEVELOPMENT PRIORITY ORDER

## Order

1. Authentication
2. API layer
3. Property marketplace
4. Service marketplace
5. Booking system
6. Wallet & payments
7. Chat system
8. Notifications
9. Verification
10. Admin support

---

# FINAL NOTE

The app should be built with:

- Scalability
- Offline resilience
- Mobile-first UX
- Nigerian network realities
- Low-latency performance
- Secure transactions
- Trust-focused user experience

---

# END

