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
