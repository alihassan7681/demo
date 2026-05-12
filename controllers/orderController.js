import Order from "../models/Order.js";
import Product from "../models/Product.js";

export const createOrder = async (req, res) => {
  try {
    const { orderItems, shippingAddress, paymentMethod, taxPrice, shippingPrice } = req.body;

    if (!orderItems?.length) {
      return res.status(400).json({ success: false, message: "No order items" });
    }
    if (paymentMethod && paymentMethod !== "COD") {
      return res.status(400).json({ success: false, message: "Only COD payment is supported" });
    }

    let itemsPrice = 0;
    const resolvedItems = [];

    for (const item of orderItems) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.product}` });
      }
      const unit = product.discountPrice != null ? product.discountPrice : product.price;
      const size = item.size;
      if (!product.sizes.includes(size)) {
        return res.status(400).json({
          success: false,
          message: `Size ${size} not available for ${product.name}`,
        });
      }
      if (product.stock < item.qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}`,
        });
      }
      const line = unit * item.qty;
      itemsPrice += line;
      resolvedItems.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0] || "",
        price: unit,
        size,
        qty: item.qty,
      });
    }

    const tax = Number(taxPrice) || 0;
    const ship = Number(shippingPrice) || 0;
    const totalPrice = itemsPrice + tax + ship;

    const order = await Order.create({
      user: req.user._id,
      orderItems: resolvedItems,
      shippingAddress: shippingAddress || {},
      paymentMethod: "COD",
      itemsPrice,
      taxPrice: tax,
      shippingPrice: ship,
      totalPrice,
    });

    for (const item of resolvedItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.qty } });
    }

    const populated = await Order.findById(order._id).populate("user", "name email");
    return res.status(201).json({ success: true, data: populated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort("-createdAt");
    return res.json({ success: true, data: orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (String(order.user._id) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized to view this order" });
    }
    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
