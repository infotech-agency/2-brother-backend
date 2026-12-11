const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const { rateLimit } = require("express-rate-limit");
const payments = require("./routes/paymentRoutes");
const errorHandler = require("./middleware/errorHandler");
const { fail, send } = require("./utils/http");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS || 0));
const origins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((value) => value.trim());

app.use(helmet());
// app.use(cors({
//   origin(origin, callback) {
//     if (!origin || origins.includes(origin)) return callback(null, true);
//     callback(Object.assign(new Error('Origin is not allowed'), { status: 403 }));
//   }
// }));

const allowedOrigins = ["https://2brotherkitchensolution.com","https://www.2brotherkitchensolution.com","https://two-brothers-dash.vercel.app","https://eloquent-mediumblue-eagle-03.hostingersite.com", "https://cultural-mediumvioletred-swan-20.hostingersite.com", "http://localhost:5173", "http://127.0.0.1:5173"];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.use(morgan(":method :status :response-time ms"));
app.post("/api/payments/webhook", payments.webhook);
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 180,
    message: {
      success: false,
      message: "Too many requests. Try again shortly.",
    },
  }),
);
app.use(express.json({ limit: "128kb" }));

app.get("/api/health", (req, res) => send(res, { status: "ok" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payments", payments.router);
app.use("/api/admin", require("./routes/adminRoutes"));
app.use(() => fail(404, "Endpoint not found"));
app.use(errorHandler);

module.exports = app;
