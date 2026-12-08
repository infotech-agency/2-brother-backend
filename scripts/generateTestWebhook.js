require('dotenv').config({ quiet: true });
const { sign } = require('../src/utils/signature');
const { readFileSync } = require('node:fs');

const path = process.argv[2];
if (!path || !process.env.RAZORPAY_WEBHOOK_SECRET || !process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')) {
  console.error('Set test credentials and use: node scripts/generateTestWebhook.js path/to/raw-event.json');
  process.exit(1);
}
console.log(sign(readFileSync(path), process.env.RAZORPAY_WEBHOOK_SECRET));
