const express = require("express");
const helmet = require("helmet");
const ratelimiter = require("express-rate-limit");
// const morgan = require("morgan");
const winston = require("winston");

const app = express();
let serverstartTime = Date.now();

const globalRateLimiter = ratelimiter({
  windowMs: 60 * 1000,
  max: 3,
  message: "Too many requests, please try again after a minute",
});

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs.log", level: "info" }),
    new winston.transports.File({ filename: "error.log", level: "error" }),
  ],
});

let htmlPage = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>my Portfolio</title>
    <style>
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      button {
        padding: 10px;
        margin: 15px;
        color: white;
        border: none;
        border-radius: 5%;
        background-color: rgb(2, 118, 79);
      }
    </style>
  </head>
  <body>

    <section
      style="
        display: flex;
        flex-direction: column;
        color: white;
        align-items: center;
        justify-content: center;
        height: 100vh;
        width: 100vw;
        background-color: black;
      "
    >
      <h1 style="color: white; text-transform: uppercase">Nameet mandwal</h1>
      <p>software engineer</p>
      <a href="./project.html"><button>view projects</button></a>
    </section>

  </body>
</html>
`;

//middlewares
app.use(helmet()); //this will enable all the default security headers provided by helmet
app.use(globalRateLimiter); //this will apply the rate limiter to all routes in the application
// logger.error();
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Response
  res.status(statusCode).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : err.message,
  });
};
app.use(errorHandler);

//routes
app.get("/", (req, res) => {
  res.send(htmlPage);
});

app.get("/myserverpage", (req, res) => {
  try {
    if (req.query.error === "true") {
      throw new Error("This is a simulated error");
    }
    res.status(200).json({
      message: "hi from server",
    });
    logger.info(`Request received at ${new Date().toISOString()}`);
  } catch (error) {
    res.status(500).json({ message: error.message });
    logger.error(error.message);
  }
});

app.listen(8080, () => {
  console.log("Server is running on port 8080");
});
