# FoodieHub Backend API

Node.js + Express.js + MongoDB (Mongoose) REST API with Zod validation, JWT auth, bcrypt hashing, and server-side cart/order price recalculation.

## Setup

```bash
cd backend
npm install
npm run seed
npm run dev
```

## Demo Credentials
- **Email:** `aarav.sharma@foodiehub.in`
- **Password:** `foodie123`

## API Endpoints (`/api/v1`)
- `GET /health`
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- `PATCH /users/profile`, `POST /users/addresses`, `PATCH /users/addresses/select`, `DELETE /users/addresses/:addressId`
- `GET /categories`, `GET /restaurants`, `GET /restaurants/:id`, `GET /foods`, `GET /foods/:id`, `GET /coupons`
- `GET /wishlist`, `POST /wishlist/foods/:foodId/toggle`, `POST /wishlist/restaurants/:restaurantId/toggle`
- `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:cartKey`, `DELETE /cart/items/:cartKey`, `DELETE /cart/clear`, `POST /cart/coupon`, `DELETE /cart/coupon`
- `GET /orders`, `POST /orders`, `GET /orders/:id`, `PATCH /orders/:id/advance`, `PATCH /orders/:id/cancel`
