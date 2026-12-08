const { isObjectIdOrHexString } = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { fail, send, regex, pagination } = require("../utils/http");

const paid = { "payment.status": "paid" };

exports.orders = async (req, res) => {
  const {
    paymentStatus = "paid",
    orderStatus,
    from,
    to,
    search,
    fulfillmentMethod,
  } = req.query;
  const filter =
    paymentStatus === "all" ? {} : { "payment.status": paymentStatus };
  if (orderStatus) filter.orderStatus = orderStatus;
  if (fulfillmentMethod) {
    filter.fulfillmentMethod =
      fulfillmentMethod === "delivery"
        ? { $in: ["delivery", null] }
        : fulfillmentMethod;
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
  if (search)
    filter.$or = ["orderNumber", "customer.name", "customer.phone"].map(
      (field) => ({ [field]: regex(search) }),
    );
  const { page, limit, skip } = pagination(req.query);
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  send(res, { orders, total, page, limit });
};

exports.order = async (req, res) => {
  const order = await Order.findById(req.params.id).select(
    "+payment.razorpaySignature",
  );
  if (!order) fail(404, "Order not found");
  send(res, order);
};

exports.status = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) fail(404, "Order not found");
  const { orderStatus, courierName, trackingNumber } = req.body;
  const pickup = order.fulfillmentMethod === "pickup";
  if (
    (pickup &&
      (["shipped", "delivered"].includes(orderStatus) ||
        courierName ||
        trackingNumber)) ||
    (!pickup && orderStatus === "picked_up")
  )
    fail(400, "Status or shipping details do not match fulfillment method");
  if (
    order.payment.status !== "paid" &&
    !["placed", "cancelled"].includes(orderStatus)
  )
    fail(409, "Order payment is pending or failed");
  if (order.inventoryIssue && !["placed", "cancelled"].includes(orderStatus))
    fail(409, "Order requires inventory reconciliation");
  order.orderStatus = orderStatus;
  if (courierName !== undefined) order.shipping.courierName = courierName;
  if (trackingNumber !== undefined)
    order.shipping.trackingNumber = trackingNumber;
  if (orderStatus === "shipped") order.shipping.shippedAt ||= new Date();
  if (orderStatus === "delivered") order.shipping.deliveredAt ||= new Date();
  if (orderStatus === "picked_up") order.shipping.pickedUpAt ||= new Date();
  await order.save();
  send(res, order);
};

exports.summary = async (req, res) => {
  const [
    sales,
    pendingPaymentOrders,
    customers,
    totalProducts,
    lowStockProducts,
  ] = await Promise.all([
    Order.aggregate([
      { $match: paid },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$totalAmount" },
          totalPaidOrders: { $sum: 1 },
        },
      },
    ]),
    Order.countDocuments({ "payment.status": "pending" }),
    Order.aggregate([
      { $match: paid },
      { $group: { _id: { $toLower: "$customer.email" } } },
      { $count: "total" },
    ]),
    Product.countDocuments(),
    Product.countDocuments({ isActive: true, stock: { $lte: 5 } }),
  ]);
  send(res, {
    totalSales: Number((sales[0]?.totalSales || 0).toFixed(2)),
    totalPaidOrders: sales[0]?.totalPaidOrders || 0,
    pendingPaymentOrders,
    totalCustomers: customers[0]?.total || 0,
    totalProducts,
    lowStockProducts,
  });
};

exports.sales = async (req, res) => {
  const range = req.query.range || "30d";
  const monthly = range === "12m";
  const indiaOffset = 19800000;
  const since = new Date(Date.now() + indiaOffset);
  since.setUTCHours(0, 0, 0, 0);
  if (monthly) {
    since.setUTCDate(1);
    since.setUTCMonth(since.getUTCMonth() - 11);
  } else since.setUTCDate(since.getUTCDate() - Number.parseInt(range, 10) + 1);
  const rows = await Order.aggregate([
    {
      $match: {
        ...paid,
        "payment.paidAt": { $gte: new Date(since.getTime() - indiaOffset) },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            date: "$payment.paidAt",
            format: monthly ? "%Y-%m" : "%Y-%m-%d",
            timezone: "Asia/Kolkata",
          },
        },
        sales: { $sum: "$totalAmount" },
        orders: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        period: "$_id",
        sales: { $round: ["$sales", 2] },
        orders: 1,
      },
    },
    { $sort: { period: 1 } },
  ]);
  send(res, rows);
};

exports.topProducts = async (req, res) => {
  const rows = await Order.aggregate([
    { $match: paid },
    { $unwind: "$items" },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: "$items.product",
        name: { $first: "$items.name" },
        itemCode: { $first: "$items.itemCode" },
        qty: { $sum: "$items.qty" },
        revenue: { $sum: "$items.lineTotal" },
      },
    },
    { $sort: { qty: -1, revenue: -1, _id: 1 } },
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        productId: "$_id",
        name: 1,
        itemCode: 1,
        qty: 1,
        revenue: { $round: ["$revenue", 2] },
      },
    },
  ]);
  send(res, rows);
};

exports.customers = async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const search = req.query.search;
  const [result] = await Order.aggregate([
    { $match: paid },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $group: {
        _id: { $toLower: "$customer.email" },
        name: { $first: "$customer.name" },
        phone: { $first: "$customer.phone" },
        lastOrderDate: { $first: "$createdAt" },
        totalOrders: { $sum: 1 },
        totalSpent: { $sum: "$totalAmount" },
        userIds: { $addToSet: { $ifNull: ["$user", null] } },
      },
    },
    {
      $project: {
        _id: 0,
        email: "$_id",
        name: 1,
        phone: 1,
        lastOrderDate: 1,
        totalOrders: 1,
        totalSpent: { $round: ["$totalSpent", 2] },
        registered: {
          $gt: [{ $size: { $setDifference: ["$userIds", [null]] } }, 0],
        },
      },
    },
    ...(search
      ? [
          {
            $match: {
              $or: ["name", "phone", "email"].map((field) => ({
                [field]: regex(search),
              })),
            },
          },
        ]
      : []),
    { $sort: { lastOrderDate: -1, email: 1 } },
    {
      $facet: {
        customers: [{ $skip: skip }, { $limit: limit }],
        count: [{ $count: "total" }],
      },
    },
  ]);
  send(res, {
    customers: result.customers,
    total: result.count[0]?.total || 0,
    page,
    limit,
  });
};

exports.customerOrders = async (req, res) => {
  const value = req.params.emailOrId.toLowerCase();
  let filter = { "customer.email": value };
  if (isObjectIdOrHexString(value)) {
    const emails = await Order.distinct("customer.email", { user: value });
    filter = { $or: [{ user: value }, { "customer.email": { $in: emails } }] };
  }
  const { page, limit, skip } = pagination(req.query);
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  send(res, { orders, total, page, limit });
};
