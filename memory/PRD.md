# Pizza Builder Pro - PRD

## Original Problem Statement
Create a full stack pizza ordering app using React, MongoDB, and Node.js with:
1. Admin and user login with registration, email verification, and forgot password
2. User dashboard showing available pizza varieties
3. Custom pizza builder (Base → Sauce → Cheese → Veggies → Meat → Checkout)
4. Razorpay payment integration (test mode)
5. Admin inventory management with stock tracking
6. Low stock email alerts when stock < 20 units
7. Admin order status management (Order Received → In Kitchen → Sent to Delivery)
8. Real-time order status updates for users

## User Personas
1. **Customer** - Orders pizza, tracks orders, customizes pizza
2. **Admin** - Manages inventory, updates order status, monitors low stock alerts

## Core Requirements
- JWT-based authentication with httpOnly cookies
- Email verification via Resend
- Password reset functionality
- Role-based access control (user/admin)
- Real-time order tracking

## Technical Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI + MongoDB (Motor)
- **Auth**: JWT with bcrypt password hashing
- **Payments**: Razorpay (test mode)
- **Email**: Resend API

## What's Been Implemented (March 2026)
### Authentication System
- [x] User registration with email verification
- [x] JWT-based login with httpOnly cookies
- [x] Admin seeding on startup
- [x] Forgot password / Reset password flow
- [x] Brute force protection

### User Features
- [x] Landing page with CTA
- [x] User dashboard with pizza varieties
- [x] 6-step pizza builder (Base → Sauce → Cheese → Veggies → Meat → Checkout)
- [x] Razorpay checkout integration (test mode - placeholder keys)
- [x] Order history view
- [x] Real-time order status tracking

### Admin Features
- [x] Admin dashboard with stats (orders, revenue, pending, low stock)
- [x] Inventory management with edit functionality
- [x] Order management with status updates
- [x] Low stock alerts section
- [x] Email notifications for low stock (when stock < 20)

### Database Collections
- users, orders, ingredients, pizzas, password_reset_tokens, email_verification_tokens, login_attempts

## Prioritized Backlog
### P0 (Critical)
- [x] All core features implemented

### P1 (High Priority)
- [ ] Add real Razorpay test keys
- [ ] Add real Resend API key
- [ ] Email templates for order confirmations

### P2 (Medium Priority)
- [ ] Order notifications via SMS (Twilio)
- [ ] Multiple pizza ordering in single order
- [ ] User profile management
- [ ] Order history filtering

### P3 (Nice to Have)
- [ ] Pizza builder preview image
- [ ] Saved favorite pizzas
- [ ] Loyalty points system
- [ ] Analytics dashboard for admin

## Mocked/Placeholder Integrations
- **Razorpay**: Using placeholder test keys (rzp_test_placeholder)
- **Resend**: Using placeholder API key (re_placeholder_update_me)

## Next Tasks
1. User should provide real Razorpay test keys for payment testing
2. User should provide Resend API key for email functionality
3. Test complete order flow end-to-end with real keys
