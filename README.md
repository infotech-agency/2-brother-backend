# Cooktech Kitchen Industry Backend

Express and MongoDB API for Cooktech's commercial kitchen equipment catalog, customer carts, online payments, self-pickup, delivery and order management. The project uses plain CommonJS JavaScript, Mongoose, Cloudinary, Razorpay, Google Sign-In and JWTs. Admin and customer tokens carry separate roles.

## Prerequisites

- Node.js 22 or later and npm.
- MongoDB Atlas, or local MongoDB running as a replica set. Payments, product category changes and cart merge use MongoDB transactions.
- A Cloudinary account for images, Razorpay Test Mode credentials, and a Google OAuth web client for customer sign-in.
- VS Code REST Client for the examples in api.http.

## Local setup

1. Extract the project and open a terminal in the folder with package.json.
2. Run `npm ci` and copy `.env.example` to `.env`.
3. In MongoDB Atlas, create a deployment and a database user with read/write access to your Cooktech database. Add your machine's IP to Network Access, select Connect → Drivers, and copy the `mongodb+srv://` URI into `MONGO_URI`. URL-encode special characters in the database password and include the database name before the URI query.
4. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"` and paste it into `JWT_SECRET`. Set `CLIENT_URL` to the frontend origin, using commas for multiple origins. Configure `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`.
5. In Cloudinary, open the product environment's API keys and copy the cloud name, API key and API secret into the three Cloudinary variables.
6. In Razorpay Dashboard, switch to **Test Mode** and generate API keys. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Set payment capture to automatic. Keep the Key Secret on the server.
7. In Google Cloud Console, configure the OAuth consent screen and create a **Web application** OAuth client. Add the storefront's browser origin to Authorized JavaScript origins and copy the Client ID into `GOOGLE_CLIENT_ID`. Pass the same client ID to Google Identity Services on the frontend.
8. Set `SHIPPING_CHARGE` to the approved flat delivery rate in INR. The default is zero. Self-pickup always costs zero. Display the pickup address and pickup hours supplied by Cooktech on the frontend.
9. Run the seeders and start the API.

```sh
npm run seed:admin
npm run seed:categories
npm run seed:products
npm run dev
```

`npm start` runs the API without file watching. The seeders preserve edits to existing records. The catalog contains no prices, so the eight samples start inactive with price and stock set to zero. Enter approved prices and available stock before activating them. The samples contain no images.

## Fulfillment

| Checkout field | Address | Charge | Admin status |
| --- | --- | --- | --- |
| `fulfillmentMethod: "pickup"` | Omit it | ₹0 | Use `picked_up` after handover |
| `fulfillmentMethod: "delivery"` | Required | `SHIPPING_CHARGE` in INR | Use `shipped` and `delivered` |
| Field omitted | Required | Same as delivery | Existing delivery behavior |

The backend stores the fulfillment method and shipping fee in the order. For existing orders missing a fulfillment method, delivery is the default. The fee covers delivery arranged by Cooktech. Staff can enter a courier name and tracking reference for a delivery. Set the flat fee once the client confirms it. There is no booking or live quote call to Porter. Treat checkout's returned shipping charge and total as the amount to show the buyer.

## API

Successful responses use `{ success: true, data }`. Errors use `{ success: false, message }`. Use `Authorization: Bearer <token>` for JWTs. A guest cart uses an unguessable UUID from `crypto.randomUUID()` in `x-guest-id`. Keep the same UUID in the browser until the cart is merged or cleared.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | /api/health | Public | Process health |
| POST | /api/auth/admin/login | Public | Email and password |
| POST | /api/auth/google | Public | Exchange Google ID token for customer JWT |
| GET | /api/auth/me | Customer | Customer profile |
| GET | /api/categories | Public | Active categories |
| GET | /api/categories/:id | Public | Active category |
| POST | /api/categories | Admin | Create category and optionally upload `image` |
| PUT | /api/categories/:id | Admin | Edit category and optionally replace `image` |
| DELETE | /api/categories/:id | Admin | Delete category if empty |
| GET | /api/products | Public | Search active products |
| GET | /api/products/:idOrSlug | Public | Read active product |
| POST | /api/products | Admin | Create product |
| PUT | /api/products/:id | Admin | Edit product and images |
| DELETE | /api/products/:id | Admin | Delete product and clean up images |
| GET | /api/cart | Guest or customer | Cart and current prices |
| POST | /api/cart/add | Guest or customer | Add a quantity |
| PUT | /api/cart/update | Guest or customer | Replace a quantity |
| DELETE | /api/cart/remove/:productId | Guest or customer | Remove a product |
| DELETE | /api/cart/clear | Guest or customer | Empty cart |
| POST | /api/cart/merge | Customer and guest UUID | Merge the guest cart, limited by current stock |
| POST | /api/orders/checkout | Optional customer JWT | Build order and initialize Razorpay |
| POST | /api/payments/verify | Razorpay signature | Verify captured Checkout payment |
| POST | /api/payments/webhook | Razorpay webhook signature | Process signed payment events |
| GET | /api/admin/products | Admin | Product list including inactive |
| GET | /api/admin/categories | Admin | Category list including inactive |
| GET | /api/admin/orders | Admin | Filtered order list, paid by default |
| GET | /api/admin/orders/:id | Admin | Order snapshot, payment details and shipping |
| PUT | /api/admin/orders/:id/status | Admin | Update fulfillment with timestamps |
| GET | /api/admin/stats/summary | Admin | Gross paid sales, counts and low stock (≤5) |
| GET | /api/admin/stats/sales | Admin | `range=7d\|30d\|12m`, grouped in Asia/Kolkata |
| GET | /api/admin/stats/top-products | Admin | Top 10 products by paid units sold |
| GET | /api/admin/customers | Admin | Customer summaries grouped by order email |
| GET | /api/admin/customers/:emailOrId/orders | Admin | Customer order history by email or Google user ID |

Product filters are `category` (ID or slug), `search`, `minPrice`, `maxPrice`, `page`, `limit` and `sort` (`newest`, `price_asc`, `price_desc`, `name`). Admin order filters are `paymentStatus` (`paid`, `pending`, `failed`, `all`), `orderStatus`, `fulfillmentMethod`, `from`, `to`, `search`, `page` and `limit`. Date-only filters use UTC calendar days. User IDs and customer emails in path segments should be URL-encoded.

Product and category slugs stay stable after a rename. Product edits accept JSON without uploads, or multipart with up to five `images` files, each up to 5 MB. Allowed types are JPG, PNG and WebP. For multipart, send `specifications` and `removeImages` as JSON strings. In JSON requests, use arrays. `removeImages` takes the stored Cloudinary public IDs. A cart item that becomes inactive or exceeds current stock is marked unavailable and excluded from the cart subtotal. Checkout rejects a request containing an unavailable item.

## Payment flow for the frontend

1. Call checkout with `customer`, `fulfillmentMethod` and optionally `items: [{productId, qty}]`. Omit `items` to use the cart, passing the customer JWT or guest UUID. Include the guest UUID even when passing items if you want purchased quantities removed from that guest cart. A guest with explicit items needs neither credential.
2. Read `data.amount` in paise, `data.currency`, `data.razorpayKeyId`, and `data.razorpayOrderId`. Display returned `subtotal`, `shippingCharge` and `totalAmount` in INR before opening Checkout.
3. Load `https://checkout.razorpay.com/v1/checkout.js` and open Checkout with these options.

```js
const widget = new window.Razorpay({
  key: data.razorpayKeyId,
  amount: data.amount,
  currency: data.currency,
  order_id: data.razorpayOrderId,
  name: 'Cooktech Kitchen Industry',
  prefill: { name: customer.name, email: customer.email, contact: customer.phone },
  handler: async function (payment) {
    const response = await fetch(apiBase + '/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: payment.razorpay_order_id,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature
      })
    });
    const result = await response.json();
    // Render a confirmed order only after verification reports paid.
    if (response.ok && result.data.paymentStatus === 'paid') {
      showOrderConfirmation(result.data.orderId);
    } else {
      showPaymentMessage(result.message);
    }
  }
});
widget.open();
```

4. The API checks the signature using the stored Razorpay order ID, then verifies capture, currency and amount via Razorpay. Signed webhooks settle the same order if the browser closes. The transaction updates the order, stock and purchased cart quantities once. If the callback returns 409 before capture, retry verification with the same callback payload or let the webhook settle the order. Avoid starting a second checkout while verifying a payment.
5. Stock is checked at checkout and again at capture. If stock is sold out between those steps, a captured order is recorded as paid with `inventoryIssue: true`. Fulfillment is blocked for that order. Staff must arrange availability or reconcile and refund through Razorpay Dashboard. The status endpoint does not issue refunds.

## Razorpay webhook and API-only test

Start the backend and run `ngrok http 4000`. In the Razorpay Test Mode webhook settings, enter the public HTTPS URL ending in `/api/payments/webhook`. Set the same secret in the dashboard and `RAZORPAY_WEBHOOK_SECRET`. Subscribe to `payment.captured` and `payment.failed`. Middleware verifies the exact raw webhook body. Use the stable backend HTTPS URL after deployment.

To test verification without building a frontend, create a checkout order via api.http, then use a captured Razorpay Test Mode payment for that exact order. A minimal hosted Razorpay Checkout page can produce the test payment. For an order already paid in Test Mode, get its payment ID from the dashboard. Generate the verification payload signature with:

```sh
node scripts/generateTestSignature.js order_REPLACE pay_REPLACE
```

Paste the IDs and signature into api.http and run the verify request twice. The second request must leave stock unchanged. A generated signature alone tests the HMAC calculation. A made-up payment ID cannot mark an order paid. Separately verify pickup with no address, delivery with a missing pincode (400), fee calculation, guest cart merge and an unauthorized admin request.

## Deployment and troubleshooting

- Configure the environment in the hosting platform. Keep `.env` out of git. Use an HTTPS API origin, configure DNS and update the Razorpay webhook. Set `TRUST_PROXY_HOPS` to the known reverse proxy hop count when applicable.
- **Transactions fail**. Check that MongoDB is Atlas or runs as a replica set and that its user can write.
- **CORS rejects requests**. Match the storefront origin, including scheme and port, with no trailing slash.
- **Image upload fails**. Check Cloudinary credentials, public IDs, file content and size. If Cloudinary is unavailable during cleanup, retry the asset ID listed in server logs.
- **Razorpay verification fails**. Check that keys, order and payment are from the same Test Mode account, that payment is captured, and that the webhook secret matches. Signing parsed and reserialized JSON changes the signature if its bytes differ.
- **Samples are missing on public pages**. Activate them after setting approved pricing and stock.
- **Seeded password did not change**. The admin seeder creates the account once and preserves existing passwords.

## Project files

SOURCE.md contains a file-by-file listing of the project.


```text
cooktech-backend/
├── .env.example
├── .gitignore
├── README.md
├── SOURCE.md
├── api.http
├── data
│   ├── categories.json
│   └── sampleProducts.json
├── fixtures
│   └── README.md
├── package-lock.json
├── package.json
├── scripts
│   ├── generateTestSignature.js
│   ├── generateTestWebhook.js
│   ├── runSeed.js
│   ├── seedAdmin.js
│   ├── seedCategories.js
│   └── seedProducts.js
└── src
    ├── app.js
    ├── config
    │   ├── cloudinary.js
    │   ├── db.js
    │   └── razorpay.js
    ├── controllers
    │   ├── adminController.js
    │   ├── authController.js
    │   ├── cartController.js
    │   ├── categoryController.js
    │   ├── orderController.js
    │   ├── paymentController.js
    │   └── productController.js
    ├── middleware
    │   ├── adminAuth.js
    │   ├── authenticate.js
    │   ├── errorHandler.js
    │   ├── optionalUserAuth.js
    │   ├── upload.js
    │   └── validate.js
    ├── models
    │   ├── Admin.js
    │   ├── Cart.js
    │   ├── Category.js
    │   ├── Order.js
    │   ├── Product.js
    │   └── User.js
    ├── routes
    │   ├── adminRoutes.js
    │   ├── authRoutes.js
    │   ├── cartRoutes.js
    │   ├── categoryRoutes.js
    │   ├── fields.js
    │   ├── orderRoutes.js
    │   ├── paymentRoutes.js
    │   └── productRoutes.js
    ├── server.js
    └── utils
        ├── asyncHandler.js
        ├── cart.js
        ├── categoryLink.js
        ├── cloudinaryUpload.js
        ├── generateToken.js
        ├── http.js
        ├── signature.js
        └── slugify.js
```
