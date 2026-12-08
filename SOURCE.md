# Cooktech Backend Source

## cooktech-backend/.env.example

````text
PORT=4000
NODE_ENV=development
MONGO_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
ADMIN_EMAIL=
ADMIN_PASSWORD=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
GOOGLE_CLIENT_ID=
# Set the agreed delivery fee in INR before launch. Pickup always costs zero.
SHIPPING_CHARGE=0
# Set a hop count only when your deployment uses a trusted reverse proxy.
TRUST_PROXY_HOPS=0
````

## cooktech-backend/.gitignore

````text
node_modules/
.env
*.log
fixtures/*
!fixtures/README.md
````

## cooktech-backend/README.md

````markdown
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
````

## cooktech-backend/api.http

````http
@baseUrl = http://localhost:4000
@adminToken = PASTE_ADMIN_JWT
@userToken = PASTE_USER_JWT
@guestId = 9fc37667-4cbc-4cca-9233-c75bf49e78c1
@productId = REPLACE_PRODUCT_ID
@categoryId = REPLACE_CATEGORY_ID
@orderId = REPLACE_ORDER_ID
@googleIdToken = PASTE_GOOGLE_ID_TOKEN
@adminEmail = admin@example.com
@adminPassword = REPLACE_SEEDED_PASSWORD
@customerEmail = buyer@example.com
@razorpayOrderId = order_REPLACE
@razorpayPaymentId = pay_REPLACE
@razorpaySignature = REPLACE_CHECKOUT_SIGNATURE
@webhookSignature = REPLACE_RAW_BODY_SIGNATURE
@oldPublicId = cooktech/products/REPLACE

### Health
GET {{baseUrl}}/api/health

### Admin login
POST {{baseUrl}}/api/auth/admin/login
Content-Type: application/json

{"email":"{{adminEmail}}","password":"{{adminPassword}}"}

### Google login
POST {{baseUrl}}/api/auth/google
Content-Type: application/json

{"idToken":"{{googleIdToken}}"}

### Customer profile
GET {{baseUrl}}/api/auth/me
Authorization: Bearer {{userToken}}

### List categories
GET {{baseUrl}}/api/categories

### Read category
GET {{baseUrl}}/api/categories/{{categoryId}}

### Create category (optional multipart image field is image)
POST {{baseUrl}}/api/categories
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{"name":"Demo Category","description":"Category for API testing","isActive":true}

### Update category
PUT {{baseUrl}}/api/categories/{{categoryId}}
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{"description":"Updated category description"}

### Delete an empty category
DELETE {{baseUrl}}/api/categories/{{categoryId}}
Authorization: Bearer {{adminToken}}

### List products
GET {{baseUrl}}/api/products?search=burner&category=fabrication&minPrice=0&maxPrice=200000&page=1&limit=10&sort=price_asc

### Read product by id or slug
GET {{baseUrl}}/api/products/{{productId}}

### Create product with five images
# Create five local JPG fixtures under ./fixtures before sending this request.
# Zero is a placeholder. Keep inactive until the real price and stock are entered.
POST {{baseUrl}}/api/products
Authorization: Bearer {{adminToken}}
Content-Type: multipart/form-data; boundary=CooktechBoundary

--CooktechBoundary
Content-Disposition: form-data; name="name"

Demo Product
--CooktechBoundary
Content-Disposition: form-data; name="itemCode"

DEMO-001
--CooktechBoundary
Content-Disposition: form-data; name="category"

{{categoryId}}
--CooktechBoundary
Content-Disposition: form-data; name="description"

Product for integration testing
--CooktechBoundary
Content-Disposition: form-data; name="price"

0
--CooktechBoundary
Content-Disposition: form-data; name="stock"

0
--CooktechBoundary
Content-Disposition: form-data; name="isActive"

false
--CooktechBoundary
Content-Disposition: form-data; name="specifications"

[{"key":"Finish","value":"Stainless steel"}]
--CooktechBoundary
Content-Disposition: form-data; name="images"; filename="one.jpg"
Content-Type: image/jpeg

< ./fixtures/one.jpg
--CooktechBoundary
Content-Disposition: form-data; name="images"; filename="two.jpg"
Content-Type: image/jpeg

< ./fixtures/two.jpg
--CooktechBoundary
Content-Disposition: form-data; name="images"; filename="three.jpg"
Content-Type: image/jpeg

< ./fixtures/three.jpg
--CooktechBoundary
Content-Disposition: form-data; name="images"; filename="four.jpg"
Content-Type: image/jpeg

< ./fixtures/four.jpg
--CooktechBoundary
Content-Disposition: form-data; name="images"; filename="five.jpg"
Content-Type: image/jpeg

< ./fixtures/five.jpg
--CooktechBoundary--

### Update product, replace one image and its specs
PUT {{baseUrl}}/api/products/{{productId}}
Authorization: Bearer {{adminToken}}
Content-Type: multipart/form-data; boundary=CooktechBoundary

--CooktechBoundary
Content-Disposition: form-data; name="removeImages"

["{{oldPublicId}}"]
--CooktechBoundary
Content-Disposition: form-data; name="specifications"

[{"key":"Finish","value":"Brushed stainless steel"}]
--CooktechBoundary
Content-Disposition: form-data; name="images"; filename="one.jpg"
Content-Type: image/jpeg

< ./fixtures/one.jpg
--CooktechBoundary--

### Delete product and its images
DELETE {{baseUrl}}/api/products/{{productId}}
Authorization: Bearer {{adminToken}}

### Guest cart
GET {{baseUrl}}/api/cart
x-guest-id: {{guestId}}

### Guest add
POST {{baseUrl}}/api/cart/add
x-guest-id: {{guestId}}
Content-Type: application/json

{"productId":"{{productId}}","qty":1}

### Guest update
PUT {{baseUrl}}/api/cart/update
x-guest-id: {{guestId}}
Content-Type: application/json

{"productId":"{{productId}}","qty":2}

### Guest remove
DELETE {{baseUrl}}/api/cart/remove/{{productId}}
x-guest-id: {{guestId}}

### Guest clear
DELETE {{baseUrl}}/api/cart/clear
x-guest-id: {{guestId}}

### Customer cart
GET {{baseUrl}}/api/cart
Authorization: Bearer {{userToken}}

### Customer add
POST {{baseUrl}}/api/cart/add
Authorization: Bearer {{userToken}}
Content-Type: application/json

{"productId":"{{productId}}","qty":1}

### Merge guest cart after Google sign-in
POST {{baseUrl}}/api/cart/merge
Authorization: Bearer {{userToken}}
x-guest-id: {{guestId}}

### Guest checkout, self-pickup, no address or guest header needed with explicit items
POST {{baseUrl}}/api/orders/checkout
Content-Type: application/json

{
  "fulfillmentMethod": "pickup",
  "customer": {"name":"Test Buyer","email":"{{customerEmail}}","phone":"+919876543210"},
  "items": [{"productId":"{{productId}}","qty":1}]
}

### Guest delivery checkout from cart
POST {{baseUrl}}/api/orders/checkout
x-guest-id: {{guestId}}
Content-Type: application/json

{
  "fulfillmentMethod": "delivery",
  "customer": {
    "name":"Test Buyer","email":"{{customerEmail}}","phone":"+919876543210",
    "address":{"line1":"Test Address","city":"New Delhi","state":"Delhi","pincode":"110041"}
  }
}

### Registered checkout using the customer cart
POST {{baseUrl}}/api/orders/checkout
Authorization: Bearer {{userToken}}
Content-Type: application/json

{"fulfillmentMethod":"pickup","customer":{"name":"Test Buyer","email":"{{customerEmail}}","phone":"+919876543210"}}

### Verify a captured test payment
POST {{baseUrl}}/api/payments/verify
Content-Type: application/json

{
  "razorpay_order_id":"{{razorpayOrderId}}",
  "razorpay_payment_id":"{{razorpayPaymentId}}",
  "razorpay_signature":"{{razorpaySignature}}"
}

### Signed webhook example
# Copy a test-mode payment event to ./fixtures/webhook.json.
# Sign those exact bytes with scripts/generateTestWebhook.js and set @webhookSignature.
POST {{baseUrl}}/api/payments/webhook
Content-Type: application/json
X-Razorpay-Signature: {{webhookSignature}}

< ./fixtures/webhook.json

### Admin categories
GET {{baseUrl}}/api/admin/categories
Authorization: Bearer {{adminToken}}

### Admin products, includes inactive
GET {{baseUrl}}/api/admin/products?page=1&limit=20
Authorization: Bearer {{adminToken}}

### Admin paid orders
GET {{baseUrl}}/api/admin/orders
Authorization: Bearer {{adminToken}}

### Admin filters
GET {{baseUrl}}/api/admin/orders?paymentStatus=all&fulfillmentMethod=pickup&orderStatus=placed&from=2026-01-01&to=2026-12-31&search=CT&page=1&limit=20
Authorization: Bearer {{adminToken}}

### Admin order detail
GET {{baseUrl}}/api/admin/orders/{{orderId}}
Authorization: Bearer {{adminToken}}

### Admin delivery status
PUT {{baseUrl}}/api/admin/orders/{{orderId}}/status
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{"orderStatus":"shipped","courierName":"Local delivery","trackingNumber":"REPLACE"}

### Admin pickup status
PUT {{baseUrl}}/api/admin/orders/{{orderId}}/status
Authorization: Bearer {{adminToken}}
Content-Type: application/json

{"orderStatus":"picked_up"}

### Summary
GET {{baseUrl}}/api/admin/stats/summary
Authorization: Bearer {{adminToken}}

### Sales chart
GET {{baseUrl}}/api/admin/stats/sales?range=30d
Authorization: Bearer {{adminToken}}

### Top products
GET {{baseUrl}}/api/admin/stats/top-products
Authorization: Bearer {{adminToken}}

### Customer list
GET {{baseUrl}}/api/admin/customers?search=buyer&page=1&limit=20
Authorization: Bearer {{adminToken}}

### Customer history
GET {{baseUrl}}/api/admin/customers/{{customerEmail}}/orders
Authorization: Bearer {{adminToken}}
````

## cooktech-backend/data/categories.json

````json
[
  "Fabrication",
  "Cooking Equipment",
  "Baking Equipment",
  "Fast Food Equipment",
  "Refrigeration Equipment",
  "Bar Equipment",
  "Pizza Equipment",
  "Bakery Equipment",
  "Coffee Machines",
  "Dishwashing Machines",
  "De-watering Machines",
  "Vegetable Washers",
  "Sterilizers",
  "Chapati Making Machines",
  "GN Pans"
]
````

## cooktech-backend/data/sampleProducts.json

````json
[
  {
    "name": "Single Burner Cooking Range",
    "itemCode": "SS-H101",
    "category": "fabrication",
    "description": "Stainless steel cooking range with a removable drip tray.",
    "dimensions": "600 x 600 x 850 + 100 mm",
    "material": "AISI 304 stainless steel",
    "power": "70,000 BTU/hr",
    "specifications": [{"key":"Burner","value":"G-9"},{"key":"Gas consumption","value":"0.9 kg/hr"},{"key":"Fuel","value":"LPG or PNG"}],
    "price": 0
  },
  {
    "name": "Single Burner Cooking Range",
    "itemCode": "SS-H102",
    "category": "fabrication",
    "description": "Single burner range with a heavy duty cast iron top.",
    "dimensions": "750 x 750 x 850 + 100 mm",
    "material": "AISI 304 stainless steel",
    "power": "70,000 BTU/hr",
    "specifications": [{"key":"Burner","value":"G-10"},{"key":"Gas consumption","value":"1.6 kg/hr"}],
    "price": 0
  },
  {
    "name": "Two Burner Cooking Range",
    "itemCode": "SS-H201-A",
    "category": "fabrication",
    "description": "Two burner range with individual controls and a removable drip tray.",
    "dimensions": "1200 x 600 x 850 + 100 mm",
    "material": "AISI 304 stainless steel",
    "power": "40,000 BTU/hr",
    "specifications": [{"key":"Burner","value":"G-9"},{"key":"Fuel","value":"LPG or PNG"}],
    "price": 0
  },
  {
    "name": "Three Burner Cooking Range",
    "itemCode": "SS-H301-A",
    "category": "fabrication",
    "description": "Three burner range with a heavy duty cast iron top.",
    "dimensions": "1800 x 600 x 850 + 100 mm",
    "material": "AISI 304 stainless steel",
    "power": "40,000 BTU/hr",
    "specifications": [{"key":"Burner","value":"G-9"},{"key":"Fuel","value":"LPG or PNG"}],
    "price": 0
  },
  {
    "name": "Stainless Steel Work Counter",
    "itemCode": "SS-149-A",
    "category": "fabrication",
    "description": "Work counter with three-sided covering and two under shelves.",
    "dimensions": "900 x 600 x 850 + 100 mm",
    "material": "Stainless steel",
    "specifications": [{"key":"Under shelves","value":"2"}],
    "price": 0
  },
  {
    "name": "Stainless Steel Dining Table with Folding Stools",
    "itemCode": "SS-150-A",
    "category": "fabrication",
    "description": "Commercial stainless steel dining table with four folding stools.",
    "dimensions": "1200 x 800 x 750 mm",
    "material": "Stainless steel",
    "capacity": "4 stools",
    "specifications": [],
    "price": 0
  },
  {
    "name": "Single Burner with One Tank and Blower",
    "itemCode": "ICWR-01+01",
    "category": "cooking-equipment",
    "description": "Single burner cooking equipment with one tank and a blower.",
    "dimensions": "950 x 900 x 800 mm",
    "power": "280 W blower",
    "specifications": [{"key":"Burner inner size","value":"350 mm"},{"key":"Electricals","value":"220 V / 50 Hz"}],
    "price": 0
  },
  {
    "name": "CENTO 1 Coffee Machine",
    "itemCode": "CENTO 1",
    "category": "coffee-machines",
    "description": "Coffee machine with a four-litre boiler, available in black and white.",
    "dimensions": "410 x 497 x 515 mm",
    "capacity": "4 L boiler",
    "power": "2.0 kW",
    "specifications": [{"key":"Electricals","value":"220–240 V / 50 Hz / single phase"},{"key":"Weight","value":"32 kg"}],
    "price": 0
  }
]
````

## cooktech-backend/fixtures/README.md

````markdown
For the upload example in api.http, add five local JPG files named one.jpg through five.jpg. For the webhook example, save the captured Razorpay Test Mode event as webhook.json and sign the exact file bytes. Keep fixture data and test secrets out of version control.
````

## cooktech-backend/package-lock.json

````json
{
  "name": "cooktech-backend",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "cooktech-backend",
      "version": "1.0.0",
      "dependencies": {
        "bcryptjs": "^3.0.2",
        "cloudinary": "^2.7.0",
        "cors": "^2.8.5",
        "dotenv": "^17.2.0",
        "express": "^5.1.0",
        "express-rate-limit": "^8.0.0",
        "express-validator": "^7.2.1",
        "google-auth-library": "^10.0.0",
        "helmet": "^8.1.0",
        "jsonwebtoken": "^9.0.2",
        "mongoose": "^8.16.0",
        "morgan": "^1.10.0",
        "multer": "^2.1.1",
        "razorpay": "^2.9.6"
      },
      "devDependencies": {
        "nodemon": "^3.1.10"
      },
      "engines": {
        "node": ">=22"
      }
    },
    "node_modules/@mongodb-js/saslprep": {
      "version": "1.6.3",
      "resolved": "https://registry.npmjs.org/@mongodb-js/saslprep/-/saslprep-1.6.3.tgz",
      "integrity": "sha512-aHGFvT95c82CoQ7hb6qXpz8Hcc5PJb3ZtQ+P01QDBbyQday0mjcrJPeNJOHCgWe0pGX0zKmKP+1mWi/I/BCX9Q==",
      "license": "MIT",
      "dependencies": {
        "sparse-bitfield": "^3.0.3"
      }
    },
    "node_modules/@types/webidl-conversions": {
      "version": "7.0.3",
      "resolved": "https://registry.npmjs.org/@types/webidl-conversions/-/webidl-conversions-7.0.3.tgz",
      "integrity": "sha512-CiJJvcRtIgzadHCYXw7dqEnMNRjhGZlYK05Mj9OyktqV8uVT8fD2BFOB7S1uwBE3Kj2Z+4UyPmFw/Ixgw/LAlA==",
      "license": "MIT"
    },
    "node_modules/@types/whatwg-url": {
      "version": "11.0.5",
      "resolved": "https://registry.npmjs.org/@types/whatwg-url/-/whatwg-url-11.0.5.tgz",
      "integrity": "sha512-coYR071JRaHa+xoEvvYqvnIHaVqaYrLPbsufM9BF63HkwI5Lgmy2QR8Q5K/lYDYo5AK82wOvSOS0UsLTpTG7uQ==",
      "license": "MIT",
      "dependencies": {
        "@types/webidl-conversions": "*"
      }
    },
    "node_modules/accepts": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/accepts/-/accepts-2.0.0.tgz",
      "integrity": "sha512-5cvg6CtKwfgdmVqY1WIiXKc3Q1bkRqGLi+2W/6ao+6Y7gu/RCwRuAhGEzh5B4KlszSuTLgZYuqFqo5bImjNKng==",
      "license": "MIT",
      "dependencies": {
        "mime-types": "^3.0.0",
        "negotiator": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/agent-base": {
      "version": "7.1.4",
      "resolved": "https://registry.npmjs.org/agent-base/-/agent-base-7.1.4.tgz",
      "integrity": "sha512-MnA+YT8fwfJPgBx3m60MNqakm30XOkyIoH1y6huTQvC0PwZG7ki8NacLBcrPbNoo8vEZy7Jpuk7+jMO+CUovTQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 14"
      }
    },
    "node_modules/anymatch": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/anymatch/-/anymatch-3.1.3.tgz",
      "integrity": "sha512-KMReFUr0B4t+D+OBkjR3KYqvocp2XaSzO55UcB6mgQMd3KbcE+mWTyvVV7D/zsdEbNnV6acZUutkiHQXvTr1Rw==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "normalize-path": "^3.0.0",
        "picomatch": "^2.0.4"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/append-field": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/append-field/-/append-field-1.0.0.tgz",
      "integrity": "sha512-klpgFSWLW1ZEs8svjfb7g4qWY0YS5imI82dTg+QahUvJ8YqAY0P10Uk8tTyh9ZGuYEZEMaeJYCF5BFuX552hsw==",
      "license": "MIT"
    },
    "node_modules/asynckit": {
      "version": "0.4.0",
      "resolved": "https://registry.npmjs.org/asynckit/-/asynckit-0.4.0.tgz",
      "integrity": "sha512-Oei9OH4tRh0YqU3GxhX79dM/mwVgvbZJaSNaRk+bshkj0S5cfHcgYakreBjrHwatXKbz+IoIdYLxrKim2MjW0Q==",
      "license": "MIT"
    },
    "node_modules/axios": {
      "version": "1.21.1",
      "resolved": "https://registry.npmjs.org/axios/-/axios-1.21.1.tgz",
      "integrity": "sha512-6eI5Q/Y4u/Um9dDlsRoq5pY2rxnUTv+L4PpLitnbk/i4jb3MxLZ5CsN5Ih3IysbeRYK4pR+P7qfMsOQl9fwwFQ==",
      "license": "MIT",
      "dependencies": {
        "follow-redirects": "^1.16.2",
        "form-data": "^4.0.6",
        "https-proxy-agent": "^5.0.1",
        "proxy-from-env": "^2.1.0"
      }
    },
    "node_modules/axios/node_modules/agent-base": {
      "version": "6.0.2",
      "resolved": "https://registry.npmjs.org/agent-base/-/agent-base-6.0.2.tgz",
      "integrity": "sha512-RZNwNclF7+MS/8bDg70amg32dyeZGZxiDuQmZxKLAlQjr3jGyLx+4Kkk58UO7D2QdgFIQCovuSuZESne6RG6XQ==",
      "license": "MIT",
      "dependencies": {
        "debug": "4"
      },
      "engines": {
        "node": ">= 6.0.0"
      }
    },
    "node_modules/axios/node_modules/https-proxy-agent": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/https-proxy-agent/-/https-proxy-agent-5.0.1.tgz",
      "integrity": "sha512-dFcAjpTQFgoLMzC2VwU+C/CbS7uRL0lWmxDITmqm7C+7F0Odmj6s9l6alZc6AELXhrnggM2CeWSXHGOdX2YtwA==",
      "license": "MIT",
      "dependencies": {
        "agent-base": "6",
        "debug": "4"
      },
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/balanced-match": {
      "version": "4.0.4",
      "resolved": "https://registry.npmjs.org/balanced-match/-/balanced-match-4.0.4.tgz",
      "integrity": "sha512-BLrgEcRTwX2o6gGxGOCNyMvGSp35YofuYzw9h1IMTRmKqttAZZVU67bdb9Pr2vUHA8+j3i2tJfjO6C6+4myGTA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "18 || 20 || >=22"
      }
    },
    "node_modules/base64-js": {
      "version": "1.5.1",
      "resolved": "https://registry.npmjs.org/base64-js/-/base64-js-1.5.1.tgz",
      "integrity": "sha512-AKpaYlHn8t4SVbOHCy+b5+KKgvR4vrsD8vbvrbiQJps7fKDTkjkDry6ji0rUJjC0kzbNePLwzxq8iypo41qeWA==",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/feross"
        },
        {
          "type": "patreon",
          "url": "https://www.patreon.com/feross"
        },
        {
          "type": "consulting",
          "url": "https://feross.org/support"
        }
      ],
      "license": "MIT"
    },
    "node_modules/basic-auth": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/basic-auth/-/basic-auth-2.0.1.tgz",
      "integrity": "sha512-NF+epuEdnUYVlGuhaxbbq+dvJttwLnGY+YixlXlME5KpQ5W3CnXA5cVTneY3SPbPDRkcjMbifrwmFYcClgOZeg==",
      "license": "MIT",
      "dependencies": {
        "safe-buffer": "5.1.2"
      },
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/basic-auth/node_modules/safe-buffer": {
      "version": "5.1.2",
      "resolved": "https://registry.npmjs.org/safe-buffer/-/safe-buffer-5.1.2.tgz",
      "integrity": "sha512-Gd2UZBJDkXlY7GbJxfsE8/nvKkUEU1G38c1siN6QP6a9PT9MmHB8GnpscSmMJSoF8LOIrt8ud/wPtojys4G6+g==",
      "license": "MIT"
    },
    "node_modules/bcryptjs": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/bcryptjs/-/bcryptjs-3.0.3.tgz",
      "integrity": "sha512-GlF5wPWnSa/X5LKM1o0wz0suXIINz1iHRLvTS+sLyi7XPbe5ycmYI3DlZqVGZZtDgl4DmasFg7gOB3JYbphV5g==",
      "license": "BSD-3-Clause",
      "bin": {
        "bcrypt": "bin/bcrypt"
      }
    },
    "node_modules/bignumber.js": {
      "version": "9.3.1",
      "resolved": "https://registry.npmjs.org/bignumber.js/-/bignumber.js-9.3.1.tgz",
      "integrity": "sha512-Ko0uX15oIUS7wJ3Rb30Fs6SkVbLmPBAKdlm7q9+ak9bbIeFf0MwuBsQV6z7+X768/cHsfg+WlysDWJcmthjsjQ==",
      "license": "MIT",
      "engines": {
        "node": "*"
      }
    },
    "node_modules/binary-extensions": {
      "version": "2.3.0",
      "resolved": "https://registry.npmjs.org/binary-extensions/-/binary-extensions-2.3.0.tgz",
      "integrity": "sha512-Ceh+7ox5qe7LJuLHoY0feh3pHuUDHAcRUeyL2VYghZwfpkNIy/+8Ocg0a3UuSoYzavmylwuLWQOf3hl0jjMMIw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/body-parser": {
      "version": "2.4.0",
      "resolved": "https://registry.npmjs.org/body-parser/-/body-parser-2.4.0.tgz",
      "integrity": "sha512-Ifk1KcLrxaGt1occQagQNFNNOqRt1LFuehEnHHzB8Z6cRgIxRU1TBaiIsUiCdA+gy5PL7Y1IX31DNKkRmxtXjQ==",
      "license": "MIT",
      "dependencies": {
        "bytes": "^3.1.2",
        "content-type": "^2.1.0",
        "debug": "^4.4.3",
        "http-errors": "^2.0.1",
        "iconv-lite": "^0.7.3",
        "on-finished": "^2.4.1",
        "qs": "^6.16.1",
        "raw-body": "^3.0.2",
        "type-is": "^2.1.0"
      },
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/brace-expansion": {
      "version": "5.1.2",
      "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-5.1.2.tgz",
      "integrity": "sha512-ELhY3JEerIBbhgW+rh0/8glkZAaMqn1x3BAvp3yTULSEGozMK/5PT6WTdBgsdvJqwwmv7MAQNOydfYbvK1Vgfw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "balanced-match": "^4.0.2"
      },
      "engines": {
        "node": "20 || >=22"
      }
    },
    "node_modules/braces": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/braces/-/braces-3.0.3.tgz",
      "integrity": "sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "fill-range": "^7.1.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/bson": {
      "version": "6.10.4",
      "resolved": "https://registry.npmjs.org/bson/-/bson-6.10.4.tgz",
      "integrity": "sha512-WIsKqkSC0ABoBJuT1LEX+2HEvNmNKKgnTAyd0fL8qzK4SH2i9NXg+t08YtdZp/V9IZ33cxe3iV4yM0qg8lMQng==",
      "license": "Apache-2.0",
      "engines": {
        "node": ">=16.20.1"
      }
    },
    "node_modules/buffer-equal-constant-time": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/buffer-equal-constant-time/-/buffer-equal-constant-time-1.0.1.tgz",
      "integrity": "sha512-zRpUiDwd/xk6ADqPMATG8vc9VPrkck7T07OIx0gnjmJAnHnTVXNQG3vfvWNuiZIkwu9KrKdA1iJKfsfTVxE6NA==",
      "license": "BSD-3-Clause"
    },
    "node_modules/busboy": {
      "version": "1.6.0",
      "resolved": "https://registry.npmjs.org/busboy/-/busboy-1.6.0.tgz",
      "integrity": "sha512-8SFQbg/0hQ9xy3UNTB0YEnsNBbWfhf7RtnzpL7TkBiTBRfrQ9Fxcnz7VJsleJpyp6rVLvXiuORqjlHi5q+PYuA==",
      "dependencies": {
        "streamsearch": "^1.1.0"
      },
      "engines": {
        "node": ">=10.16.0"
      }
    },
    "node_modules/bytes": {
      "version": "3.1.2",
      "resolved": "https://registry.npmjs.org/bytes/-/bytes-3.1.2.tgz",
      "integrity": "sha512-/Nf7TyzTx6S3yRJObOAV7956r8cr2+Oj8AC5dt8wSP3BQAoeX58NoHyCU8P8zGkNXStjTSi6fzO6F0pBdcYbEg==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/call-bind-apply-helpers": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/call-bind-apply-helpers/-/call-bind-apply-helpers-1.0.2.tgz",
      "integrity": "sha512-Sp1ablJ0ivDkSzjcaJdxEunN5/XvksFJ2sMBFfq6x0ryhQV/2b/KwFe21cMpmHtPOSij8K99/wSfoEuTObmuMQ==",
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "function-bind": "^1.1.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/call-bound": {
      "version": "1.0.4",
      "resolved": "https://registry.npmjs.org/call-bound/-/call-bound-1.0.4.tgz",
      "integrity": "sha512-+ys997U96po4Kx/ABpBCqhA9EuxJaQWDQg7295H4hBphv3IZg0boBKuwYpt4YXp6MZ5AmZQnU/tyMTlRpaSejg==",
      "license": "MIT",
      "dependencies": {
        "call-bind-apply-helpers": "^1.0.2",
        "get-intrinsic": "^1.3.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/chokidar": {
      "version": "3.6.0",
      "resolved": "https://registry.npmjs.org/chokidar/-/chokidar-3.6.0.tgz",
      "integrity": "sha512-7VT13fmjotKpGipCW9JEQAusEPE+Ei8nl6/g4FBAmIm0GOOLMua9NDDo/DWp0ZAxCr3cPq5ZpBqmPAQgDda2Pw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "anymatch": "~3.1.2",
        "braces": "~3.0.2",
        "glob-parent": "~5.1.2",
        "is-binary-path": "~2.1.0",
        "is-glob": "~4.0.1",
        "normalize-path": "~3.0.0",
        "readdirp": "~3.6.0"
      },
      "engines": {
        "node": ">= 8.10.0"
      },
      "funding": {
        "url": "https://paulmillr.com/funding/"
      },
      "optionalDependencies": {
        "fsevents": "~2.3.2"
      }
    },
    "node_modules/cloudinary": {
      "version": "2.11.0",
      "resolved": "https://registry.npmjs.org/cloudinary/-/cloudinary-2.11.0.tgz",
      "integrity": "sha512-o2pAkDDqrzPFE/mn9GCfFjBIGQmPs++Ts6rtkFl4vY528DNHiMovKWjH16HBjeGa9iwI7eAad24aWN2emT0aww==",
      "license": "MIT",
      "dependencies": {
        "lodash": "^4.17.23"
      },
      "engines": {
        "node": ">=9"
      }
    },
    "node_modules/combined-stream": {
      "version": "1.0.8",
      "resolved": "https://registry.npmjs.org/combined-stream/-/combined-stream-1.0.8.tgz",
      "integrity": "sha512-FQN4MRfuJeHf7cBbBMJFXhKSDq+2kAArBlmRBvcvFE5BB1HZKXtSFASDhdlz9zOYwxh8lDdnvmMOe/+5cdoEdg==",
      "license": "MIT",
      "dependencies": {
        "delayed-stream": "~1.0.0"
      },
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/content-disposition": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/content-disposition/-/content-disposition-2.0.1.tgz",
      "integrity": "sha512-e+H0ZXHSWYrENhQzw1LPuP4oF5MzVKmDU6d3hxlvaPEYLLg62MxtQNPRx4SYSuYJSBUgnQIG4HIN2tEtNv7Dog==",
      "license": "MIT",
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/content-type": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/content-type/-/content-type-2.1.0.tgz",
      "integrity": "sha512-mj7UPXE0jaqaOsukNZRUEfEi2AcL7C/vwmwcHV0O97eO1E1pxBZuyjlZrx5seTaNBg1U6+o35wpa35Qfcc+7ag==",
      "license": "MIT",
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/cookie": {
      "version": "0.7.2",
      "resolved": "https://registry.npmjs.org/cookie/-/cookie-0.7.2.tgz",
      "integrity": "sha512-yki5XnKuf750l50uGTllt6kKILY4nQ1eNIQatoXEByZ5dWgnKqbnqmTrBE5B4N7lrMJKQ2ytWMiTO2o0v6Ew/w==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/cookie-signature": {
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/cookie-signature/-/cookie-signature-1.2.2.tgz",
      "integrity": "sha512-D76uU73ulSXrD1UXF4KE2TMxVVwhsnCgfAyTg9k8P6KGZjlXKrOLe4dJQKI3Bxi5wjesZoFXJWElNWBjPZMbhg==",
      "license": "MIT",
      "engines": {
        "node": ">=6.6.0"
      }
    },
    "node_modules/cors": {
      "version": "2.8.6",
      "resolved": "https://registry.npmjs.org/cors/-/cors-2.8.6.tgz",
      "integrity": "sha512-tJtZBBHA6vjIAaF6EnIaq6laBBP9aq/Y3ouVJjEfoHbRBcHBAHYcMh/w8LDrk2PvIMMq8gmopa5D4V8RmbrxGw==",
      "license": "MIT",
      "dependencies": {
        "object-assign": "^4",
        "vary": "^1"
      },
      "engines": {
        "node": ">= 0.10"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/data-uri-to-buffer": {
      "version": "4.0.1",
      "resolved": "https://registry.npmjs.org/data-uri-to-buffer/-/data-uri-to-buffer-4.0.1.tgz",
      "integrity": "sha512-0R9ikRb668HB7QDxT1vkpuUBtqc53YyAwMwGeUFKRojY/NWKvdZ+9UYtRfGmhqNbRkTSVpMbmyhXipFFv2cb/A==",
      "license": "MIT",
      "engines": {
        "node": ">= 12"
      }
    },
    "node_modules/debug": {
      "version": "4.4.3",
      "resolved": "https://registry.npmjs.org/debug/-/debug-4.4.3.tgz",
      "integrity": "sha512-RGwwWnwQvkVfavKVt22FGLw+xYSdzARwm0ru6DhTVA3umU5hZc28V3kO4stgYryrTlLpuvgI9GiijltAjNbcqA==",
      "license": "MIT",
      "dependencies": {
        "ms": "^2.1.3"
      },
      "engines": {
        "node": ">=6.0"
      },
      "peerDependenciesMeta": {
        "supports-color": {
          "optional": true
        }
      }
    },
    "node_modules/delayed-stream": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/delayed-stream/-/delayed-stream-1.0.0.tgz",
      "integrity": "sha512-ZySD7Nf91aLB0RxL4KGrKHBXl7Eds1DAmEdcoVawXnLD7SDhpNgtuII2aAkg7a7QS41jxPSZ17p4VdGnMHk3MQ==",
      "license": "MIT",
      "engines": {
        "node": ">=0.4.0"
      }
    },
    "node_modules/depd": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/depd/-/depd-2.0.0.tgz",
      "integrity": "sha512-g7nH6P6dyDioJogAAGprGpCtVImJhpPk/roCzdb3fIh61/s/nPsfR6onyMwkCAR/OlC3yBC0lESvUoQEAssIrw==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/dotenv": {
      "version": "17.4.2",
      "resolved": "https://registry.npmjs.org/dotenv/-/dotenv-17.4.2.tgz",
      "integrity": "sha512-nI4U3TottKAcAD9LLud4Cb7b2QztQMUEfHbvhTH09bqXTxnSie8WnjPALV/WMCrJZ6UV/qHJ6L03OqO3LcdYZw==",
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://dotenvx.com"
      }
    },
    "node_modules/dunder-proto": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/dunder-proto/-/dunder-proto-1.0.1.tgz",
      "integrity": "sha512-KIN/nDJBQRcXw0MLVhZE9iQHmG68qAVIBg9CqmUYjmQIhgij9U5MFvrqkUL5FbtyyzZuOeOt0zdeRe4UY7ct+A==",
      "license": "MIT",
      "dependencies": {
        "call-bind-apply-helpers": "^1.0.1",
        "es-errors": "^1.3.0",
        "gopd": "^1.2.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/ecdsa-sig-formatter": {
      "version": "1.0.11",
      "resolved": "https://registry.npmjs.org/ecdsa-sig-formatter/-/ecdsa-sig-formatter-1.0.11.tgz",
      "integrity": "sha512-nagl3RYrbNv6kQkeJIpt6NJZy8twLB/2vtz6yN9Z4vRKHN4/QZJIEbqohALSgwKdnksuY3k5Addp5lg8sVoVcQ==",
      "license": "Apache-2.0",
      "dependencies": {
        "safe-buffer": "^5.0.1"
      }
    },
    "node_modules/ee-first": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/ee-first/-/ee-first-1.1.1.tgz",
      "integrity": "sha512-WMwm9LhRUo+WUaRN+vRuETqG89IgZphVSNkdFgeb6sS/E4OrDIN7t48CAewSHXc6C8lefD8KKfr5vY61brQlow==",
      "license": "MIT"
    },
    "node_modules/encodeurl": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/encodeurl/-/encodeurl-2.0.3.tgz",
      "integrity": "sha512-mIteYONiEfc4xWf2F1WXovh1c8npzS00vNeiUPdwFF+QlVJni+gNvpQltLMQhob8rew/bWWc/bGTuUr0EUGt0w==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/es-define-property": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/es-define-property/-/es-define-property-1.0.1.tgz",
      "integrity": "sha512-e3nRfgfUZ4rNGL232gUgX06QNyyez04KdjFrF+LTRoOXmrOgFKDg4BCdsjW8EnT69eqdYGmRpJwiPVYNrCaW3g==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-errors": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/es-errors/-/es-errors-1.3.0.tgz",
      "integrity": "sha512-Zf5H2Kxt2xjTvbJvP2ZWLEICxA6j+hAmMzIlypy4xcBg1vKVnx89Wy0GbS+kf5cwCVFFzdCFh2XSCFNULS6csw==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-object-atoms": {
      "version": "1.1.2",
      "resolved": "https://registry.npmjs.org/es-object-atoms/-/es-object-atoms-1.1.2.tgz",
      "integrity": "sha512-HWcBoN6NileqtSydK2FqHbS/LoDd2pqrnQHLyJzBj4kOp/ky2MWMN694xOfkK8/SnUsW2DH7EfyVlydKCsm1Zw==",
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/es-set-tostringtag": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/es-set-tostringtag/-/es-set-tostringtag-2.1.0.tgz",
      "integrity": "sha512-j6vWzfrGVfyXxge+O0x5sh6cvxAog0a/4Rdd2K36zCMV5eJ+/+tOAngRO8cODMNWbVRdVlmGZQL2YS3yR8bIUA==",
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.6",
        "has-tostringtag": "^1.0.2",
        "hasown": "^2.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/escape-html": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/escape-html/-/escape-html-1.0.3.tgz",
      "integrity": "sha512-NiSupZ4OeuGwr68lGIeym/ksIZMJodUGOSCZ/FSnTxcrekbvqrgdUxlJOMpijaKZVjAJrWrGs/6Jy8OMuyj9ow==",
      "license": "MIT"
    },
    "node_modules/etag": {
      "version": "1.8.1",
      "resolved": "https://registry.npmjs.org/etag/-/etag-1.8.1.tgz",
      "integrity": "sha512-aIL5Fx7mawVa300al2BnEE4iNvo1qETxLrPI/o05L7z6go7fCw1J6EQmbK4FmJ2AS7kgVF/KEZWufBfdClMcPg==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/express": {
      "version": "5.3.0",
      "resolved": "https://registry.npmjs.org/express/-/express-5.3.0.tgz",
      "integrity": "sha512-qCqy1xSoaugxOD4IVHb1ZWdkvCF2W3aE2okKouWj8VwJ+ztskSiXoBnCSJqfKT+cVPJhuJqe9YLbY425+Zh00g==",
      "license": "MIT",
      "dependencies": {
        "accepts": "^2.0.0",
        "body-parser": "^2.3.0",
        "content-disposition": "^2.0.1",
        "content-type": "^2.0.0",
        "cookie": "^0.7.1",
        "cookie-signature": "^1.2.1",
        "debug": "^4.4.0",
        "depd": "^2.0.0",
        "encodeurl": "^2.0.0",
        "escape-html": "^1.0.3",
        "etag": "^1.8.1",
        "finalhandler": "^2.1.0",
        "fresh": "^2.0.0",
        "http-errors": "^2.0.0",
        "merge-descriptors": "^2.0.0",
        "mime-types": "^3.0.0",
        "on-finished": "^2.4.1",
        "once": "^1.4.0",
        "parseurl": "^1.3.3",
        "proxy-addr": "^2.0.8",
        "qs": "^6.16.0",
        "range-parser": "^1.2.1",
        "router": "^2.2.0",
        "send": "^1.1.0",
        "serve-static": "^2.2.0",
        "statuses": "^2.0.1",
        "type-is": "^2.1.0",
        "vary": "^1.1.2"
      },
      "engines": {
        "node": ">= 18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/express-rate-limit": {
      "version": "8.7.5",
      "resolved": "https://registry.npmjs.org/express-rate-limit/-/express-rate-limit-8.7.5.tgz",
      "integrity": "sha512-wi+v38cx2EqD0JnhE/e74o5tFqKWUOAPFJIgyEiqJ8v2MNpoOAA3kI2hXYOI+YM+HE5yqbdAlVxm2GqOIeYOgA==",
      "license": "MIT",
      "dependencies": {
        "debug": "^4.4.3",
        "ip-address": "^10.2.0"
      },
      "engines": {
        "node": ">= 16"
      },
      "funding": {
        "url": "https://github.com/sponsors/express-rate-limit"
      },
      "peerDependencies": {
        "express": ">= 4.11"
      }
    },
    "node_modules/express-validator": {
      "version": "7.3.2",
      "resolved": "https://registry.npmjs.org/express-validator/-/express-validator-7.3.2.tgz",
      "integrity": "sha512-ctLw1Vl6dXVH62dIQMDdTAQkrh480mkFuG6/SGXOaVlwPNukhRAe7EgJIMJ2TSAni8iwHBRp530zAZE5ZPF2IA==",
      "license": "MIT",
      "dependencies": {
        "lodash": "^4.18.1",
        "validator": "~13.15.23"
      },
      "engines": {
        "node": ">= 8.0.0"
      }
    },
    "node_modules/extend": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/extend/-/extend-3.0.2.tgz",
      "integrity": "sha512-fjquC59cD7CyW6urNXK0FBufkZcoiGG80wTuPujX590cB5Ttln20E2UB4S/WARVqhXffZl2LNgS+gQdPIIim/g==",
      "license": "MIT"
    },
    "node_modules/fetch-blob": {
      "version": "3.2.0",
      "resolved": "https://registry.npmjs.org/fetch-blob/-/fetch-blob-3.2.0.tgz",
      "integrity": "sha512-7yAQpD2UMJzLi1Dqv7qFYnPbaPx7ZfFK6PiIxQ4PfkGPyNyl2Ugx+a/umUonmKqjhM4DnfbMvdX6otXq83soQQ==",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/jimmywarting"
        },
        {
          "type": "paypal",
          "url": "https://paypal.me/jimmywarting"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "node-domexception": "^1.0.0",
        "web-streams-polyfill": "^3.0.3"
      },
      "engines": {
        "node": "^12.20 || >= 14.13"
      }
    },
    "node_modules/fill-range": {
      "version": "7.1.1",
      "resolved": "https://registry.npmjs.org/fill-range/-/fill-range-7.1.1.tgz",
      "integrity": "sha512-YsGpe3WHLK8ZYi4tWDg2Jy3ebRz2rXowDxnld4bkQB00cc/1Zw9AWnC0i9ztDJitivtQvaI9KaLyKrc+hBW0yg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "to-regex-range": "^5.0.1"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/finalhandler": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/finalhandler/-/finalhandler-2.1.1.tgz",
      "integrity": "sha512-S8KoZgRZN+a5rNwqTxlZZePjT/4cnm0ROV70LedRHZ0p8u9fRID0hJUZQpkKLzro8LfmC8sx23bY6tVNxv8pQA==",
      "license": "MIT",
      "dependencies": {
        "debug": "^4.4.0",
        "encodeurl": "^2.0.0",
        "escape-html": "^1.0.3",
        "on-finished": "^2.4.1",
        "parseurl": "^1.3.3",
        "statuses": "^2.0.1"
      },
      "engines": {
        "node": ">= 18.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/follow-redirects": {
      "version": "1.16.3",
      "resolved": "https://registry.npmjs.org/follow-redirects/-/follow-redirects-1.16.3.tgz",
      "integrity": "sha512-toOSoqN6d51Wjf1aOFJYcoVv1aND9rj/CwjLU0Vz40oDuSpWDayCeKe4JpL5NL0WdFvoOOCI3BRo69HahjbR1A==",
      "funding": [
        {
          "type": "individual",
          "url": "https://github.com/sponsors/RubenVerborgh"
        }
      ],
      "license": "MIT",
      "engines": {
        "node": ">=4.0"
      },
      "peerDependenciesMeta": {
        "debug": {
          "optional": true
        }
      }
    },
    "node_modules/form-data": {
      "version": "4.0.6",
      "resolved": "https://registry.npmjs.org/form-data/-/form-data-4.0.6.tgz",
      "integrity": "sha512-vKatAh4SlVfgbv+YtmhiRjhEMJsYpsG1Y2rMQtR+SVSbytsSD1YGzDIcrAJmdFec88u/+VoGmxnl+80gL1tRCQ==",
      "license": "MIT",
      "dependencies": {
        "asynckit": "^0.4.0",
        "combined-stream": "^1.0.8",
        "es-set-tostringtag": "^2.1.0",
        "hasown": "^2.0.4",
        "mime-types": "^2.1.35"
      },
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/form-data/node_modules/mime-db": {
      "version": "1.52.0",
      "resolved": "https://registry.npmjs.org/mime-db/-/mime-db-1.52.0.tgz",
      "integrity": "sha512-sPU4uV7dYlvtWJxwwxHD0PuihVNiE7TyAbQ5SWxDCB9mUYvOgroQOwYQQOKPJ8CIbE+1ETVlOoK1UC2nU3gYvg==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/form-data/node_modules/mime-types": {
      "version": "2.1.35",
      "resolved": "https://registry.npmjs.org/mime-types/-/mime-types-2.1.35.tgz",
      "integrity": "sha512-ZDY+bPm5zTTF+YpCrAU9nK0UgICYPT0QtT1NZWFv4s++TNkcgVaT0g6+4R2uI4MjQjzysHB1zxuWL50hzaeXiw==",
      "license": "MIT",
      "dependencies": {
        "mime-db": "1.52.0"
      },
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/formdata-polyfill": {
      "version": "4.0.10",
      "resolved": "https://registry.npmjs.org/formdata-polyfill/-/formdata-polyfill-4.0.10.tgz",
      "integrity": "sha512-buewHzMvYL29jdeQTVILecSaZKnt/RJWjoZCF5OW60Z67/GmSLBkOFM7qh1PI3zFNtJbaZL5eQu1vLfazOwj4g==",
      "license": "MIT",
      "dependencies": {
        "fetch-blob": "^3.1.2"
      },
      "engines": {
        "node": ">=12.20.0"
      }
    },
    "node_modules/forwarded": {
      "version": "0.2.0",
      "resolved": "https://registry.npmjs.org/forwarded/-/forwarded-0.2.0.tgz",
      "integrity": "sha512-buRG0fpBtRHSTCOASe6hD258tEubFoRLb4ZNA6NxMVHNw2gOcwHo9wyablzMzOA5z9xA9L1KNjk/Nt6MT9aYow==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/fresh": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/fresh/-/fresh-2.0.0.tgz",
      "integrity": "sha512-Rx/WycZ60HOaqLKAi6cHRKKI7zxWbJ31MhntmtwMoaTeF7XFH9hhBp8vITaMidfljRQ6eYWCKkaTK+ykVJHP2A==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/fsevents": {
      "version": "2.3.3",
      "resolved": "https://registry.npmjs.org/fsevents/-/fsevents-2.3.3.tgz",
      "integrity": "sha512-5xoDfX+fL7faATnagmWPpbFtwh/R77WmMMqqHGS65C3vvB0YHrgF+B1YmZ3441tMj5n63k0212XNoJwzlhffQw==",
      "dev": true,
      "hasInstallScript": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^8.16.0 || ^10.6.0 || >=11.0.0"
      }
    },
    "node_modules/function-bind": {
      "version": "1.1.2",
      "resolved": "https://registry.npmjs.org/function-bind/-/function-bind-1.1.2.tgz",
      "integrity": "sha512-7XHNxH7qX9xG5mIwxkhumTox/MIRNcOgDrxWsMt2pAr23WHp6MrRlN7FBSFpCpr+oVO0F744iUgR82nJMfG2SA==",
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/gaxios": {
      "version": "7.3.1",
      "resolved": "https://registry.npmjs.org/gaxios/-/gaxios-7.3.1.tgz",
      "integrity": "sha512-kB3rzJV7d9juLZh8/56QTXCwQfxyhdOMdyYk1HdQKFtF8TJTDTZQJtixWIwXdE9Jji91mC41DUNpjleo4L4eAQ==",
      "license": "Apache-2.0",
      "dependencies": {
        "extend": "^3.0.2",
        "https-proxy-agent": "^7.0.1",
        "node-fetch": "^3.3.2"
      },
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/gcp-metadata": {
      "version": "8.1.2",
      "resolved": "https://registry.npmjs.org/gcp-metadata/-/gcp-metadata-8.1.2.tgz",
      "integrity": "sha512-zV/5HKTfCeKWnxG0Dmrw51hEWFGfcF2xiXqcA3+J90WDuP0SvoiSO5ORvcBsifmx/FoIjgQN3oNOGaQ5PhLFkg==",
      "license": "Apache-2.0",
      "dependencies": {
        "gaxios": "^7.0.0",
        "google-logging-utils": "^1.0.0",
        "json-bigint": "^1.0.0"
      },
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/get-intrinsic": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/get-intrinsic/-/get-intrinsic-1.3.0.tgz",
      "integrity": "sha512-9fSjSaos/fRIVIp+xSJlE6lfwhES7LNtKaCBIamHsjr2na1BiABJPo0mOjjz8GJDURarmCPGqaiVg5mfjb98CQ==",
      "license": "MIT",
      "dependencies": {
        "call-bind-apply-helpers": "^1.0.2",
        "es-define-property": "^1.0.1",
        "es-errors": "^1.3.0",
        "es-object-atoms": "^1.1.1",
        "function-bind": "^1.1.2",
        "get-proto": "^1.0.1",
        "gopd": "^1.2.0",
        "has-symbols": "^1.1.0",
        "hasown": "^2.0.2",
        "math-intrinsics": "^1.1.0"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/get-proto": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/get-proto/-/get-proto-1.0.1.tgz",
      "integrity": "sha512-sTSfBjoXBp89JvIKIefqw7U2CCebsc74kiY6awiGogKtoSGbgjYE/G/+l9sF3MWFPNc9IcoOC4ODfKHfxFmp0g==",
      "license": "MIT",
      "dependencies": {
        "dunder-proto": "^1.0.1",
        "es-object-atoms": "^1.0.0"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/glob-parent": {
      "version": "5.1.2",
      "resolved": "https://registry.npmjs.org/glob-parent/-/glob-parent-5.1.2.tgz",
      "integrity": "sha512-AOIgSQCepiJYwP3ARnGx+5VnTu2HBYdzbGP45eLw1vr3zB3vZLeyed1sC9hnbcOc9/SrMyM5RPQrkGz4aS9Zow==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "is-glob": "^4.0.1"
      },
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/google-auth-library": {
      "version": "10.9.1",
      "resolved": "https://registry.npmjs.org/google-auth-library/-/google-auth-library-10.9.1.tgz",
      "integrity": "sha512-i1ydyHrqcIxXkWh/uBmVkzCvIuq5yiK2ATndIe5XxKholrG/MTYP9xGYka4sQhrbIAgGjL2B6NOE7rFaiF3fXw==",
      "license": "Apache-2.0",
      "dependencies": {
        "base64-js": "^1.3.0",
        "ecdsa-sig-formatter": "^1.0.11",
        "gaxios": "^7.1.4",
        "gcp-metadata": "8.1.2",
        "google-logging-utils": "1.1.3",
        "jws": "^4.0.0"
      },
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/google-logging-utils": {
      "version": "1.1.3",
      "resolved": "https://registry.npmjs.org/google-logging-utils/-/google-logging-utils-1.1.3.tgz",
      "integrity": "sha512-eAmLkjDjAFCVXg7A1unxHsLf961m6y17QFqXqAXGj/gVkKFrEICfStRfwUlGNfeCEjNRa32JEWOUTlYXPyyKvA==",
      "license": "Apache-2.0",
      "engines": {
        "node": ">=14"
      }
    },
    "node_modules/gopd": {
      "version": "1.2.0",
      "resolved": "https://registry.npmjs.org/gopd/-/gopd-1.2.0.tgz",
      "integrity": "sha512-ZUKRh6/kUFoAiTAtTYPZJ3hw9wNxx+BIBOijnlG9PnrJsCcSjs1wyyD6vJpaYtgnzDrKYRSqf3OO6Rfa93xsRg==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/has-flag": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/has-flag/-/has-flag-3.0.0.tgz",
      "integrity": "sha512-sKJf1+ceQBr4SMkvQnBDNDtf4TXpVhVGateu0t918bl30FnbE2m4vNLX+VWe/dpjlb+HugGYzW7uQXH98HPEYw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/has-symbols": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/has-symbols/-/has-symbols-1.1.0.tgz",
      "integrity": "sha512-1cDNdwJ2Jaohmb3sg4OmKaMBwuC48sYni5HUw2DvsC8LjGTLK9h+eb1X6RyuOHe4hT0ULCW68iomhjUoKUqlPQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/has-tostringtag": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/has-tostringtag/-/has-tostringtag-1.0.2.tgz",
      "integrity": "sha512-NqADB8VjPFLM2V0VvHUewwwsw0ZWBaIdgo+ieHtK3hasLz4qeCRjYcqfB6AQrBggRKppKF8L52/VqdVsO47Dlw==",
      "license": "MIT",
      "dependencies": {
        "has-symbols": "^1.0.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/hasown": {
      "version": "2.0.4",
      "resolved": "https://registry.npmjs.org/hasown/-/hasown-2.0.4.tgz",
      "integrity": "sha512-T2UbfbBEF32wiepXIsMlTW9+dDYC6wMh/t/vYA4tuOMKqWz/n3vr1NFSxQiyP+zk2mXsoMA/i/7qV6LKut1t1A==",
      "license": "MIT",
      "dependencies": {
        "function-bind": "^1.1.2"
      },
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/helmet": {
      "version": "8.3.0",
      "resolved": "https://registry.npmjs.org/helmet/-/helmet-8.3.0.tgz",
      "integrity": "sha512-Qgpiaws3Sm30Av8Eah6sjMCZZwjlBu+E68rhpCWBshY1lb09HtLwj5GviX0OyQIn+ulUS0iX0AxN5n3tLZzz1w==",
      "license": "MIT",
      "engines": {
        "node": ">=18.0.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/EvanHahn"
      }
    },
    "node_modules/http-errors": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/http-errors/-/http-errors-2.0.1.tgz",
      "integrity": "sha512-4FbRdAX+bSdmo4AUFuS0WNiPz8NgFt+r8ThgNWmlrjQjt1Q7ZR9+zTlce2859x4KSXrwIsaeTqDoKQmtP8pLmQ==",
      "license": "MIT",
      "dependencies": {
        "depd": "~2.0.0",
        "inherits": "~2.0.4",
        "setprototypeof": "~1.2.0",
        "statuses": "~2.0.2",
        "toidentifier": "~1.0.1"
      },
      "engines": {
        "node": ">= 0.8"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/https-proxy-agent": {
      "version": "7.0.6",
      "resolved": "https://registry.npmjs.org/https-proxy-agent/-/https-proxy-agent-7.0.6.tgz",
      "integrity": "sha512-vK9P5/iUfdl95AI+JVyUuIcVtd4ofvtrOr3HNtM2yxC9bnMbEdp3x01OhQNnjb8IJYi38VlTE3mBXwcfvywuSw==",
      "license": "MIT",
      "dependencies": {
        "agent-base": "^7.1.2",
        "debug": "4"
      },
      "engines": {
        "node": ">= 14"
      }
    },
    "node_modules/iconv-lite": {
      "version": "0.7.3",
      "resolved": "https://registry.npmjs.org/iconv-lite/-/iconv-lite-0.7.3.tgz",
      "integrity": "sha512-IKXpvIzjnC9XTAUbVBcMfGS0EPaIXtW6v+zr+RRp+hqULEpo0owZax6wyRwPOJbWbzjYspQwusTsfVr0ifh4uQ==",
      "license": "MIT",
      "dependencies": {
        "safer-buffer": ">= 2.1.2 < 3.0.0"
      },
      "engines": {
        "node": ">=0.10.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/ignore-by-default": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/ignore-by-default/-/ignore-by-default-1.0.1.tgz",
      "integrity": "sha512-Ius2VYcGNk7T90CppJqcIkS5ooHUZyIQK+ClZfMfMNFEF9VSE73Fq+906u/CWu92x4gzZMWOwfFYckPObzdEbA==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/inherits": {
      "version": "2.0.4",
      "resolved": "https://registry.npmjs.org/inherits/-/inherits-2.0.4.tgz",
      "integrity": "sha512-k/vGaX4/Yla3WzyMCvTQOXYeIHvqOKtnqBduzTHpzpQZzAskKMhZ2K+EnBiSM9zGSoIFeMpXKxa4dYeZIQqewQ==",
      "license": "ISC"
    },
    "node_modules/ip-address": {
      "version": "10.7.7",
      "resolved": "https://registry.npmjs.org/ip-address/-/ip-address-10.7.7.tgz",
      "integrity": "sha512-He15rAs4jip5AEAz7XM9L+S6Y8LBMIDj6YewbYuJfmDnOCKWb+3TLOGnHFBTAIW7wpm5ohtZ+Xyo5PEaG+O2vQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 12"
      }
    },
    "node_modules/ipaddr.js": {
      "version": "1.9.1",
      "resolved": "https://registry.npmjs.org/ipaddr.js/-/ipaddr.js-1.9.1.tgz",
      "integrity": "sha512-0KI/607xoxSToH7GjN1FfSbLoU0+btTicjsQSWQlh/hZykN8KpmMf7uYwPW3R+akZ6R/w18ZlXSHBYXiYUPO3g==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.10"
      }
    },
    "node_modules/is-binary-path": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/is-binary-path/-/is-binary-path-2.1.0.tgz",
      "integrity": "sha512-ZMERYes6pDydyuGidse7OsHxtbI7WVeUEozgR/g7rd0xUimYNlvZRE/K2MgZTjWy725IfelLeVcEM97mmtRGXw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "binary-extensions": "^2.0.0"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/is-extglob": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/is-extglob/-/is-extglob-2.1.1.tgz",
      "integrity": "sha512-SbKbANkN603Vi4jEZv49LeVJMn4yGwsbzZworEoyEiutsN3nJYdbO36zfhGJ6QEDpOZIFkDtnq5JRxmvl3jsoQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/is-glob": {
      "version": "4.0.3",
      "resolved": "https://registry.npmjs.org/is-glob/-/is-glob-4.0.3.tgz",
      "integrity": "sha512-xelSayHH36ZgE7ZWhli7pW34hNbNl8Ojv5KVmkJD4hBdD3th8Tfk9vYasLM+mXWOZhFkgZfxhLSnrwRr4elSSg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-extglob": "^2.1.1"
      },
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/is-number": {
      "version": "7.0.0",
      "resolved": "https://registry.npmjs.org/is-number/-/is-number-7.0.0.tgz",
      "integrity": "sha512-41Cifkg6e8TylSpdtTpeLVMqvSBEVzTttHvERD741+pnZ8ANv0004MRL43QKPDlK9cGvNp6NZWZUBlbGXYxxng==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.12.0"
      }
    },
    "node_modules/is-promise": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/is-promise/-/is-promise-4.0.0.tgz",
      "integrity": "sha512-hvpoI6korhJMnej285dSg6nu1+e6uxs7zG3BYAm5byqDsgJNWwxzM6z6iZiAgQR4TJ30JmBTOwqZUw3WlyH3AQ==",
      "license": "MIT"
    },
    "node_modules/is-stream": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/is-stream/-/is-stream-2.0.1.tgz",
      "integrity": "sha512-hFoiJiTl63nn+kstHGBtewWSKnQLpyb155KHheA1l39uvtO9nWIop1p3udqPcUd/xbF1VLMO4n7OI6p7RbngDg==",
      "extraneous": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/json-bigint": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/json-bigint/-/json-bigint-1.0.0.tgz",
      "integrity": "sha512-SiPv/8VpZuWbvLSMtTDU8hEfrZWg/mH/nV/b4o0CYbSxu1UIQPLdwKOCIyLQX+VIPO5vrLX3i8qtqFyhdPSUSQ==",
      "license": "MIT",
      "dependencies": {
        "bignumber.js": "^9.0.0"
      }
    },
    "node_modules/jsonwebtoken": {
      "version": "9.0.3",
      "resolved": "https://registry.npmjs.org/jsonwebtoken/-/jsonwebtoken-9.0.3.tgz",
      "integrity": "sha512-MT/xP0CrubFRNLNKvxJ2BYfy53Zkm++5bX9dtuPbqAeQpTVe0MQTFhao8+Cp//EmJp244xt6Drw/GVEGCUj40g==",
      "license": "MIT",
      "dependencies": {
        "jws": "^4.0.1",
        "lodash.includes": "^4.3.0",
        "lodash.isboolean": "^3.0.3",
        "lodash.isinteger": "^4.0.4",
        "lodash.isnumber": "^3.0.3",
        "lodash.isplainobject": "^4.0.6",
        "lodash.isstring": "^4.0.1",
        "lodash.once": "^4.0.0",
        "ms": "^2.1.1",
        "semver": "^7.5.4"
      },
      "engines": {
        "node": ">=12",
        "npm": ">=6"
      }
    },
    "node_modules/jwa": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/jwa/-/jwa-2.0.1.tgz",
      "integrity": "sha512-hRF04fqJIP8Abbkq5NKGN0Bbr3JxlQ+qhZufXVr0DvujKy93ZCbXZMHDL4EOtodSbCWxOqR8MS1tXA5hwqCXDg==",
      "license": "MIT",
      "dependencies": {
        "buffer-equal-constant-time": "^1.0.1",
        "ecdsa-sig-formatter": "1.0.11",
        "safe-buffer": "^5.0.1"
      }
    },
    "node_modules/jws": {
      "version": "4.0.1",
      "resolved": "https://registry.npmjs.org/jws/-/jws-4.0.1.tgz",
      "integrity": "sha512-EKI/M/yqPncGUUh44xz0PxSidXFr/+r0pA70+gIYhjv+et7yxM+s29Y+VGDkovRofQem0fs7Uvf4+YmAdyRduA==",
      "license": "MIT",
      "dependencies": {
        "jwa": "^2.0.1",
        "safe-buffer": "^5.0.1"
      }
    },
    "node_modules/kareem": {
      "version": "2.6.3",
      "resolved": "https://registry.npmjs.org/kareem/-/kareem-2.6.3.tgz",
      "integrity": "sha512-C3iHfuGUXK2u8/ipq9LfjFfXFxAZMQJJq7vLS45r3D9Y2xQ/m4S8zaR4zMLFWh9AsNPXmcFfUDhTEO8UIC/V6Q==",
      "license": "Apache-2.0",
      "engines": {
        "node": ">=12.0.0"
      }
    },
    "node_modules/lodash": {
      "version": "4.18.1",
      "resolved": "https://registry.npmjs.org/lodash/-/lodash-4.18.1.tgz",
      "integrity": "sha512-dMInicTPVE8d1e5otfwmmjlxkZoUpiVLwyeTdUsi/Caj/gfzzblBcCE5sRHV/AsjuCmxWrte2TNGSYuCeCq+0Q==",
      "license": "MIT"
    },
    "node_modules/lodash.includes": {
      "version": "4.3.0",
      "resolved": "https://registry.npmjs.org/lodash.includes/-/lodash.includes-4.3.0.tgz",
      "integrity": "sha512-W3Bx6mdkRTGtlJISOvVD/lbqjTlPPUDTMnlXZFnVwi9NKJ6tiAk6LVdlhZMm17VZisqhKcgzpO5Wz91PCt5b0w==",
      "license": "MIT"
    },
    "node_modules/lodash.isboolean": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/lodash.isboolean/-/lodash.isboolean-3.0.3.tgz",
      "integrity": "sha512-Bz5mupy2SVbPHURB98VAcw+aHh4vRV5IPNhILUCsOzRmsTmSQ17jIuqopAentWoehktxGd9e/hbIXq980/1QJg==",
      "license": "MIT"
    },
    "node_modules/lodash.isinteger": {
      "version": "4.0.4",
      "resolved": "https://registry.npmjs.org/lodash.isinteger/-/lodash.isinteger-4.0.4.tgz",
      "integrity": "sha512-DBwtEWN2caHQ9/imiNeEA5ys1JoRtRfY3d7V9wkqtbycnAmTvRRmbHKDV4a0EYc678/dia0jrte4tjYwVBaZUA==",
      "license": "MIT"
    },
    "node_modules/lodash.isnumber": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/lodash.isnumber/-/lodash.isnumber-3.0.3.tgz",
      "integrity": "sha512-QYqzpfwO3/CWf3XP+Z+tkQsfaLL/EnUlXWVkIk5FUPc4sBdTehEqZONuyRt2P67PXAk+NXmTBcc97zw9t1FQrw==",
      "license": "MIT"
    },
    "node_modules/lodash.isplainobject": {
      "version": "4.0.6",
      "resolved": "https://registry.npmjs.org/lodash.isplainobject/-/lodash.isplainobject-4.0.6.tgz",
      "integrity": "sha512-oSXzaWypCMHkPC3NvBEaPHf0KsA5mvPrOPgQWDsbg8n7orZ290M0BmC/jgRZ4vcJ6DTAhjrsSYgdsW/F+MFOBA==",
      "license": "MIT"
    },
    "node_modules/lodash.isstring": {
      "version": "4.0.1",
      "resolved": "https://registry.npmjs.org/lodash.isstring/-/lodash.isstring-4.0.1.tgz",
      "integrity": "sha512-0wJxfxH1wgO3GrbuP+dTTk7op+6L41QCXbGINEmD+ny/G/eCqGzxyCsh7159S+mgDDcoarnBw6PC1PS5+wUGgw==",
      "license": "MIT"
    },
    "node_modules/lodash.once": {
      "version": "4.1.1",
      "resolved": "https://registry.npmjs.org/lodash.once/-/lodash.once-4.1.1.tgz",
      "integrity": "sha512-Sb487aTOCr9drQVL8pIxOzVhafOjZN9UU54hiN8PU3uAiSV7lx1yYNpbNmex2PK6dSJoNTSJUUswT651yww3Mg==",
      "license": "MIT"
    },
    "node_modules/math-intrinsics": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/math-intrinsics/-/math-intrinsics-1.1.0.tgz",
      "integrity": "sha512-/IXtbwEk5HTPyEwyKX6hGkYXxM9nbj64B+ilVJnC/R6B0pH5G4V3b0pVbL7DBj4tkhBAppbQUlf6F6Xl9LHu1g==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/media-typer": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/media-typer/-/media-typer-1.1.1.tgz",
      "integrity": "sha512-yz3xRaG20c6/BOzvYoDaGtPmGscs7YivItZEEqe6GbwNfHuxu9YNmvnEkMzKldAGY4/80pRcQRZSEnhquk9XuQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/memory-pager": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/memory-pager/-/memory-pager-1.5.0.tgz",
      "integrity": "sha512-ZS4Bp4r/Zoeq6+NLJpP+0Zzm0pR8whtGPf1XExKLJBAczGMnSi3It14OiNCStjQjM6NU1okjQGSxgEZN8eBYKg==",
      "license": "MIT"
    },
    "node_modules/merge-descriptors": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/merge-descriptors/-/merge-descriptors-2.0.0.tgz",
      "integrity": "sha512-Snk314V5ayFLhp3fkUREub6WtjBfPdCPY1Ln8/8munuLuiYhsABgBVWsozAG+MWMbVEvcdcpbi9R7ww22l9Q3g==",
      "license": "MIT",
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/mime-db": {
      "version": "1.54.0",
      "resolved": "https://registry.npmjs.org/mime-db/-/mime-db-1.54.0.tgz",
      "integrity": "sha512-aU5EJuIN2WDemCcAp2vFBfp/m4EAhWJnUNSSw0ixs7/kXbd6Pg64EmwJkNdFhB8aWt1sH2CTXrLxo/iAGV3oPQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/mime-types": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/mime-types/-/mime-types-3.0.2.tgz",
      "integrity": "sha512-Lbgzdk0h4juoQ9fCKXW4by0UJqj+nOOrI9MJ1sSj4nI8aI2eo1qmvQEie4VD1glsS250n15LsWsYtCugiStS5A==",
      "license": "MIT",
      "dependencies": {
        "mime-db": "^1.54.0"
      },
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/minimatch": {
      "version": "10.2.6",
      "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-10.2.6.tgz",
      "integrity": "sha512-vpLQEs+VLCr1nU0BXS07maYoFwlDAH0gngQuuttxIwutDFEMHq2blX+8vpgxDdK3J1PwjCJiep77OitTZ4Ll1A==",
      "dev": true,
      "license": "BlueOak-1.0.0",
      "dependencies": {
        "brace-expansion": "^5.0.8"
      },
      "engines": {
        "node": "18 || 20 || >=22"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/mongodb-connection-string-url": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/mongodb-connection-string-url/-/mongodb-connection-string-url-3.0.2.tgz",
      "integrity": "sha512-rMO7CGo/9BFwyZABcKAWL8UJwH/Kc2x0g72uhDWzG48URRax5TCIcJ7Rc3RZqffZzO/Gwff/jyKwCU9TN8gehA==",
      "license": "Apache-2.0",
      "dependencies": {
        "@types/whatwg-url": "^11.0.2",
        "whatwg-url": "^14.1.0 || ^13.0.0"
      }
    },
    "node_modules/mongoose": {
      "version": "8.24.11",
      "resolved": "https://registry.npmjs.org/mongoose/-/mongoose-8.24.11.tgz",
      "integrity": "sha512-/+sMN5nKCijI2QaIHikCu8z0LIAqH5ecWGC+gZDqXLNLAnqa0FG+7VOYMbS04QOdZWvAQVQXY71uvCVmtjhppA==",
      "license": "MIT",
      "dependencies": {
        "bson": "^6.10.4",
        "kareem": "2.6.3",
        "mongodb": "~6.20.0",
        "mpath": "0.9.0",
        "mquery": "5.0.1",
        "ms": "2.1.3",
        "sift": "17.1.3"
      },
      "engines": {
        "node": ">=16.20.1"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/mongoose"
      }
    },
    "node_modules/mongoose/node_modules/agent-base": {
      "version": "6.0.2",
      "resolved": "https://registry.npmjs.org/agent-base/-/agent-base-6.0.2.tgz",
      "integrity": "sha512-RZNwNclF7+MS/8bDg70amg32dyeZGZxiDuQmZxKLAlQjr3jGyLx+4Kkk58UO7D2QdgFIQCovuSuZESne6RG6XQ==",
      "extraneous": true,
      "license": "MIT",
      "dependencies": {
        "debug": "4"
      },
      "engines": {
        "node": ">= 6.0.0"
      }
    },
    "node_modules/mongoose/node_modules/gaxios": {
      "version": "5.1.3",
      "resolved": "https://registry.npmjs.org/gaxios/-/gaxios-5.1.3.tgz",
      "integrity": "sha512-95hVgBRgEIRQQQHIbnxBXeHbW4TqFk4ZDJW7wmVtvYar72FdhRIo1UGOLS2eRAKCPEdPBWu+M7+A33D9CdX9rA==",
      "extraneous": true,
      "license": "Apache-2.0",
      "dependencies": {
        "extend": "^3.0.2",
        "https-proxy-agent": "^5.0.0",
        "is-stream": "^2.0.0",
        "node-fetch": "^2.6.9"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/mongoose/node_modules/gcp-metadata": {
      "version": "5.3.0",
      "resolved": "https://registry.npmjs.org/gcp-metadata/-/gcp-metadata-5.3.0.tgz",
      "integrity": "sha512-FNTkdNEnBdlqF2oatizolQqNANMrcqJt6AAYt99B3y1aLLC8Hc5IOBb+ZnnzllodEEf6xMBp6wRcBbc16fa65w==",
      "extraneous": true,
      "license": "Apache-2.0",
      "dependencies": {
        "gaxios": "^5.0.0",
        "json-bigint": "^1.0.0"
      },
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/mongoose/node_modules/https-proxy-agent": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/https-proxy-agent/-/https-proxy-agent-5.0.1.tgz",
      "integrity": "sha512-dFcAjpTQFgoLMzC2VwU+C/CbS7uRL0lWmxDITmqm7C+7F0Odmj6s9l6alZc6AELXhrnggM2CeWSXHGOdX2YtwA==",
      "extraneous": true,
      "license": "MIT",
      "dependencies": {
        "agent-base": "6",
        "debug": "4"
      },
      "engines": {
        "node": ">= 6"
      }
    },
    "node_modules/mongoose/node_modules/mongodb": {
      "version": "6.20.0",
      "resolved": "https://registry.npmjs.org/mongodb/-/mongodb-6.20.0.tgz",
      "integrity": "sha512-Tl6MEIU3K4Rq3TSHd+sZQqRBoGlFsOgNrH5ltAcFBV62Re3Fd+FcaVf8uSEQFOJ51SDowDVttBTONMfoYWrWlQ==",
      "license": "Apache-2.0",
      "dependencies": {
        "@mongodb-js/saslprep": "^1.3.0",
        "bson": "^6.10.4",
        "mongodb-connection-string-url": "^3.0.2"
      },
      "engines": {
        "node": ">=16.20.1"
      },
      "peerDependencies": {
        "@aws-sdk/credential-providers": "^3.188.0",
        "@mongodb-js/zstd": "^1.1.0 || ^2.0.0",
        "gcp-metadata": "^5.2.0",
        "kerberos": "^2.0.1",
        "mongodb-client-encryption": ">=6.0.0 <7",
        "snappy": "^7.3.2",
        "socks": "^2.7.1"
      },
      "peerDependenciesMeta": {
        "@aws-sdk/credential-providers": {
          "optional": true
        },
        "@mongodb-js/zstd": {
          "optional": true
        },
        "gcp-metadata": {
          "optional": true
        },
        "kerberos": {
          "optional": true
        },
        "mongodb-client-encryption": {
          "optional": true
        },
        "snappy": {
          "optional": true
        },
        "socks": {
          "optional": true
        }
      }
    },
    "node_modules/mongoose/node_modules/node-fetch": {
      "version": "2.7.0",
      "resolved": "https://registry.npmjs.org/node-fetch/-/node-fetch-2.7.0.tgz",
      "integrity": "sha512-c4FRfUm/dbcWZ7U+1Wq0AwCyFL+3nt2bEw05wfxSz+DWpWsitgmSgYmy2dQdWyKC1694ELPqMs/YzUSNozLt8A==",
      "extraneous": true,
      "license": "MIT",
      "dependencies": {
        "whatwg-url": "^5.0.0"
      },
      "engines": {
        "node": "4.x || >=6.0.0"
      },
      "peerDependencies": {
        "encoding": "^0.1.0"
      },
      "peerDependenciesMeta": {
        "encoding": {
          "optional": true
        }
      }
    },
    "node_modules/mongoose/node_modules/tr46": {
      "version": "0.0.3",
      "resolved": "https://registry.npmjs.org/tr46/-/tr46-0.0.3.tgz",
      "integrity": "sha512-N3WMsuqV66lT30CrXNbEjx4GEwlow3v6rr4mCcv6prnfwhS01rkgyFdjPNBYd9br7LpXV1+Emh01fHnq2Gdgrw==",
      "extraneous": true,
      "license": "MIT"
    },
    "node_modules/mongoose/node_modules/webidl-conversions": {
      "version": "3.0.1",
      "resolved": "https://registry.npmjs.org/webidl-conversions/-/webidl-conversions-3.0.1.tgz",
      "integrity": "sha512-2JAn3z8AR6rjK8Sm8orRC0h/bcl/DqL7tRPdGZ4I1CjdF+EaMLmYxBHyXuKL849eucPFhvBoxMsflfOb8kxaeQ==",
      "extraneous": true,
      "license": "BSD-2-Clause"
    },
    "node_modules/mongoose/node_modules/whatwg-url": {
      "version": "5.0.0",
      "resolved": "https://registry.npmjs.org/whatwg-url/-/whatwg-url-5.0.0.tgz",
      "integrity": "sha512-saE57nupxk6v3HY35+jzBwYa0rKSy0XR8JSxZPwgLr7ys0IBzhGviA1/TUGJLmSVqs8pb9AnvICXEuOHLprYTw==",
      "extraneous": true,
      "license": "MIT",
      "dependencies": {
        "tr46": "~0.0.3",
        "webidl-conversions": "^3.0.0"
      }
    },
    "node_modules/morgan": {
      "version": "1.12.1",
      "resolved": "https://registry.npmjs.org/morgan/-/morgan-1.12.1.tgz",
      "integrity": "sha512-tljKC0ex20AjO58Ob/eZ53JloycbVswbVNCHx6V6VLGzqt/w8dIynVGL0G8qVjNKwiA7sYSogCrN6QtJ82IV+g==",
      "license": "MIT",
      "dependencies": {
        "basic-auth": "~2.0.1",
        "debug": "2.6.9",
        "depd": "~2.0.0",
        "on-finished": "~2.4.1",
        "on-headers": "~1.1.0"
      },
      "engines": {
        "node": ">= 0.8.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/morgan/node_modules/debug": {
      "version": "2.6.9",
      "resolved": "https://registry.npmjs.org/debug/-/debug-2.6.9.tgz",
      "integrity": "sha512-bC7ElrdJaJnPbAP+1EotYvqZsb3ecl5wi6Bfi6BJTUcNowp6cvspg0jXznRTKDjm/E7AdgFBVeAPVMNcKGsHMA==",
      "license": "MIT",
      "dependencies": {
        "ms": "2.0.0"
      }
    },
    "node_modules/morgan/node_modules/ms": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/ms/-/ms-2.0.0.tgz",
      "integrity": "sha512-Tpp60P6IUJDTuOq/5Z8cdskzJujfwqfOTkrwIwj7IRISpnkJnT6SyJ4PCPnGMoFjC9ddhal5KVIYtAt97ix05A==",
      "license": "MIT"
    },
    "node_modules/mpath": {
      "version": "0.9.0",
      "resolved": "https://registry.npmjs.org/mpath/-/mpath-0.9.0.tgz",
      "integrity": "sha512-ikJRQTk8hw5DEoFVxHG1Gn9T/xcjtdnOKIU1JTmGjZZlg9LST2mBLmcX3/ICIbgJydT2GOc15RnNy5mHmzfSew==",
      "license": "MIT",
      "engines": {
        "node": ">=4.0.0"
      }
    },
    "node_modules/mquery": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/mquery/-/mquery-5.0.1.tgz",
      "integrity": "sha512-C99lWV0TFI34pS008jBsi3JrE2xZPnTgUw5yApQR71nRP0hxLy8D5m1Lbbk83c8AQWJwdJ0329HzFtZ1MRTUIw==",
      "license": "MIT",
      "dependencies": {
        "debug": "4.x"
      },
      "engines": {
        "node": ">=14.0.0"
      }
    },
    "node_modules/ms": {
      "version": "2.1.3",
      "resolved": "https://registry.npmjs.org/ms/-/ms-2.1.3.tgz",
      "integrity": "sha512-6FlzubTLZG3J2a/NVCAleEhjzq5oxgHyaCU9yYXvcLsvoVaHJq/s5xXI6/XXP6tz7R9xAOtHnSO/tXtF3WRTlA==",
      "license": "MIT"
    },
    "node_modules/multer": {
      "version": "2.5.0",
      "resolved": "https://registry.npmjs.org/multer/-/multer-2.5.0.tgz",
      "integrity": "sha512-BsqOzYGVq49JcW2IzoSAxeKYRevb+dGGPPWleOR8Lrlk4igwxu1/9pwSXlByhCb7MVZDrNJFC0IBP5/O5nLYRw==",
      "license": "MIT",
      "dependencies": {
        "append-field": "^1.0.0",
        "busboy": "^1.6.0",
        "type-is": "^1.6.18"
      },
      "engines": {
        "node": ">= 10.16.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/multer/node_modules/media-typer": {
      "version": "0.3.0",
      "resolved": "https://registry.npmjs.org/media-typer/-/media-typer-0.3.0.tgz",
      "integrity": "sha512-dq+qelQ9akHpcOl/gUVRTxVIOkAJ1wR3QAvb4RsVjS8oVoFjDGTc679wJYmUmknUF5HwMLOgb5O+a3KxfWapPQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/multer/node_modules/mime-db": {
      "version": "1.52.0",
      "resolved": "https://registry.npmjs.org/mime-db/-/mime-db-1.52.0.tgz",
      "integrity": "sha512-sPU4uV7dYlvtWJxwwxHD0PuihVNiE7TyAbQ5SWxDCB9mUYvOgroQOwYQQOKPJ8CIbE+1ETVlOoK1UC2nU3gYvg==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/multer/node_modules/mime-types": {
      "version": "2.1.35",
      "resolved": "https://registry.npmjs.org/mime-types/-/mime-types-2.1.35.tgz",
      "integrity": "sha512-ZDY+bPm5zTTF+YpCrAU9nK0UgICYPT0QtT1NZWFv4s++TNkcgVaT0g6+4R2uI4MjQjzysHB1zxuWL50hzaeXiw==",
      "license": "MIT",
      "dependencies": {
        "mime-db": "1.52.0"
      },
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/multer/node_modules/type-is": {
      "version": "1.6.18",
      "resolved": "https://registry.npmjs.org/type-is/-/type-is-1.6.18.tgz",
      "integrity": "sha512-TkRKr9sUTxEH8MdfuCSP7VizJyzRNMjj2J2do2Jr3Kym598JVdEksuzPQCnlFPW4ky9Q+iA+ma9BGm06XQBy8g==",
      "license": "MIT",
      "dependencies": {
        "media-typer": "0.3.0",
        "mime-types": "~2.1.24"
      },
      "engines": {
        "node": ">= 0.6"
      }
    },
    "node_modules/negotiator": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/negotiator/-/negotiator-1.1.0.tgz",
      "integrity": "sha512-NMPBRMJgiQHjbd8phG3Vebdx4kZ1H121rbl5IkMqeOsahptB9BKo/d7oJ3zTXqTgagn2bWlNSXkh0QUGM31RYg==",
      "license": "MIT",
      "dependencies": {
        "content-type": "^2.1.0"
      },
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/node-domexception": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/node-domexception/-/node-domexception-1.0.0.tgz",
      "integrity": "sha512-/jKZoMpw0F8GRwl4/eLROPA3cfcXtLApP0QzLmUT/HuPCZWyB7IY9ZrMeKw2O/nFIqPQB3PVM9aYm0F312AXDQ==",
      "deprecated": "Use your platform's native DOMException instead",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/jimmywarting"
        },
        {
          "type": "github",
          "url": "https://paypal.me/jimmywarting"
        }
      ],
      "license": "MIT",
      "engines": {
        "node": ">=10.5.0"
      }
    },
    "node_modules/node-fetch": {
      "version": "3.3.2",
      "resolved": "https://registry.npmjs.org/node-fetch/-/node-fetch-3.3.2.tgz",
      "integrity": "sha512-dRB78srN/l6gqWulah9SrxeYnxeddIG30+GOqK/9OlLVyLg3HPnr6SqOWTWOXKRwC2eGYCkZ59NNuSgvSrpgOA==",
      "license": "MIT",
      "dependencies": {
        "data-uri-to-buffer": "^4.0.0",
        "fetch-blob": "^3.1.4",
        "formdata-polyfill": "^4.0.10"
      },
      "engines": {
        "node": "^12.20.0 || ^14.13.1 || >=16.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/node-fetch"
      }
    },
    "node_modules/nodemon": {
      "version": "3.1.14",
      "resolved": "https://registry.npmjs.org/nodemon/-/nodemon-3.1.14.tgz",
      "integrity": "sha512-jakjZi93UtB3jHMWsXL68FXSAosbLfY0In5gtKq3niLSkrWznrVBzXFNOEMJUfc9+Ke7SHWoAZsiMkNP3vq6Jw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "chokidar": "^3.5.2",
        "debug": "^4",
        "ignore-by-default": "^1.0.1",
        "minimatch": "^10.2.1",
        "pstree.remy": "^1.1.8",
        "semver": "^7.5.3",
        "simple-update-notifier": "^2.0.0",
        "supports-color": "^5.5.0",
        "touch": "^3.1.0",
        "undefsafe": "^2.0.5"
      },
      "bin": {
        "nodemon": "bin/nodemon.js"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/nodemon"
      }
    },
    "node_modules/normalize-path": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/normalize-path/-/normalize-path-3.0.0.tgz",
      "integrity": "sha512-6eZs5Ls3WtCisHWp9S2GUy8dqkpGi4BVSz3GaqiE6ezub0512ESztXUwUB6C6IKbQkY2Pnb/mD4WYojCRwcwLA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/object-assign": {
      "version": "4.1.1",
      "resolved": "https://registry.npmjs.org/object-assign/-/object-assign-4.1.1.tgz",
      "integrity": "sha512-rJgTQnkUnH1sFw8yT6VSU3zD3sWmu6sZhIseY8VX+GRu3P6F7Fu+JNDoXfklElbLJSnc3FUQHVe4cU5hj+BcUg==",
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/object-inspect": {
      "version": "1.14.0",
      "resolved": "https://registry.npmjs.org/object-inspect/-/object-inspect-1.14.0.tgz",
      "integrity": "sha512-IVgHNlp/jwQX271+Xzoq9LZNTWXxZK+cEOrGBOBxXNbn7fapnZ+Ts6TVMgNOuAezwG2wdtnMX97tTPK6VEnuOQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/on-finished": {
      "version": "2.4.2",
      "resolved": "https://registry.npmjs.org/on-finished/-/on-finished-2.4.2.tgz",
      "integrity": "sha512-ATWUv387i+nLD49EiDoOft5scf32Vsdz3ktrQJG9bi7jRFmaXTssvyvj1EmeKVVgvesbqUtvQQvaS2TpTukAZQ==",
      "license": "MIT",
      "dependencies": {
        "ee-first": "1.1.1"
      },
      "engines": {
        "node": ">= 0.8"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/on-headers": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/on-headers/-/on-headers-1.1.0.tgz",
      "integrity": "sha512-737ZY3yNnXy37FHkQxPzt4UZ2UWPWiCZWLvFZ4fu5cueciegX0zGPnrlY6bwRg4FdQOe9YU8MkmJwGhoMybl8A==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/once": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/once/-/once-1.4.0.tgz",
      "integrity": "sha512-lNaJgI+2Q5URQBkccEKHTQOPaXdUxnZZElQTZY0MFUAuaEqe1E+Nyvgdz/aIyNi6Z9MzO5dv1H8n58/GELp3+w==",
      "license": "ISC",
      "dependencies": {
        "wrappy": "1"
      }
    },
    "node_modules/parseurl": {
      "version": "1.3.3",
      "resolved": "https://registry.npmjs.org/parseurl/-/parseurl-1.3.3.tgz",
      "integrity": "sha512-CiyeOxFT/JZyN5m0z9PfXw4SCBJ6Sygz1Dpl0wqjlhDEGGBP1GnsUVEL0p63hoG1fcj3fHynXi9NYO4nWOL+qQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/path-to-regexp": {
      "version": "8.4.2",
      "resolved": "https://registry.npmjs.org/path-to-regexp/-/path-to-regexp-8.4.2.tgz",
      "integrity": "sha512-qRcuIdP69NPm4qbACK+aDogI5CBDMi1jKe0ry5rSQJz8JVLsC7jV8XpiJjGRLLol3N+R5ihGYcrPLTno6pAdBA==",
      "license": "MIT",
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/picomatch": {
      "version": "2.3.2",
      "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-2.3.2.tgz",
      "integrity": "sha512-V7+vQEJ06Z+c5tSye8S+nHUfI51xoXIXjHQ99cQtKUkQqqO1kO/KCJUfZXuB47h/YBlDhah2H3hdUGXn8ie0oA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8.6"
      },
      "funding": {
        "url": "https://github.com/sponsors/jonschlinkert"
      }
    },
    "node_modules/proxy-addr": {
      "version": "2.0.8",
      "resolved": "https://registry.npmjs.org/proxy-addr/-/proxy-addr-2.0.8.tgz",
      "integrity": "sha512-5nnx0yGyVUcY6t9RnWcARWtwT9F1D8O9rt08htPvnd49W1IgZtmLkhu9WfMzQj1cFxjHIO6connUNVW5k7AVyQ==",
      "license": "MIT",
      "dependencies": {
        "forwarded": "0.2.0",
        "ipaddr.js": "1.9.1"
      },
      "engines": {
        "node": ">= 0.10"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/proxy-from-env": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/proxy-from-env/-/proxy-from-env-2.1.0.tgz",
      "integrity": "sha512-cJ+oHTW1VAEa8cJslgmUZrc+sjRKgAKl3Zyse6+PV38hZe/V6Z14TbCuXcan9F9ghlz4QrFr2c92TNF82UkYHA==",
      "license": "MIT",
      "engines": {
        "node": ">=10"
      }
    },
    "node_modules/pstree.remy": {
      "version": "1.1.8",
      "resolved": "https://registry.npmjs.org/pstree.remy/-/pstree.remy-1.1.8.tgz",
      "integrity": "sha512-77DZwxQmxKnu3aR542U+X8FypNzbfJ+C5XQDk3uWjWxn6151aIMGthWYRXTqT1E5oJvg+ljaa2OJi+VfvCOQ8w==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/punycode": {
      "version": "2.3.1",
      "resolved": "https://registry.npmjs.org/punycode/-/punycode-2.3.1.tgz",
      "integrity": "sha512-vYt7UD1U9Wg6138shLtLOvdAu+8DsC/ilFtEVHcH+wydcSpNE20AfSOduf6MkRFahL5FY7X1oU7nKVZFtfq8Fg==",
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/qs": {
      "version": "6.17.1",
      "resolved": "https://registry.npmjs.org/qs/-/qs-6.17.1.tgz",
      "integrity": "sha512-jd3COkaKVgGUW+ZHyEHCG9bH7RoaaiWuMgzsIBjUMVjLAaWGWpoUAVwljVvBHxRu/2qEHnadLGZrkutYUBPQJA==",
      "license": "BSD-3-Clause",
      "dependencies": {
        "es-define-property": "^1.0.1",
        "side-channel": "^1.1.1"
      },
      "engines": {
        "node": ">=0.6"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/range-parser": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/range-parser/-/range-parser-1.3.0.tgz",
      "integrity": "sha512-hek2mFQpPuI4E1BBKrSto+BU3e3x4xuarsbiwr3+lf7p44juvFMV0XFWQAP3xUyqXA4RrXLIoaSUGbSt056ZMw==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.6"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/raw-body": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/raw-body/-/raw-body-3.0.2.tgz",
      "integrity": "sha512-K5zQjDllxWkf7Z5xJdV0/B0WTNqx6vxG70zJE4N0kBs4LovmEYWJzQGxC9bS9RAKu3bgM40lrd5zoLJ12MQ5BA==",
      "license": "MIT",
      "dependencies": {
        "bytes": "~3.1.2",
        "http-errors": "~2.0.1",
        "iconv-lite": "~0.7.0",
        "unpipe": "~1.0.0"
      },
      "engines": {
        "node": ">= 0.10"
      }
    },
    "node_modules/razorpay": {
      "version": "2.9.8",
      "resolved": "https://registry.npmjs.org/razorpay/-/razorpay-2.9.8.tgz",
      "integrity": "sha512-Uqv3KV7JAfpLlabGdg8Cw7e7ieGkK/DighFq6iGkNnz0Y+it6+/lFmPCTfkcptc2EagL2Og25VWUxc+Fgp/+nA==",
      "license": "MIT",
      "dependencies": {
        "axios": "^1.18.1"
      }
    },
    "node_modules/readdirp": {
      "version": "3.6.0",
      "resolved": "https://registry.npmjs.org/readdirp/-/readdirp-3.6.0.tgz",
      "integrity": "sha512-hOS089on8RduqdbhvQ5Z37A0ESjsqz6qnRcffsMU3495FuTdqSm+7bhJ29JvIOsBDEEnan5DPu9t3To9VRlMzA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "picomatch": "^2.2.1"
      },
      "engines": {
        "node": ">=8.10.0"
      }
    },
    "node_modules/router": {
      "version": "2.3.0",
      "resolved": "https://registry.npmjs.org/router/-/router-2.3.0.tgz",
      "integrity": "sha512-bpowRfGjEPe8t9R6fJIzhwmyCGAXwKvxBUsgJm+bJukwdcWmUXbMo7p22w7aYmQBPQTUMNqMV39YX0kMou3z8w==",
      "license": "MIT",
      "dependencies": {
        "debug": "^4.4.0",
        "depd": "^2.0.0",
        "is-promise": "^4.0.0",
        "parseurl": "^1.3.3",
        "path-to-regexp": "^8.0.0"
      },
      "engines": {
        "node": ">= 18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/safe-buffer": {
      "version": "5.2.1",
      "resolved": "https://registry.npmjs.org/safe-buffer/-/safe-buffer-5.2.1.tgz",
      "integrity": "sha512-rp3So07KcdmmKbGvgaNxQSJr7bGVSVk5S9Eq1F+ppbRo70+YeaDxkw5Dd8NPN+GD6bjnYm2VuPuCXmpuYvmCXQ==",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/feross"
        },
        {
          "type": "patreon",
          "url": "https://www.patreon.com/feross"
        },
        {
          "type": "consulting",
          "url": "https://feross.org/support"
        }
      ],
      "license": "MIT"
    },
    "node_modules/safer-buffer": {
      "version": "2.1.2",
      "resolved": "https://registry.npmjs.org/safer-buffer/-/safer-buffer-2.1.2.tgz",
      "integrity": "sha512-YZo3K82SD7Riyi0E1EQPojLz7kpepnSQI9IyPbHHg1XXXevb5dJI7tpyN2ADxGcQbHG7vcyRHk0cbwqcQriUtg==",
      "license": "MIT"
    },
    "node_modules/semver": {
      "version": "7.8.6",
      "resolved": "https://registry.npmjs.org/semver/-/semver-7.8.6.tgz",
      "integrity": "sha512-9lpSSU4Mly3mrtruwLs1eLK6+gzbzqeBFwRNjIjE+9LuDpWdYctrQlQ3ej1Ilgi7gknpsTRnPoLP8DpCHqHIJw==",
      "license": "ISC",
      "bin": {
        "semver": "bin/semver.js"
      },
      "engines": {
        "node": ">=10"
      }
    },
    "node_modules/send": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/send/-/send-1.2.1.tgz",
      "integrity": "sha512-1gnZf7DFcoIcajTjTwjwuDjzuz4PPcY2StKPlsGAQ1+YH20IRVrBaXSWmdjowTJ6u8Rc01PoYOGHXfP1mYcZNQ==",
      "license": "MIT",
      "dependencies": {
        "debug": "^4.4.3",
        "encodeurl": "^2.0.0",
        "escape-html": "^1.0.3",
        "etag": "^1.8.1",
        "fresh": "^2.0.0",
        "http-errors": "^2.0.1",
        "mime-types": "^3.0.2",
        "ms": "^2.1.3",
        "on-finished": "^2.4.1",
        "range-parser": "^1.2.1",
        "statuses": "^2.0.2"
      },
      "engines": {
        "node": ">= 18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/serve-static": {
      "version": "2.2.1",
      "resolved": "https://registry.npmjs.org/serve-static/-/serve-static-2.2.1.tgz",
      "integrity": "sha512-xRXBn0pPqQTVQiC8wyQrKs2MOlX24zQ0POGaj0kultvoOCstBQM5yvOhAVSUwOMjQtTvsPWoNCHfPGwaaQJhTw==",
      "license": "MIT",
      "dependencies": {
        "encodeurl": "^2.0.0",
        "escape-html": "^1.0.3",
        "parseurl": "^1.3.3",
        "send": "^1.2.0"
      },
      "engines": {
        "node": ">= 18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/setprototypeof": {
      "version": "1.2.0",
      "resolved": "https://registry.npmjs.org/setprototypeof/-/setprototypeof-1.2.0.tgz",
      "integrity": "sha512-E5LDX7Wrp85Kil5bhZv46j8jOeboKq5JMmYM3gVGdGH8xFpPWXUMsNrlODCrkoxMEeNi/XZIwuRvY4XNwYMJpw==",
      "license": "ISC"
    },
    "node_modules/side-channel": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/side-channel/-/side-channel-1.1.1.tgz",
      "integrity": "sha512-6x6dK6zJdpTzF4sQeNYxwtvBzf6Eg4GtlesS94HOvTudUeyK2WXAaIfmDgsyslYrRBeFIlsi54AYsFGUuhmvrQ==",
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "object-inspect": "^1.13.4",
        "side-channel-list": "^1.0.1",
        "side-channel-map": "^1.0.1",
        "side-channel-weakmap": "^1.0.2"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/side-channel-list": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/side-channel-list/-/side-channel-list-1.0.1.tgz",
      "integrity": "sha512-mjn/0bi/oUURjc5Xl7IaWi/OJJJumuoJFQJfDDyO46+hBWsfaVM65TBHq2eoZBhzl9EchxOijpkbRC8SVBQU0w==",
      "license": "MIT",
      "dependencies": {
        "es-errors": "^1.3.0",
        "object-inspect": "^1.13.4"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/side-channel-map": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/side-channel-map/-/side-channel-map-1.0.1.tgz",
      "integrity": "sha512-VCjCNfgMsby3tTdo02nbjtM/ewra6jPHmpThenkTYh8pG9ucZ/1P8So4u4FGBek/BjpOVsDCMoLA/iuBKIFXRA==",
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.5",
        "object-inspect": "^1.13.3"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/side-channel-weakmap": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/side-channel-weakmap/-/side-channel-weakmap-1.0.2.tgz",
      "integrity": "sha512-WPS/HvHQTYnHisLo9McqBHOJk2FkHO/tlpvldyrnem4aeQp4hai3gythswg6p01oSoTl58rcpiFAjF2br2Ak2A==",
      "license": "MIT",
      "dependencies": {
        "call-bound": "^1.0.2",
        "es-errors": "^1.3.0",
        "get-intrinsic": "^1.2.5",
        "object-inspect": "^1.13.3",
        "side-channel-map": "^1.0.1"
      },
      "engines": {
        "node": ">= 0.4"
      },
      "funding": {
        "url": "https://github.com/sponsors/ljharb"
      }
    },
    "node_modules/sift": {
      "version": "17.1.3",
      "resolved": "https://registry.npmjs.org/sift/-/sift-17.1.3.tgz",
      "integrity": "sha512-Rtlj66/b0ICeFzYTuNvX/EF1igRbbnGSvEyT79McoZa/DeGhMyC5pWKOEsZKnpkqtSeovd5FL/bjHWC3CIIvCQ==",
      "license": "MIT"
    },
    "node_modules/simple-update-notifier": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/simple-update-notifier/-/simple-update-notifier-2.0.0.tgz",
      "integrity": "sha512-a2B9Y0KlNXl9u/vsW6sTIu9vGEpfKu2wRV6l1H3XEas/0gUIzGzBoP/IouTcUQbm9JWZLH3COxyn03TYlFax6w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "semver": "^7.5.3"
      },
      "engines": {
        "node": ">=10"
      }
    },
    "node_modules/sparse-bitfield": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/sparse-bitfield/-/sparse-bitfield-3.0.3.tgz",
      "integrity": "sha512-kvzhi7vqKTfkh0PZU+2D2PIllw2ymqJKujUcyPMd9Y75Nv4nPbGJZXNhxsgdQab2BmlDct1YnfQCguEvHr7VsQ==",
      "license": "MIT",
      "dependencies": {
        "memory-pager": "^1.0.2"
      }
    },
    "node_modules/statuses": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/statuses/-/statuses-2.0.2.tgz",
      "integrity": "sha512-DvEy55V3DB7uknRo+4iOGT5fP1slR8wQohVdknigZPMpMstaKJQWhwiYBACJE3Ul2pTnATihhBYnRhZQHGBiRw==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/streamsearch": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/streamsearch/-/streamsearch-1.1.0.tgz",
      "integrity": "sha512-Mcc5wHehp9aXz1ax6bZUyY5afg9u2rv5cqQI3mRrYkGC8rW2hM02jWuwjtL++LS5qinSyhj2QfLyNsuc+VsExg==",
      "engines": {
        "node": ">=10.0.0"
      }
    },
    "node_modules/supports-color": {
      "version": "5.5.0",
      "resolved": "https://registry.npmjs.org/supports-color/-/supports-color-5.5.0.tgz",
      "integrity": "sha512-QjVjwdXIt408MIiAqCX4oUKsgU2EqAGzs2Ppkm4aQYbjm+ZEWEcW4SfFNTr4uMNZma0ey4f5lgLrkB0aX0QMow==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "has-flag": "^3.0.0"
      },
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/to-regex-range": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/to-regex-range/-/to-regex-range-5.0.1.tgz",
      "integrity": "sha512-65P7iz6X5yEr1cwcgvQxbbIw7Uk3gOy5dIdtZ4rDveLqhrdJP+Li/Hx6tyK0NEb+2GCyneCMJiGqrADCSNk8sQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-number": "^7.0.0"
      },
      "engines": {
        "node": ">=8.0"
      }
    },
    "node_modules/toidentifier": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/toidentifier/-/toidentifier-1.0.1.tgz",
      "integrity": "sha512-o5sSPKEkg/DIQNmH43V0/uerLrpzVedkUh8tGNvaeXpfpuwjKenlSox/2O/BTlZUtEe+JG7s5YhEz608PlAHRA==",
      "license": "MIT",
      "engines": {
        "node": ">=0.6"
      }
    },
    "node_modules/touch": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/touch/-/touch-3.1.1.tgz",
      "integrity": "sha512-r0eojU4bI8MnHr8c5bNo7lJDdI2qXlWWJk6a9EAFG7vbhTjElYhBVS3/miuE0uOuoLdb8Mc/rVfsmm6eo5o9GA==",
      "dev": true,
      "license": "ISC",
      "bin": {
        "nodetouch": "bin/nodetouch.js"
      }
    },
    "node_modules/tr46": {
      "version": "5.1.1",
      "resolved": "https://registry.npmjs.org/tr46/-/tr46-5.1.1.tgz",
      "integrity": "sha512-hdF5ZgjTqgAntKkklYw0R03MG2x/bSzTtkxmIRw/sTNV8YXsCJ1tfLAX23lhxhHJlEf3CRCOCGGWw3vI3GaSPw==",
      "license": "MIT",
      "dependencies": {
        "punycode": "^2.3.1"
      },
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/type-is": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/type-is/-/type-is-2.1.0.tgz",
      "integrity": "sha512-faYHw0anBbc/kWF3zFTEnxSFOAGUX9GFbOBthvDdLsIlEoWOFOtS0zgCiQYwIskL9iGXZL3kAXD8OoZ4GmMATA==",
      "license": "MIT",
      "dependencies": {
        "content-type": "^2.0.0",
        "media-typer": "^1.1.0",
        "mime-types": "^3.0.0"
      },
      "engines": {
        "node": ">= 18"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/undefsafe": {
      "version": "2.0.5",
      "resolved": "https://registry.npmjs.org/undefsafe/-/undefsafe-2.0.5.tgz",
      "integrity": "sha512-WxONCrssBM8TSPRqN5EmsjVrsv4A8X12J4ArBiiayv3DyyG3ZlIg6yysuuSYdZsVz3TKcTg2fd//Ujd4CHV1iA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/unpipe": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/unpipe/-/unpipe-1.0.0.tgz",
      "integrity": "sha512-pjy2bYhSsufwWlKwPc+l3cN7+wuJlK6uz0YdJEOlQDbl6jo/YlPi4mb8agUkVC8BF7V8NuzeyPNqRksA3hztKQ==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/validator": {
      "version": "13.15.35",
      "resolved": "https://registry.npmjs.org/validator/-/validator-13.15.35.tgz",
      "integrity": "sha512-TQ5pAGhd5whStmqWvYF4OjQROlmv9SMFVt37qoCBdqRffuuklWYQlCNnEs2ZaIBD1kZRNnikiZOS1eqgkar0iw==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.10"
      }
    },
    "node_modules/vary": {
      "version": "1.1.2",
      "resolved": "https://registry.npmjs.org/vary/-/vary-1.1.2.tgz",
      "integrity": "sha512-BNGbWLfd0eUPabhkXUVm0j8uuvREyTh5ovRa/dyow/BqAbZJyC+5fU+IzQOzmAKzYqYRAISoRhdQr3eIZ/PXqg==",
      "license": "MIT",
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/web-streams-polyfill": {
      "version": "3.3.3",
      "resolved": "https://registry.npmjs.org/web-streams-polyfill/-/web-streams-polyfill-3.3.3.tgz",
      "integrity": "sha512-d2JWLCivmZYTSIoge9MsgFCZrt571BikcWGYkjC1khllbTeDlGqZ2D8vD8E/lJa8WGWbb7Plm8/XJYV7IJHZZw==",
      "license": "MIT",
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/webidl-conversions": {
      "version": "7.0.0",
      "resolved": "https://registry.npmjs.org/webidl-conversions/-/webidl-conversions-7.0.0.tgz",
      "integrity": "sha512-VwddBukDzu71offAQR975unBIGqfKZpM+8ZX6ySk8nYhVoo5CYaZyzt3YBvYtRtO+aoGlqxPg/B87NGVZ/fu6g==",
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/whatwg-url": {
      "version": "14.2.0",
      "resolved": "https://registry.npmjs.org/whatwg-url/-/whatwg-url-14.2.0.tgz",
      "integrity": "sha512-De72GdQZzNTUBBChsXueQUnPKDkg/5A5zp7pFDuQAj5UFoENpiACU0wlCvzpAGnTkj++ihpKwKyYewn/XNUbKw==",
      "license": "MIT",
      "dependencies": {
        "tr46": "^5.1.0",
        "webidl-conversions": "^7.0.0"
      },
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/wrappy": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/wrappy/-/wrappy-1.0.2.tgz",
      "integrity": "sha512-l4Sp/DRseor9wL6EvV2+TuQn63dMkPjZ/sp9XkghTEbV9KlPS1xUsZ3u7/IQO4wxtcFB4bgpQPRcR3QCvezPcQ==",
      "license": "ISC"
    }
  }
}
````

## cooktech-backend/package.json

````json
{
  "name": "cooktech-backend",
  "version": "1.0.0",
  "private": true,
  "engines": { "node": ">=22" },
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "seed:admin": "node scripts/seedAdmin.js",
    "seed:categories": "node scripts/seedCategories.js",
    "seed:products": "node scripts/seedProducts.js"
  },
  "dependencies": {
    "bcryptjs": "^3.0.2", "cloudinary": "^2.7.0", "cors": "^2.8.5",
    "dotenv": "^17.2.0", "express": "^5.1.0", "express-rate-limit": "^8.0.0",
    "express-validator": "^7.2.1", "google-auth-library": "^10.0.0",
    "helmet": "^8.1.0", "jsonwebtoken": "^9.0.2", "mongoose": "^8.16.0",
    "morgan": "^1.10.0", "multer": "^2.1.1", "razorpay": "^2.9.6"
  },
  "devDependencies": { "nodemon": "^3.1.10" }
}
````

## cooktech-backend/scripts/generateTestSignature.js

````js
require('dotenv').config({ quiet: true });
const { sign } = require('../src/utils/signature');

const [orderId, paymentId] = process.argv.slice(2);
if (!/^order_[a-z0-9]+$/i.test(orderId || '') || !/^pay_[a-z0-9]+$/i.test(paymentId || '')) {
  console.error('Usage: node scripts/generateTestSignature.js order_ID pay_ID');
  process.exit(1);
}
if (!process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') || !process.env.RAZORPAY_KEY_SECRET) {
  console.error('Configure Razorpay Test Mode credentials first');
  process.exit(1);
}
console.log(sign(orderId + '|' + paymentId, process.env.RAZORPAY_KEY_SECRET));
````

## cooktech-backend/scripts/generateTestWebhook.js

````js
require('dotenv').config({ quiet: true });
const { sign } = require('../src/utils/signature');
const { readFileSync } = require('node:fs');

const path = process.argv[2];
if (!path || !process.env.RAZORPAY_WEBHOOK_SECRET || !process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')) {
  console.error('Set test credentials and use: node scripts/generateTestWebhook.js path/to/raw-event.json');
  process.exit(1);
}
console.log(sign(readFileSync(path), process.env.RAZORPAY_WEBHOOK_SECRET));
````

## cooktech-backend/scripts/runSeed.js

````js
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connect = require('../src/config/db');

module.exports = async function runSeed(seed) {
  try {
    if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI first');
    await connect();
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    await seed();
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};
````

## cooktech-backend/scripts/seedAdmin.js

````js
const bcrypt = require('bcryptjs');
const Admin = require('../src/models/Admin');
const runSeed = require('./runSeed');

runSeed(async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Set a valid ADMIN_EMAIL');
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error('ADMIN_PASSWORD needs at least 12 characters and at most 72 bytes');
  }
  const hash = await bcrypt.hash(password, 12);
  const now = new Date();
  await Admin.updateOne({ email }, { $setOnInsert: { email, password: hash, createdAt: now, updatedAt: now } },
    { upsert: true, timestamps: false });
  console.log('Admin account is ready:', email);
});
````

## cooktech-backend/scripts/seedCategories.js

````js
const Category = require('../src/models/Category');
const names = require('../data/categories.json');
const slugify = require('../src/utils/slugify');
const runSeed = require('./runSeed');

runSeed(async () => {
  for (const name of names) {
    const slug = slugify(name);
    const now = new Date();
    await Category.updateOne({ slug }, { $setOnInsert: { slug, name, isActive: true, createdAt: now, updatedAt: now } },
      { upsert: true, timestamps: false });
  }
  console.log('Catalog categories are ready');
});
````

## cooktech-backend/scripts/seedProducts.js

````js
const Category = require('../src/models/Category');
const Product = require('../src/models/Product');
const products = require('../data/sampleProducts.json');
const slugify = require('../src/utils/slugify');
const { lockCategory, transaction } = require('../src/utils/categoryLink');
const runSeed = require('./runSeed');

runSeed(async () => {
  for (const { category, ...sample } of products) {
    if (await Product.exists({ itemCode: sample.itemCode })) continue;
    await transaction(async session => {
      const match = await Category.findOne({ slug: category }).session(session);
      if (!match) throw new Error('Run npm run seed:categories first');
      await lockCategory(match.id, session);
      const now = new Date();
      // TODO: replace the catalog's zero-price placeholder with an approved price in the admin panel.
      await Product.updateOne({ itemCode: sample.itemCode }, { $setOnInsert: {
        ...sample, category: match.id, slug: slugify(sample.name + '-' + sample.itemCode),
        stock: 0, isActive: false, createdAt: now, updatedAt: now
      } }, { upsert: true, session, timestamps: false });
    });
  }
  console.log('Sample products are ready. Set price and stock before enabling.');
});
````

## cooktech-backend/src/app.js

````js
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { rateLimit } = require('express-rate-limit');
const payments = require('./routes/paymentRoutes');
const errorHandler = require('./middleware/errorHandler');
const { fail, send } = require('./utils/http');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS || 0));
const origins = (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map(value => value.trim());

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || origins.includes(origin)) return callback(null, true);
    callback(Object.assign(new Error('Origin is not allowed'), { status: 403 }));
  }
}));
app.use(morgan(':method :status :response-time ms'));
app.post('/api/payments/webhook', payments.webhook);
app.use(rateLimit({ windowMs: 60 * 1000, limit: 180,
  message: { success: false, message: 'Too many requests. Try again shortly.' } }));
app.use(express.json({ limit: '128kb' }));

app.get('/api/health', (req, res) => send(res, { status: 'ok' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments', payments.router);
app.use('/api/admin', require('./routes/adminRoutes'));
app.use(() => fail(404, 'Endpoint not found'));
app.use(errorHandler);

module.exports = app;
````

## cooktech-backend/src/config/cloudinary.js

````js
const { v2: cloudinary } = require('cloudinary');

module.exports = function getCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  return cloudinary;
};
````

## cooktech-backend/src/config/db.js

````js
const mongoose = require('mongoose');
module.exports = () => mongoose.connect(process.env.MONGO_URI);
````

## cooktech-backend/src/config/razorpay.js

````js
const Razorpay = require('razorpay');

module.exports = function getRazorpay() {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
};
````

## cooktech-backend/src/controllers/adminController.js

````js
const { isObjectIdOrHexString } = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { fail, send, regex, pagination } = require('../utils/http');

const paid = { 'payment.status': 'paid' };

exports.orders = async (req, res) => {
  const { paymentStatus = 'paid', orderStatus, from, to, search, fulfillmentMethod } = req.query;
  const filter = paymentStatus === 'all' ? {} : { 'payment.status': paymentStatus };
  if (orderStatus) filter.orderStatus = orderStatus;
  if (fulfillmentMethod) {
    filter.fulfillmentMethod = fulfillmentMethod === 'delivery' ? { $in: ['delivery', null] } : fulfillmentMethod;
  }
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      if (to.length === 10) {
        end.setUTCDate(end.getUTCDate() + 1);
        filter.createdAt.$lt = end;
      } else filter.createdAt.$lte = end;
    }
  }
  if (search) filter.$or = ['orderNumber', 'customer.name', 'customer.phone'].map(field => ({ [field]: regex(search) }));
  const { page, limit, skip } = pagination(req.query);
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit), Order.countDocuments(filter)
  ]);
  send(res, { orders, total, page, limit });
};

exports.order = async (req, res) => {
  const order = await Order.findById(req.params.id).select('+payment.razorpaySignature');
  if (!order) fail(404, 'Order not found');
  send(res, order);
};

exports.status = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) fail(404, 'Order not found');
  const { orderStatus, courierName, trackingNumber } = req.body;
  const pickup = order.fulfillmentMethod === 'pickup';
  if ((pickup && (['shipped', 'delivered'].includes(orderStatus) || courierName || trackingNumber)) ||
      (!pickup && orderStatus === 'picked_up')) fail(400, 'Status or shipping details do not match fulfillment method');
  if (order.payment.status !== 'paid' && !['placed', 'cancelled'].includes(orderStatus)) fail(409, 'Order payment is pending or failed');
  if (order.inventoryIssue && !['placed', 'cancelled'].includes(orderStatus)) fail(409, 'Order requires inventory reconciliation');
  order.orderStatus = orderStatus;
  if (courierName !== undefined) order.shipping.courierName = courierName;
  if (trackingNumber !== undefined) order.shipping.trackingNumber = trackingNumber;
  if (orderStatus === 'shipped') order.shipping.shippedAt ||= new Date();
  if (orderStatus === 'delivered') order.shipping.deliveredAt ||= new Date();
  if (orderStatus === 'picked_up') order.shipping.pickedUpAt ||= new Date();
  await order.save();
  send(res, order);
};

exports.summary = async (req, res) => {
  const [sales, pendingPaymentOrders, customers, totalProducts, lowStockProducts] = await Promise.all([
    Order.aggregate([{ $match: paid }, { $group: { _id: null, totalSales: { $sum: '$totalAmount' }, totalPaidOrders: { $sum: 1 } } }]),
    Order.countDocuments({ 'payment.status': 'pending' }),
    Order.aggregate([{ $match: paid }, { $group: { _id: { $toLower: '$customer.email' } } }, { $count: 'total' }]),
    Product.countDocuments(), Product.countDocuments({ isActive: true, stock: { $lte: 5 } })
  ]);
  send(res, { totalSales: Number((sales[0]?.totalSales || 0).toFixed(2)), totalPaidOrders: sales[0]?.totalPaidOrders || 0,
    pendingPaymentOrders, totalCustomers: customers[0]?.total || 0, totalProducts, lowStockProducts });
};

exports.sales = async (req, res) => {
  const range = req.query.range || '30d';
  const monthly = range === '12m';
  const indiaOffset = 19800000;
  const since = new Date(Date.now() + indiaOffset);
  since.setUTCHours(0, 0, 0, 0);
  if (monthly) { since.setUTCDate(1); since.setUTCMonth(since.getUTCMonth() - 11); }
  else since.setUTCDate(since.getUTCDate() - Number.parseInt(range, 10) + 1);
  const rows = await Order.aggregate([
    { $match: { ...paid, 'payment.paidAt': { $gte: new Date(since.getTime() - indiaOffset) } } },
    { $group: { _id: { $dateToString: {
      date: '$payment.paidAt', format: monthly ? '%Y-%m' : '%Y-%m-%d', timezone: 'Asia/Kolkata'
    } }, sales: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
    { $project: { _id: 0, period: '$_id', sales: { $round: ['$sales', 2] }, orders: 1 } },
    { $sort: { period: 1 } }
  ]);
  send(res, rows);
};

exports.topProducts = async (req, res) => {
  const rows = await Order.aggregate([
    { $match: paid }, { $unwind: '$items' }, { $sort: { createdAt: -1 } },
    { $group: { _id: '$items.product', name: { $first: '$items.name' }, itemCode: { $first: '$items.itemCode' },
      qty: { $sum: '$items.qty' }, revenue: { $sum: '$items.lineTotal' } } },
    { $sort: { qty: -1, revenue: -1, _id: 1 } }, { $limit: 10 },
    { $project: { _id: 0, productId: '$_id', name: 1, itemCode: 1, qty: 1, revenue: { $round: ['$revenue', 2] } } }
  ]);
  send(res, rows);
};

exports.customers = async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const search = req.query.search;
  const [result] = await Order.aggregate([
    { $match: paid }, { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: { $toLower: '$customer.email' }, name: { $first: '$customer.name' },
      phone: { $first: '$customer.phone' }, lastOrderDate: { $first: '$createdAt' },
      totalOrders: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' },
      userIds: { $addToSet: { $ifNull: ['$user', null] } } } },
    { $project: { _id: 0, email: '$_id', name: 1, phone: 1, lastOrderDate: 1, totalOrders: 1,
      totalSpent: { $round: ['$totalSpent', 2] }, registered: { $gt: [{ $size: { $setDifference: ['$userIds', [null]] } }, 0] } } },
    ...(search ? [{ $match: { $or: ['name', 'phone', 'email'].map(field => ({ [field]: regex(search) })) } }] : []),
    { $sort: { lastOrderDate: -1, email: 1 } },
    { $facet: { customers: [{ $skip: skip }, { $limit: limit }], count: [{ $count: 'total' }] } }
  ]);
  send(res, { customers: result.customers, total: result.count[0]?.total || 0, page, limit });
};

exports.customerOrders = async (req, res) => {
  const value = req.params.emailOrId.toLowerCase();
  let filter = { 'customer.email': value };
  if (isObjectIdOrHexString(value)) {
    const emails = await Order.distinct('customer.email', { user: value });
    filter = { $or: [{ user: value }, { 'customer.email': { $in: emails } }] };
  }
  const { page, limit, skip } = pagination(req.query);
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit), Order.countDocuments(filter)
  ]);
  send(res, { orders, total, page, limit });
};
````

## cooktech-backend/src/controllers/authController.js

````js
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const Admin = require('../models/Admin');
const User = require('../models/User');
const token = require('../utils/generateToken');
const { fail, send } = require('../utils/http');

const google = new OAuth2Client();

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email }).select('+password');
  if (!admin || !(await bcrypt.compare(password, admin.password))) fail(401, 'Invalid email or password');
  send(res, { token: token(admin.id, 'admin'), admin: { id: admin.id, email: admin.email } });
};

exports.google = async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) fail(503, 'Google Sign-In is unavailable');
  let profile;
  try {
    const ticket = await google.verifyIdToken({ idToken: req.body.idToken, audience: process.env.GOOGLE_CLIENT_ID });
    profile = ticket.getPayload();
  } catch { fail(401, 'Invalid Google ID token'); }
  if (!profile?.sub || !profile.email || !profile.email_verified) fail(401, 'A verified Google email is required');
  const user = await User.findOneAndUpdate({ googleId: profile.sub }, {
    name: profile.name || '', email: profile.email, avatar: profile.picture || ''
  }, { upsert: true, new: true, runValidators: true });
  send(res, { token: token(user.id, 'user'), user });
};

exports.me = (req, res) => {
  if (!req.user) fail(401, 'Sign in first');
  send(res, req.user);
};
````

## cooktech-backend/src/controllers/cartController.js

````js
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { fail, send } = require('../utils/http');
const { owner, guestId, cartView, getOrCreate } = require('../utils/cart');

exports.get = async (req, res) => send(res, await cartView(await Cart.findOne(owner(req))));

async function change(req, res, adding) {
  const { productId, qty } = req.body;
  const product = await Product.findById(productId);
  if (!product?.isActive || product.price <= 0) fail(404, 'Product is unavailable');
  const cart = await getOrCreate(owner(req));
  const item = cart.items.find(row => row.product.equals(productId));
  if (!adding && !item) fail(404, 'Product is missing from the cart');
  const total = adding ? (item?.qty || 0) + qty : qty;
  if (total > product.stock) fail(409, 'Requested quantity exceeds stock');
  if (item) item.qty = total;
  else cart.items.push({ product: productId, qty });
  await cart.save();
  send(res, await cartView(cart));
}

exports.add = (req, res) => change(req, res, true);
exports.update = (req, res) => change(req, res, false);
exports.remove = async (req, res) => {
  const cart = await Cart.findOneAndUpdate(owner(req), {
    $pull: { items: { product: req.params.productId } }, $inc: { __v: 1 }
  }, { new: true });
  send(res, await cartView(cart));
};
exports.clear = async (req, res) => {
  await Cart.updateOne(owner(req), { $set: { items: [] }, $inc: { __v: 1 } });
  send(res, await cartView(null));
};

exports.merge = async (req, res) => {
  if (!req.user) fail(401, 'Sign in to merge your cart');
  const guestFilter = { guestId: guestId(req, true) };
  const userCart = await getOrCreate(owner(req));
  const merged = await mongoose.connection.transaction(async session => {
    const cart = await Cart.findById(userCart.id).session(session);
    const guest = await Cart.findOne(guestFilter).session(session);
    if (!guest) return cart;
    const products = await Product.find({ _id: { $in: guest.items.map(item => item.product) }, isActive: true, price: { $gt: 0 } }).session(session);
    const byId = new Map(products.map(product => [product.id, product]));
    for (const item of guest.items) {
      const product = byId.get(String(item.product));
      if (!product?.stock) continue;
      const existing = cart.items.find(row => row.product.equals(item.product));
      const qty = Math.min(product.stock, (existing?.qty || 0) + item.qty);
      if (existing) existing.qty = qty;
      else cart.items.push({ product: item.product, qty });
    }
    await cart.save({ session });
    await guest.deleteOne({ session });
    return cart;
  });
  merged.$session(null);
  send(res, await cartView(merged));
};
````

## cooktech-backend/src/controllers/categoryController.js

````js
const { matchedData } = require('express-validator');
const Category = require('../models/Category');
const Product = require('../models/Product');
const slugify = require('../utils/slugify');
const { lockCategory, transaction } = require('../utils/categoryLink');
const { upload, remove } = require('../utils/cloudinaryUpload');
const { fail, send } = require('../utils/http');

exports.list = async (req, res) => send(res, await Category.find({ isActive: true }).sort('name'));
exports.adminList = async (req, res) => send(res, await Category.find().sort('name'));

exports.get = async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, isActive: true });
  if (!category) fail(404, 'Category not found');
  send(res, category);
};

async function save(req, res, category, status) {
  const data = matchedData(req, { locations: ['body'] });
  if (data.name && (category.isNew || !category.slug)) {
    data.slug = slugify(data.name);
    if (!data.slug) fail(400, 'Name must contain an English letter or digit');
  }
  const oldImage = category.image?.public_id ? { public_id: category.image.public_id } : null;
  let uploaded;
  try {
    if (req.file) {
      uploaded = await upload(req.file, 'cooktech/categories');
      data.image = uploaded;
    }
    category.set(data);
    await category.save();
  } catch (error) {
    if (uploaded) await remove([uploaded]);
    throw error;
  }
  if (uploaded && oldImage) await remove([oldImage]);
  send(res, category, status);
}

exports.create = (req, res) => save(req, res, new Category(), 201);
exports.update = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) fail(404, 'Category not found');
  await save(req, res, category, 200);
};

exports.delete = async (req, res) => {
  const category = await transaction(async session => {
    const id = req.params.id;
    await lockCategory(id, session);
    if (await Product.exists({ category: id }).session(session)) fail(409, 'Move or delete this category’s products first');
    return Category.findByIdAndDelete(id, { session });
  });
  if (category.image?.public_id) await remove([category.image]);
  send(res, { id: category.id });
};
````

## cooktech-backend/src/controllers/orderController.js

````js
const { randomBytes } = require('node:crypto');
const { matchedData } = require('express-validator');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const getRazorpay = require('../config/razorpay');
const { owner } = require('../utils/cart');
const { fail, send } = require('../utils/http');

exports.checkout = async (req, res) => {
  const { customer: input, items, fulfillmentMethod = 'delivery' } = matchedData(req, { locations: ['body'] });
  const { name, email, phone, gstNumber } = input;
  const customer = { name, email, phone, gstNumber };
  if (fulfillmentMethod === 'delivery') {
    const { line1, line2, city, state, pincode } = input.address;
    customer.address = { line1, line2, city, state, pincode };
  }
  const cartOwner = owner(req, false);
  const cart = cartOwner ? await Cart.findOne(cartOwner) : null;
  const rows = items || cart?.items.map(item => ({ productId: String(item.product), qty: item.qty }));
  if (!rows?.length || rows.length > 100) fail(400, 'Provide 1 to 100 checkout items');
  const quantities = new Map();
  for (const { productId, qty } of rows) {
    const id = productId.toLowerCase();
    quantities.set(id, (quantities.get(id) || 0) + qty);
  }

  const products = await Product.find({ _id: { $in: [...quantities.keys()] }, isActive: true });
  const byId = new Map(products.map(product => [product.id, product]));
  let subtotalPaise = 0;
  const snapshots = [];
  for (const [id, qty] of quantities) {
    const product = byId.get(id);
    if (!product || product.price <= 0) fail(409, 'A product is unavailable');
    if (product.stock < qty) fail(409, 'Insufficient stock for ' + product.name);
    const linePaise = Math.round(product.price * 100) * qty;
    subtotalPaise += linePaise;
    snapshots.push({
      product: product.id, name: product.name, itemCode: product.itemCode,
      image: product.images[0]?.url, price: product.price, qty, lineTotal: linePaise / 100
    });
  }

  const configuredCharge = Number(process.env.SHIPPING_CHARGE || 0);
  const shippingPaise = fulfillmentMethod === 'pickup' ? 0 : Math.round(configuredCharge * 100);
  const amount = subtotalPaise + shippingPaise;
  if (!Number.isSafeInteger(amount) || amount < 100 || shippingPaise < 0) fail(400, 'Invalid checkout amount');
  const orderNumber = 'CT-' + new Date().getUTCFullYear() + '-' + randomBytes(6).toString('hex').toUpperCase();
  const order = await Order.create({
    orderNumber, user: req.user?.id, cart: cart?.id, isGuest: !req.user, customer,
    items: snapshots, subtotal: subtotalPaise / 100, shippingCharge: shippingPaise / 100,
    totalAmount: amount / 100, fulfillmentMethod
  });

  let razorpayOrder;
  try {
    razorpayOrder = await getRazorpay().orders.create({ amount, currency: 'INR', receipt: orderNumber });
  } catch (error) {
    await Order.updateOne({ _id: order.id }, { $set: { 'payment.status': 'failed' } });
    fail(502, 'Payment provider could not start checkout');
  }
  order.payment.razorpayOrderId = razorpayOrder.id;
  await order.save();
  send(res, {
    orderId: order.id, orderNumber, razorpayOrderId: razorpayOrder.id, amount,
    currency: 'INR', razorpayKeyId: process.env.RAZORPAY_KEY_ID, fulfillmentMethod,
    subtotal: order.subtotal, shippingCharge: order.shippingCharge, totalAmount: order.totalAmount
  }, 201);
};
````

## cooktech-backend/src/controllers/paymentController.js

````js
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const getRazorpay = require('../config/razorpay');
const { matches } = require('../utils/signature');
const { fail, send } = require('../utils/http');

function paymentDetailsMatch(order, payment) {
  return payment.order_id === order.payment.razorpayOrderId &&
    payment.currency === 'INR' && Number(payment.amount) === Math.round(order.totalAmount * 100);
}

async function settle(orderId, payment, signature) {
  return mongoose.connection.transaction(async session => {
    const order = await Order.findById(orderId).session(session);
    if (!order || !paymentDetailsMatch(order, payment) || payment.status !== 'captured') fail(400, 'Payment details do not match the order');
    if (order.payment.status === 'paid') {
      if (order.payment.razorpayPaymentId !== payment.id) fail(409, 'Another payment is already recorded');
      return order;
    }
    const products = await Product.find({ _id: { $in: order.items.map(item => item.product) } }).session(session);
    const byId = new Map(products.map(product => [product.id, product]));
    order.inventoryIssue = order.items.some(item => (byId.get(String(item.product))?.stock ?? -1) < item.qty);
    // Record captured funds even when staff must resolve an inventory shortfall.
    if (!order.inventoryIssue) {
      for (const item of order.items) {
        const product = byId.get(String(item.product));
        product.stock -= item.qty;
        await product.save();
      }
    }
    order.payment.status = 'paid';
    order.payment.razorpayPaymentId = payment.id;
    if (signature) order.payment.razorpaySignature = signature;
    order.payment.paidAt = new Date();
    await order.save();

    const cart = order.cart ? await Cart.findById(order.cart).session(session) : null;
    if (cart) {
      const purchased = new Map(order.items.map(item => [String(item.product), item.qty]));
      for (const item of cart.items) item.qty -= purchased.get(String(item.product)) || 0;
      cart.items = cart.items.filter(item => item.qty > 0);
      await cart.save();
    }
    return order;
  });
}

exports.verify = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await Order.findOne({ 'payment.razorpayOrderId': razorpay_order_id });
  if (!order) fail(404, 'Order not found');
  const message = order.payment.razorpayOrderId + '|' + razorpay_payment_id;
  if (!process.env.RAZORPAY_KEY_SECRET) fail(503, 'Payment verification unavailable');
  if (!matches(message, razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) {
    await Order.updateOne({ _id: order.id, 'payment.status': 'pending' }, { $set: { 'payment.status': 'failed' }, $inc: { __v: 1 } });
    fail(400, 'Invalid payment signature');
  }
  if (order.payment.status === 'paid' && order.payment.razorpayPaymentId === razorpay_payment_id) {
    await Order.updateOne({ _id: order.id, 'payment.razorpaySignature': { $exists: false } },
      { $set: { 'payment.razorpaySignature': razorpay_signature }, $inc: { __v: 1 } });
    return send(res, { orderId: order.id, paymentStatus: 'paid' });
  }

  let payment;
  try { payment = await getRazorpay().payments.fetch(razorpay_payment_id); }
  catch (error) {
    if (error.statusCode === 400 || error.statusCode === 404) fail(400, 'Razorpay payment not found');
    fail(502, 'Could not check payment with Razorpay');
  }
  if (payment?.id !== razorpay_payment_id || !paymentDetailsMatch(order, payment)) fail(400, 'Payment details do not match the order');
  if (payment.status !== 'captured') fail(409, 'Payment has not been captured yet');
  const paid = await settle(order.id, payment, razorpay_signature);
  send(res, { orderId: paid.id, paymentStatus: paid.payment.status });
};

exports.webhook = async (req, res) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) fail(503, 'Webhook unavailable');
  if (!Buffer.isBuffer(req.body) || !matches(req.body, req.get('x-razorpay-signature'), process.env.RAZORPAY_WEBHOOK_SECRET)) {
    fail(400, 'Invalid webhook signature');
  }
  let event;
  try { event = JSON.parse(req.body.toString('utf8')); }
  catch { fail(400, 'Invalid webhook JSON'); }
  if (!['payment.captured', 'payment.failed'].includes(event?.event)) return send(res, { received: true });
  const payment = event.payload?.payment?.entity;
  if (typeof payment?.id !== 'string' || typeof payment.order_id !== 'string') fail(400, 'Missing webhook payment');
  const order = await Order.findOne({ 'payment.razorpayOrderId': payment.order_id });
  if (!order) return send(res, { received: true });
  if (!paymentDetailsMatch(order, payment)) fail(400, 'Payment details do not match the order');
  if (event.event === 'payment.captured') await settle(order.id, payment);
  else await Order.updateOne({ _id: order.id, 'payment.status': 'pending' },
    { $set: { 'payment.status': 'failed' }, $inc: { __v: 1 } });
  send(res, { received: true });
};
````

## cooktech-backend/src/controllers/productController.js

````js
const { isObjectIdOrHexString } = require('mongoose');
const { matchedData } = require('express-validator');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { lockCategory, transaction } = require('../utils/categoryLink');
const { upload, remove } = require('../utils/cloudinaryUpload');
const slugify = require('../utils/slugify');
const { fail, send, regex, pagination } = require('../utils/http');

const sorts = { newest: { createdAt: -1 }, price_asc: { price: 1 }, price_desc: { price: -1 }, name: { name: 1 } };

async function list(req, res, admin) {
  const { category, search, minPrice, maxPrice, sort } = req.query;
  const { page, limit, skip } = pagination(req.query);
  const filter = admin ? {} : { isActive: true };
  if (category) {
    const match = await Category.findOne(isObjectIdOrHexString(category) ? { _id: category } : { slug: category });
    filter.category = match ? match.id : null;
  }
  if (search) filter.$or = ['name', 'itemCode', 'description'].map(field => ({ [field]: regex(search) }));
  if (minPrice !== undefined || maxPrice !== undefined) {
    if (minPrice !== undefined && maxPrice !== undefined && Number(minPrice) > Number(maxPrice)) fail(400, 'minPrice exceeds maxPrice');
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
  }
  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort({ ...sorts[sort || 'newest'], _id: 1 }).skip(skip).limit(limit),
    Product.countDocuments(filter)
  ]);
  send(res, { products, total, page, limit });
}

exports.list = (req, res) => list(req, res, false);
exports.adminList = (req, res) => list(req, res, true);

exports.get = async (req, res) => {
  const value = req.params.idOrSlug;
  const filter = isObjectIdOrHexString(value) ? { $or: [{ _id: value }, { slug: value }] } : { slug: value };
  const product = await Product.findOne({ ...filter, isActive: true }).populate('category', 'name slug');
  if (!product) fail(404, 'Product not found');
  send(res, product);
};

async function save(req, res, product, status) {
  const { removeImages = [], ...data } = matchedData(req, { locations: ['body'] });
  if (product.isNew || !product.slug) {
    data.slug = slugify((data.name || product.name) + '-' + (data.itemCode || product.itemCode));
    if (!data.slug) fail(400, 'Name or item code must contain an English letter or digit');
  }

  const removed = product.images.filter(image => removeImages.includes(image.public_id));
  const kept = product.images.filter(image => !removeImages.includes(image.public_id));
  const files = req.files || [];
  if (kept.length + files.length > 5) fail(400, 'A product can have at most five images');

  const uploaded = [];
  try {
    for (const file of files) uploaded.push(await upload(file, 'cooktech/products'));
    await transaction(async session => {
      await lockCategory(data.category || product.category, session);
      product.set(data);
      product.images = [...kept, ...uploaded];
      await product.save({ session });
    });
  } catch (error) {
    await remove(uploaded);
    throw error;
  }
  await remove(removed);
  send(res, product, status);
}

exports.create = (req, res) => save(req, res, new Product(), 201);
exports.update = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) fail(404, 'Product not found');
  await save(req, res, product, 200);
};
exports.delete = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) fail(404, 'Product not found');
  await remove(product.images);
  send(res, { id: product.id });
};
````

## cooktech-backend/src/middleware/adminAuth.js

````js
module.exports = require('./authenticate')(require('../models/Admin'), 'admin');
````

## cooktech-backend/src/middleware/authenticate.js

````js
const jwt = require('jsonwebtoken');
const { isObjectIdOrHexString } = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');
const { fail } = require('../utils/http');

module.exports = (Model, role, optional = false) => asyncHandler(async (req, res, next) => {
  const header = req.get('authorization');
  if (!header && optional) return next();
  const token = /^Bearer (\S+)$/i.exec(header || '')?.[1];
  let claims;
  try { claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }); }
  catch { fail(401, 'Invalid or expired session'); }
  if (claims.role !== role || !isObjectIdOrHexString(claims.sub)) fail(403, 'Access denied');
  const account = await Model.findById(claims.sub);
  if (!account) fail(401, 'Account no longer exists');
  req[role] = account;
  next();
});
````

## cooktech-backend/src/middleware/errorHandler.js

````js
module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = error.message;
  if (error.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  if (error.name === 'ValidationError' || error.name === 'MulterError') status = 400;
  if (error.name === 'VersionError') { status = 409; message = 'Data changed. Reload and try again.'; }
  if (error.code === 11000) { status = 409; message = 'This value already exists: ' + Object.keys(error.keyPattern || {}).join(', '); }
  if (status >= 500) {
    console.error(error.name, error.code || '', error.cause?.message || error.message);
    if (status === 500) message = 'Internal server error';
  }
  res.status(status).json({ success: false, message });
};
````

## cooktech-backend/src/middleware/optionalUserAuth.js

````js
module.exports = require('./authenticate')(require('../models/User'), 'user', true);
````

## cooktech-backend/src/middleware/upload.js

````js
const multer = require('multer');
const { fail } = require('../utils/http');

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 25, fieldSize: 65536 },
  fileFilter(req, file, callback) {
    if (/\.(jpe?g|png|webp)$/i.test(file.originalname) && /^image\/(jpe?g|png|webp)$/.test(file.mimetype)) {
      return callback(null, true);
    }
    callback(Object.assign(new Error('Only JPG, PNG and WebP images are allowed'), { status: 400 }));
  }
});

function checkImages(req, res, next) {
  for (const file of req.files || (req.file ? [req.file] : [])) {
    const bytes = file.buffer;
    const jpeg = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    if (!jpeg && !png && !webp) fail(400, 'Invalid image file');
  }
  next();
}

module.exports = { products: [uploader.array('images', 5), checkImages], category: [uploader.single('image'), checkImages] };
````

## cooktech-backend/src/middleware/validate.js

````js
const { validationResult } = require('express-validator');
module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  next(Object.assign(new Error(errors.array().map(error => error.msg).join('; ')), { status: 400 }));
};
````

## cooktech-backend/src/models/Admin.js

````js
const { Schema, model } = require('mongoose');
module.exports = model('Admin', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false }
}, { timestamps: true }));
````

## cooktech-backend/src/models/Cart.js

````js
const { Schema, model } = require('mongoose');

const item = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  qty: { type: Number, required: true, min: 1, validate: Number.isInteger }
}, { _id: false });

module.exports = model('Cart', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
  guestId: { type: String, unique: true, sparse: true },
  items: [item]
}, { timestamps: true, optimisticConcurrency: true }));
````

## cooktech-backend/src/models/Category.js

````js
const { Schema, model } = require('mongoose');
module.exports = model('Category', new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  description: String,
  image: { url: String, public_id: String },
  isActive: { type: Boolean, default: true }
}, { timestamps: true, optimisticConcurrency: true }));
````

## cooktech-backend/src/models/Order.js

````js
const { Schema, model } = require('mongoose');

const item = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  name: String,
  itemCode: String,
  image: String,
  price: Number,
  qty: Number,
  lineTotal: Number
}, { _id: false });

const schema = new Schema({
  orderNumber: { type: String, required: true, unique: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  cart: { type: Schema.Types.ObjectId, ref: 'Cart' },
  isGuest: { type: Boolean, required: true },
  customer: {
    name: String, phone: String, email: String, gstNumber: String,
    address: { line1: String, line2: String, city: String, state: String, pincode: String }
  },
  items: [item],
  subtotal: Number,
  shippingCharge: Number,
  totalAmount: Number,
  fulfillmentMethod: { type: String, enum: ['delivery', 'pickup'], default: 'delivery' },
  payment: {
    method: { type: String, default: 'razorpay' },
    razorpayOrderId: { type: String, unique: true, sparse: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    razorpaySignature: { type: String, select: false },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    paidAt: Date
  },
  inventoryIssue: { type: Boolean, default: false },
  orderStatus: {
    type: String,
    enum: ['placed', 'packed', 'shipped', 'delivered', 'cancelled', 'picked_up'],
    default: 'placed'
  },
  shipping: { courierName: String, trackingNumber: String, shippedAt: Date, deliveredAt: Date, pickedUpAt: Date }
}, { timestamps: true, optimisticConcurrency: true });

schema.index({ 'payment.status': 1, createdAt: -1 });
schema.index({ 'customer.email': 1, 'payment.status': 1 });
module.exports = model('Order', schema);
````

## cooktech-backend/src/models/Product.js

````js
const { Schema, model } = require('mongoose');

const imageSchema = new Schema({ url: String, public_id: String }, { _id: false });
const specificationSchema = new Schema({
  key: { type: String, required: true },
  value: { type: String, required: true }
}, { _id: false });

module.exports = model('Product', new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  itemCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  description: { type: String, required: true },
  dimensions: String,
  material: String,
  capacity: String,
  power: String,
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
  specifications: [specificationSchema],
  images: { type: [imageSchema], validate: images => images.length <= 5 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true, optimisticConcurrency: true }));
````

## cooktech-backend/src/models/User.js

````js
const { Schema, model } = require('mongoose');
module.exports = model('User', new Schema({
  googleId: { type: String, required: true, unique: true },
  name: String,
  email: { type: String, required: true, lowercase: true, index: true },
  avatar: String
}, { timestamps: true }));
````

## cooktech-backend/src/routes/adminRoutes.js

````js
const router = require('express').Router();
const { body, param, query } = require('express-validator');
const controller = require('../controllers/adminController');
const product = require('../controllers/productController');
const category = require('../controllers/categoryController');
const admin = require('../middleware/adminAuth');
const validate = require('../middleware/validate');
const run = require('../utils/asyncHandler');
const { id, page, search, productQuery, orderStatuses } = require('./fields');

router.use(admin);
router.get('/products', productQuery, validate, run(product.adminList));
router.get('/categories', run(category.adminList));
router.get('/orders', [
  ...page, search,
  query('paymentStatus').optional().isIn(['paid', 'pending', 'failed', 'all']),
  query('orderStatus').optional().isIn(orderStatuses),
  query('fulfillmentMethod').optional().isIn(['delivery', 'pickup']),
  query('from').optional().isString().bail().isISO8601({ strict: true }),
  query('to').optional().isString().bail().isISO8601({ strict: true })
], validate, run(controller.orders));
router.get('/orders/:id', id(), validate, run(controller.order));
router.put('/orders/:id/status', [
  id(), body('orderStatus').isString().bail().isIn(orderStatuses),
  ...['courierName', 'trackingNumber'].map(field => body(field).optional().isString().bail().trim().isLength({ max: 150 }))
], validate, run(controller.status));
router.get('/stats/summary', run(controller.summary));
router.get('/stats/sales', query('range').optional().isIn(['7d', '30d', '12m']), validate, run(controller.sales));
router.get('/stats/top-products', run(controller.topProducts));
router.get('/customers', [...page, search], validate, run(controller.customers));
router.get('/customers/:emailOrId/orders', [...page, param('emailOrId').isLength({ min: 1, max: 250 })],
  validate, run(controller.customerOrders));

module.exports = router;
````

## cooktech-backend/src/routes/authRoutes.js

````js
const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const { body } = require('express-validator');
const controller = require('../controllers/authController');
const userAuth = require('../middleware/optionalUserAuth');
const validate = require('../middleware/validate');
const run = require('../utils/asyncHandler');
const { string } = require('./fields');

const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20,
  message: { success: false, message: 'Too many login attempts. Try again later.' } });

router.post('/admin/login', loginLimit, [
  body('email').isString().bail().trim().isEmail().bail().customSanitizer(value => value.toLowerCase()),
  body('password').isString().bail().custom(value => Buffer.byteLength(value) > 0 && Buffer.byteLength(value) <= 72)
    .withMessage('Password must contain 1 to 72 bytes')
], validate, run(controller.login));
router.post('/google', loginLimit, string('idToken', 10000), validate, run(controller.google));
router.get('/me', userAuth, run(controller.me));

module.exports = router;
````

## cooktech-backend/src/routes/cartRoutes.js

````js
const router = require('express').Router();
const controller = require('../controllers/cartController');
const user = require('../middleware/optionalUserAuth');
const validate = require('../middleware/validate');
const run = require('../utils/asyncHandler');
const { id, cartItem } = require('./fields');

router.use(user);
router.get('/', run(controller.get));
router.post('/add', cartItem, validate, run(controller.add));
router.put('/update', cartItem, validate, run(controller.update));
router.delete('/remove/:productId', id('productId'), validate, run(controller.remove));
router.delete('/clear', run(controller.clear));
router.post('/merge', run(controller.merge));

module.exports = router;
````

## cooktech-backend/src/routes/categoryRoutes.js

````js
const router = require('express').Router();
const controller = require('../controllers/categoryController');
const admin = require('../middleware/adminAuth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload').category;
const run = require('../utils/asyncHandler');
const { id, categoryFields } = require('./fields');

router.get('/', run(controller.list));
router.get('/:id', id(), validate, run(controller.get));
router.post('/', admin, upload, categoryFields(true), validate, run(controller.create));
router.put('/:id', admin, id(), validate, upload, categoryFields(false), validate, run(controller.update));
router.delete('/:id', admin, id(), validate, run(controller.delete));

module.exports = router;
````

## cooktech-backend/src/routes/fields.js

````js
const { body, param, query } = require('express-validator');
const { fail } = require('../utils/http');

const string = (field, max) => body(field).isString().withMessage(field + ' must be text').bail()
  .trim().isLength({ min: 1, max }).withMessage(field + ' must contain 1 to ' + max + ' characters');
const id = (field = 'id') => param(field).isMongoId().withMessage(field + ' must be a MongoDB ID');
const page = [
  query('page').optional().isInt({ min: 1, max: 1000000 }).withMessage('Invalid page'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be 1 to 100')
];
const search = query('search').optional().isString().bail().trim().isLength({ max: 120 });

function array(value, field) {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); }
    catch { fail(400, field + ' must be a valid JSON array'); }
  }
  return value;
}

const decimal = /^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/;
const categoryFields = required => [
  required ? string('name', 100) : string('name', 100).optional(),
  body('description').optional().isString().bail().trim().isLength({ max: 2000 }),
  body('isActive').optional().isBoolean().bail().toBoolean(true)
];

const productFields = required => [
  ...[
    string('name', 160),
    string('itemCode', 70),
    string('description', 6000),
    body('category').isMongoId().withMessage('Valid category ID required'),
    body('price').custom(value => ['number', 'string'].includes(typeof value) && decimal.test(String(value)))
      .withMessage('price must be a non-negative INR amount with at most two decimals').bail().toFloat(),
    body('stock').isInt({ min: 0, max: 1000000 }).withMessage('stock must be an integer from 0 to 1000000').bail().toInt()
  ].map(rule => required ? rule : rule.optional()),
  ...['dimensions', 'material', 'capacity', 'power'].map(field =>
    body(field).optional().isString().bail().trim().isLength({ max: 250 })),
  body('isActive').optional().isBoolean().bail().toBoolean(true),
  body('specifications').optional().customSanitizer(value => array(value, 'specifications'))
    .isArray({ max: 50 }).bail().custom(rows => rows.every(row =>
      typeof row?.key === 'string' && row.key.trim().length > 0 && row.key.length <= 100 &&
      typeof row?.value === 'string' && row.value.trim().length > 0 && row.value.length <= 500))
    .withMessage('specifications must contain valid key/value text pairs'),
  ...(!required ? [body('removeImages').optional().customSanitizer(value => array(value, 'removeImages'))
    .isArray({ max: 5 }).bail().custom(ids => ids.every(value => typeof value === 'string' && value.length <= 300))] : [])
];

const productQuery = [...page, search,
  query('category').optional().isString().bail().isLength({ min: 1, max: 160 }),
  query('sort').optional().isIn(['newest', 'price_asc', 'price_desc', 'name']),
  ...['minPrice', 'maxPrice'].map(field => query(field).optional()
    .custom(value => typeof value === 'string' && decimal.test(value)).withMessage('Invalid ' + field))
];

const cartItem = [
  body('productId').isMongoId().withMessage('Valid product ID required'),
  body('qty').isInt({ min: 1, max: 1000000 }).withMessage('qty must be a positive integer').bail().toInt()
];

const checkout = [
  body('fulfillmentMethod').optional().isString().bail().isIn(['pickup', 'delivery'])
    .withMessage('fulfillmentMethod must be pickup or delivery'),
  body('customer').isObject(),
  string('customer.name', 150),
  body('customer.email').isString().bail().trim().isEmail().bail().customSanitizer(value => value.toLowerCase()),
  string('customer.phone', 20).matches(/^\+?[0-9][0-9 -]{6,17}[0-9]$/).withMessage('Invalid phone number'),
  body('customer.gstNumber').optional({ values: 'falsy' }).isString().bail().trim().toUpperCase()
    .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/).withMessage('Invalid GSTIN'),
  body('customer.address').if((value, { req }) => req.body.fulfillmentMethod !== 'pickup').isObject(),
  ...['line1', 'city', 'state'].map(field =>
    body('customer.address.' + field).if((value, { req }) => req.body.fulfillmentMethod !== 'pickup')
      .isString().bail().trim().isLength({ min: 1, max: 250 }).withMessage('Address ' + field + ' is required')),
  body('customer.address.line2').optional().if((value, { req }) => req.body.fulfillmentMethod !== 'pickup')
    .isString().bail().trim().isLength({ max: 250 }),
  body('customer.address.pincode').if((value, { req }) => req.body.fulfillmentMethod !== 'pickup')
    .isString().bail().trim().matches(/^[1-9]\d{5}$/).withMessage('Invalid delivery pincode'),
  body('items').optional().isArray({ min: 1, max: 100 }),
  body('items.*.productId').isMongoId().withMessage('Invalid checkout product ID'),
  body('items.*.qty').isInt({ min: 1, max: 1000000 }).withMessage('Invalid checkout quantity').bail().toInt()
];

const orderStatuses = ['placed', 'packed', 'shipped', 'delivered', 'cancelled', 'picked_up'];

module.exports = { string, id, page, search, categoryFields, productFields, productQuery, cartItem, checkout, orderStatuses };
````

## cooktech-backend/src/routes/orderRoutes.js

````js
const router = require('express').Router();
const controller = require('../controllers/orderController');
const user = require('../middleware/optionalUserAuth');
const validate = require('../middleware/validate');
const run = require('../utils/asyncHandler');
const { checkout } = require('./fields');

router.post('/checkout', user, checkout, validate, run(controller.checkout));

module.exports = router;
````

## cooktech-backend/src/routes/paymentRoutes.js

````js
const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/paymentController');
const validate = require('../middleware/validate');
const run = require('../utils/asyncHandler');

const router = express.Router();

router.post('/verify', [
  body('razorpay_order_id').isString().bail().matches(/^order_[a-zA-Z0-9]{1,64}$/),
  body('razorpay_payment_id').isString().bail().matches(/^pay_[a-zA-Z0-9]{1,64}$/),
  body('razorpay_signature').isString().bail().matches(/^[a-f0-9]{64}$/i)
], validate, run(controller.verify));

exports.router = router;
exports.webhook = [express.raw({ type: 'application/json', limit: '256kb' }), run(controller.webhook)];
````

## cooktech-backend/src/routes/productRoutes.js

````js
const router = require('express').Router();
const { param } = require('express-validator');
const controller = require('../controllers/productController');
const admin = require('../middleware/adminAuth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload').products;
const run = require('../utils/asyncHandler');
const { id, productQuery, productFields } = require('./fields');

router.get('/', productQuery, validate, run(controller.list));
router.get('/:idOrSlug', param('idOrSlug').isLength({ min: 1, max: 250 }), validate, run(controller.get));
router.post('/', admin, upload, productFields(true), validate, run(controller.create));
router.put('/:id', admin, id(), validate, upload, productFields(false), validate, run(controller.update));
router.delete('/:id', admin, id(), validate, run(controller.delete));

module.exports = router;
````

## cooktech-backend/src/server.js

````js
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connect = require('./config/db');
const app = require('./app');

async function start() {
  if (!process.env.MONGO_URI || (process.env.JWT_SECRET || '').length < 32) {
    throw new Error('Set MONGO_URI and a JWT_SECRET of at least 32 characters');
  }
  const fee = process.env.SHIPPING_CHARGE || '0';
  if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(fee)) throw new Error('Invalid SHIPPING_CHARGE');
  await connect();
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  const server = app.listen(Number(process.env.PORT || 4000), () => {
    console.log('Cooktech API listening on port ' + server.address().port);
  });
  const stop = () => server.close(() => mongoose.disconnect());
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

start().catch(async error => {
  console.error('Startup failed:', error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
````

## cooktech-backend/src/utils/asyncHandler.js

````js
module.exports = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
````

## cooktech-backend/src/utils/cart.js

````js
const Cart = require('../models/Cart');
const { fail } = require('./http');

function guestId(req, required = false) {
  const value = req.get('x-guest-id');
  if (!value && !required) return;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value || '')) {
    fail(400, 'x-guest-id must be a UUID');
  }
  return value.toLowerCase();
}

function owner(req, required = true) {
  if (req.user) return { user: req.user.id };
  const id = guestId(req, required);
  return id ? { guestId: id } : null;
}

async function cartView(cart) {
  if (!cart) return { items: [], subtotal: 0 };
  await cart.populate('items.product', 'name price images stock isActive');
  let subtotal = 0;
  const items = cart.items.flatMap(({ product, qty }) => {
    if (!product) return [];
    const available = product.isActive && product.stock >= qty && product.price > 0;
    const line = Math.round(product.price * 100) * qty;
    if (available) subtotal += line;
    return [{ productId: product.id, name: product.name, price: product.price,
      image: product.images[0]?.url, qty, stock: product.stock, available, lineTotal: line / 100 }];
  });
  return { items, subtotal: subtotal / 100 };
}

async function getOrCreate(filter) {
  return Cart.findOneAndUpdate(filter, { $setOnInsert: filter }, { upsert: true, new: true });
}

module.exports = { owner, guestId, cartView, getOrCreate };
````

## cooktech-backend/src/utils/categoryLink.js

````js
const mongoose = require('mongoose');
const Category = require('../models/Category');
const { fail } = require('./http');

async function lockCategory(id, session) {
  // Serialize product writes with category deletion.
  const category = await Category.findOneAndUpdate({ _id: id }, { $inc: { __v: 1 } }, { session, timestamps: false });
  if (!category) fail(404, 'Category not found');
}

module.exports = { lockCategory, transaction: fn => mongoose.connection.transaction(fn) };
````

## cooktech-backend/src/utils/cloudinaryUpload.js

````js
const getCloudinary = require('../config/cloudinary');

function upload(file, folder) {
  return new Promise((resolve, reject) => {
    const stream = getCloudinary().uploader.upload_stream({
      folder, resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    }, (error, result) => {
      if (error) return reject(Object.assign(new Error('Image upload failed'), { status: 502, cause: error }));
      resolve({ url: result.secure_url, public_id: result.public_id });
    });
    stream.on('error', reject);
    stream.end(file.buffer);
  });
}

async function remove(images) {
  const results = await Promise.allSettled(images.map(image =>
    Promise.resolve().then(() => getCloudinary().uploader.destroy(image.public_id, { invalidate: true }))));
  results.forEach((result, index) => {
    if (result.status === 'rejected' || !['ok', 'not found'].includes(result.value?.result)) {
      console.error('Cloudinary cleanup needs retry:', images[index].public_id);
    }
  });
}

module.exports = { upload, remove };
````

## cooktech-backend/src/utils/generateToken.js

````js
const jwt = require('jsonwebtoken');
module.exports = (id, role) => jwt.sign({ role }, process.env.JWT_SECRET, {
  subject: String(id), algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '7d'
});
````

## cooktech-backend/src/utils/http.js

````js
function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function send(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

function regex(text) {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

function pagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  return { page, limit, skip: (page - 1) * limit };
}

module.exports = { fail, send, regex, pagination };
````

## cooktech-backend/src/utils/signature.js

````js
const { createHmac, timingSafeEqual } = require('node:crypto');
const sign = (message, secret) => createHmac('sha256', secret).update(message).digest('hex');

function matches(message, signature, secret) {
  if (!secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  return timingSafeEqual(Buffer.from(sign(message, secret), 'hex'), Buffer.from(signature, 'hex'));
}

module.exports = { sign, matches };
````

## cooktech-backend/src/utils/slugify.js

````js
module.exports = value => value.normalize('NFKD').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
````

