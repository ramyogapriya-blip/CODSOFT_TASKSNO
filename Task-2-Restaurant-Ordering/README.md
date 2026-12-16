# DineDesk - Restaurant Ordering Platform

**CodSoft Full Stack Web Development Internship | Task 2**

DineDesk is a responsive restaurant ordering demo. Customers can browse and search a menu, filter categories, manage a cart, place a delivery order, view recent orders, and request a table reservation.

## Features

- Responsive restaurant landing page and menu.
- Menu category filters and dish search.
- Add to cart, update quantities and remove items.
- Delivery fee calculation (free for orders of ₹499 or more).
- Checkout form with basic customer and phone validation.
- Order records saved on the server.
- Recent order list and order status display.
- Table reservation request form.
- Express REST API.
- JSON-file persistence for demo use.

## Technology

- Node.js
- Express.js
- HTML, CSS and JavaScript
- JSON file storage

> This is an internship MVP/demo. It does not process real payments, send SMS notifications, provide live delivery tracking, or include production customer/staff authentication. Orders and reservations are demo records stored locally on the server. Do not enter sensitive or real payment information.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

1. Open this folder in VS Code.
2. Open the terminal in this folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the server:

   ```bash
   npm start
   ```

5. Visit `http://localhost:3000`.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/menu` | Get menu |
| GET | `/api/menu?category=Pizza` | Filter menu |
| GET | `/api/orders` | List orders |
| POST | `/api/orders` | Place an order |
| PATCH | `/api/orders/:id/status` | Update order status |
| GET | `/api/reservations` | List reservations |
| POST | `/api/reservations` | Request a table reservation |
| GET | `/api/health` | Health check |

## Before submission

- Run the app locally and test menu filters and search.
- Add multiple dishes and update quantities in the cart.
- Place a test order using dummy contact details.
- Submit a table reservation request using test details.
- Take screenshots of the working app.
- Record a short demo video and explain the implemented features.
