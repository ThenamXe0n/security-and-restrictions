# 🛡️ Express Security & Logging Middleware Guide

This document covers **industry-grade usage** of:

* `helmet` (Security headers)
* `express-rate-limit` (Rate limiting)
* Logging middlewares:

  * Custom Logger
  * Morgan
  * Winston (Production logging)
* ✅ **Error Handling Middleware (NEW)**

---

#  1. Helmet (Security Middleware)

##  What is Helmet?

`helmet` helps secure your Express app by setting various HTTP headers.

##  Installation

```bash
npm install helmet
```

##  Industry-Grade Configuration

```js
import helmet from "helmet";

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "trusted-cdn.com"],
        styleSrc: ["'self'", "trusted-cdn.com"],
        imgSrc: ["'self'", "data:"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);
```

---

# 🚦 2. express-rate-limit

##  Installation

```bash
npm install express-rate-limit
```

##  Production Setup

```js
import rateLimit from "express-rate-limit";

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(globalLimiter);

// Strict limiter for auth routes
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: "Too many login attempts",
});

app.use("/api/auth/login", authLimiter);
```

---

#  3. Logging Middleware

---

##  3.1 Custom Logger

```js
const logger = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} - ${
        Date.now() - start
      }ms`
    );
  });

  next();
};

app.use(logger);
```

---

##  3.2 Morgan

```bash
npm install morgan
```

```js
import morgan from "morgan";

// dev
app.use(morgan("dev"));

// production
app.use(
  morgan("combined", {
    skip: (req, res) => res.statusCode < 400,
  })
);
```

---

##  3.3 Winston (Advanced Logger)

```bash
npm install winston
```

### Logger Setup

```js
import winston from "winston";

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});

export default logger;
```

---

# 4. Error Handling Middleware (IMPORTANT)

##  What is it?

A centralized middleware that catches all errors in your Express app.

 Must always be the **last middleware**

---

##  Industry-Grade Error Middleware

```js
import logger from "./logger.js";

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
  });

  // Response
  res.status(statusCode).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : err.message,
  });
};

export default errorHandler;
```

---

## ⚠️ Async Error Handling (Common Mistake)

Express **does NOT catch async errors automatically**

### ❌ Wrong

```js
app.get("/test", async (req, res) => {
  throw new Error("Crash");
});
```

---

### ✅ Correct (Wrapper)

```js
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.get(
  "/test",
  asyncHandler(async (req, res) => {
    throw new Error("Crash");
  })
);
```

---

##  Custom Error Class (Best Practice)

```js
class ApiError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

export default ApiError;
```

### Usage

```js
import ApiError from "./ApiError.js";

app.get("/user", (req, res, next) => {
  return next(new ApiError("User not found", 404));
});
```

---

##  404 Handler (Must Have)

```js
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});
```

---

#  Final Production Setup

```js
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import logger from "./logger.js";
import errorHandler from "./errorHandler.js";

const app = express();

// Security
app.use(helmet());

// Rate limiting
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
  })
);

// Logging
app.use(morgan("combined"));

// Routes
app.get("/", (req, res) => {
  res.send("API running...");
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Not Found" });
});

// Error handler (LAST)
app.use(errorHandler);

app.listen(5000);
```

---

#  Summary

| Layer            | Purpose                |
| ---------------- | ---------------------- |
| Helmet           | Security headers       |
| Rate Limit       | Prevent abuse          |
| Morgan           | HTTP logs              |
| Winston          | Persistent logs        |
| Error Middleware | Central error handling |

---

If you want to go deeper, next real upgrade would be:

*  **Structured logging with request IDs (traceId)**
*  **Centralized logging (ELK / Loki)**
*  **Redis-based rate limiter (cluster safe)**

Just say the word.
