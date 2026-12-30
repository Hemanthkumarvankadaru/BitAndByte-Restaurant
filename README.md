# BitAndByte Restaurant

BitAndByte Restaurant is an online food ordering web application. Customers can browse the menu, add dishes to their cart, pay online, and track their orders. Kitchen staff have a live kitchen display board to prepare orders, and restaurant admins can manage the menu, stock, orders, and revenue.

---

## What the App Does

### For Customers
- **Browse & Search Menu:** View dishes across 8 categories (Starters, Main Course, Biryani, Tandoor & Grill, Rice & Noodles, Desserts, Beverages, Combos & Meals), filter by vegetarian or in-stock items, and sort by price or name.

- **Account & Addresses:** Register with an email, phone number, and default delivery address; manage multiple saved addresses; change password.

- **Email Verification:** New customers get a link to confirm their email address. They can browse and fill the cart right away, but must verify before placing an order.

- **Forgot Password:** Reset a forgotten password with a one-time email link that works for 30 minutes.

- **Shopping Cart:** Add, update, or remove items. Out-of-stock or unavailable items are flagged automatically before checkout.

- **Checkout & Online Payment:** Orders are priced on the server (5% GST + ₹40 delivery fee, or free delivery on orders above ₹500) and paid online through Razorpay. In local `dev` mode without Razorpay keys, a built-in test payment page lets you simulate confirming or cancelling an order.

- **Order Tracking & History:** View active, delivered, and cancelled orders, see status timestamps, pay for pending orders, or cancel an order before preparation starts (stock is automatically restored).


### For Kitchen Staff
- **Kitchen Display Board (`/kitchen`):** Shows confirmed and preparing orders (oldest first), with a 5-second auto-refresh(i add redis later ) while the tab is open. Staff can start preparing an order and mark it as ready / out for delivery.

### For Admins
- **Dashboard & Revenue Reports (`/admin/dashboard`):** View today's orders, revenue (counted when orders are delivered), pending orders, low-stock items, and daily/weekly/monthly revenue charts.

- **Menu & Category Management:** Create, edit, activate/deactivate, or soft-delete menu items and categories, and update stock quantities safely.

- **Order Management:** Search and filter orders by status, date, or customer details, move orders through delivery stages, or cancel orders with a reason.

- **Staff Passwords:** The admin can reset a forgotten password by email, like a customer. When kitchen staff forget theirs, the request waits under **Password requests** in the admin panel, and the email is sent only after an admin approves it.

---

## Tech Stack

- **Backend (`backend/`):** Java 17, Spring Boot 4.1, Spring Security (JWT OAuth2 Resource Server), Spring Data JPA, Flyway migrations, H2 (local dev) / Oracle 19c / PostgreSQL, Razorpay Java SDK, springdoc Swagger UI.

- **Frontend (`frontend/`):** React 18, Vite 8, Material UI (MUI 9) with light and dark mode, React Router 7, Axios, Framer Motion, Recharts.

---

## Project Structure

```text
├── backend/       Spring Boot REST API (http://localhost:8080)
├── frontend/      React + Vite web app (http://localhost:5173)
└── .gitattributes GitHub language detection configuration
```

---
[![Architecture diagram of hemanthkumarvankadaru/bitandbyte-restaurant](https://gitdiagram.com/hemanthkumarvankadaru/bitandbyte-restaurant/diagram.png)](https://gitdiagram.com/hemanthkumarvankadaru/bitandbyte-restaurant?utm_source=readme&utm_medium=picture)

## How to Start the Backend

The backend uses the `dev` profile by default (an in-memory H2 database — no database setup required, data resets on restart).

### Option A: Quick Start (H2 In-Memory `dev` Profile)

1. Open a terminal in the `backend/` folder:
   ```powershell
   cd backend
   ```
2. Set `JAVA_HOME` (needed once per PowerShell window if not set globally):
   ```powershell
   $env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
   ```
3. Start the Spring Boot server:
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
   *(On Git Bash / Linux / macOS: `export JAVA_HOME="/c/Program Files/Java/jdk-17" && ./mvnw spring-boot:run`)*

> **Note:** On the first run, the backend automatically seeds 8 categories, 24 dishes, an admin account, and a kitchen account. Startup takes around 35–55 seconds on this machine.

### Option B: Start with Oracle 19c or PostgreSQL

1. Copy `backend/.env.example` to `backend/.env` and fill in your database credentials and secrets:
   - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
   - `BITANDBYTE_JWT_SECRET` (at least 32 characters)
   - `BITANDBYTE_ADMIN_PASSWORD` (must not be `admin` outside the `dev` profile)
   - `BITANDBYTE_KITCHEN_PASSWORD` (must not be `kitchen` outside the `dev` profile)
   - *(Optional)* `BITANDBYTE_KITCHEN_PHONE` (defaults to `9000000001`), `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
2. If using **Oracle 19c** on Windows, start the Oracle services in an **Administrator PowerShell** first:
   ```powershell
   Start-Service OracleOraDB19Home1TNSListener, OracleServiceORCL
   ```
3. Run the backend with the `oracle` or `postgres` profile:
   ```powershell
   cd backend
   $env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
   .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=oracle"
   ```
   *(Replace `oracle` with `postgres` for PostgreSQL.)*

### Optional: Turn On Emails (Gmail)

Order emails, email verification and forgot password are off until you add a Gmail account. While they are off, customers can order without verifying:

1. Turn on **2-Step Verification** for the Google account that will send the emails.
2. Create an **App Password** at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords). Your normal Gmail password will not work.
3. Add these to `backend/.env` and restart the backend:
   ```properties
   MAIL_USERNAME=your-address@gmail.com
   MAIL_PASSWORD=your16letterapppassword
   BITANDBYTE_FRONTEND_URL=http://localhost:5173
   ```
   `BITANDBYTE_FRONTEND_URL` is the website address used for the links in emails. Change it when you deploy.

The backend log says `Customer emails are on.` at startup. To use another mail server, see the `MAIL_*` settings in `backend/.env.example`.

**Staff accounts:** The default admin and kitchen addresses end in `.local` and cannot receive email. Log in as admin, open **Account settings**, and save your real address under **Recovery email**, then open the link you get. The admin enters the kitchen address when approving a request.

### Useful Backend URLs

- **Health Check:** [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health)
- **Swagger API Docs:** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **H2 Database Console (`dev` profile only):** [http://localhost:8080/h2-console](http://localhost:8080/h2-console)
  - JDBC URL: `jdbc:h2:mem:bitandbyte` | Username: `sa` | Password: *(leave empty)*

---

## How to Start the Frontend

Keep the backend running in its terminal, then open a **second terminal**:

1. Go to the `frontend/` folder:
   ```powershell
   cd frontend
   ```
2. Install packages (only needed the first time, or after dependency changes):
   ```powershell
   npm install
   ```
3. Start the Vite dev server:
   ```powershell
   npm run dev
   ```
4. Open your browser at **[http://localhost:5173](http://localhost:5173)**.

*(Vite automatically proxies `/api` and `/actuator` requests to `http://localhost:8080`, so no extra frontend `.env` setup is needed for local development.)*

---

## Default Accounts inserted

On startup, the backend creates these staff accounts if they do not exist yet:

| Role | Username | Password | Access |
|---|---|---|---|
| **Admin** | `admin` | `admin` on `dev` profile, or `BITANDBYTE_ADMIN_PASSWORD` from `backend/.env` | Admin dashboard, menu, stock, orders, revenue, kitchen display |
| **Kitchen Staff** | `kitchen` | `kitchen` on `dev` profile, or `BITANDBYTE_KITCHEN_PASSWORD` from `backend/.env` | Kitchen display (`/kitchen`) |
| **Customer** | *Register on `/register`* | *Your chosen password* | Menu, cart, checkout, order tracking, profile |

---

## Running Tests & Checks

### Backend Tests
```powershell
cd backend
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
.\mvnw.cmd test
```

### Frontend Tests, Lint & Build
```powershell
cd frontend
npm test
npm run lint
npm run build
```

---

## Upcoming Changes

Planned improvements and upcoming features for the project:

- **Real-Time Updates (WebSockets & Redis):** Replace the 5-second auto-refresh polling on the Kitchen Display Board and order tracking pages with instant live updates.

- **Full Razorpay Payment Integration:** Configure Razorpay keys, handle late payment captures after order timeouts, improve webhook error responses, disable Cash on Delivery on the backend API, and add signature verification tests.


- **Admin Refund Tracking:** Let admins view orders waiting for refunds (`REFUND_PENDING`) and mark or process them as refunded.

- **Login Rate Limiting:** Add login attempt throttling by IP and username to block brute-force password guessing.

- **UI & Mobile Polish:** Verify every page on mobile screens (360px+) in both light and dark modes, clean up notifications and error states, and improve accessibility.

- **Production Deployment:** Add a `prod` profile with Swagger and H2 console disabled, strict CORS and secrets validation, HTTPS, database backups, and Docker/Nginx setup.
