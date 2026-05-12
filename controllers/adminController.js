import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import Review from "../models/Review.js";
import { getPagination } from "../utils/apiFeatures.js";

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const getAdminProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const { page: p, limit: l, skip } = getPagination(page, limit);
    const filter = {};
    if (search) {
      const rx = new RegExp(String(search).trim(), "i");
      filter.$or = [{ name: rx }, { brand: rx }];
    }
    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate("category", "name slug")
      .sort("-createdAt")
      .skip(skip)
      .limit(l);
    return res.json({
      success: true,
      data: products,
      pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) || 1 },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const body = req.body;
    const product = await Product.create(body);
    const populated = await Product.findById(product._id).populate("category", "name slug");
    return res.status(201).json({ success: true, data: populated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("category", "name slug");
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    return res.json({ success: true, data: product });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    await Review.deleteMany({ product: product._id });
    return res.json({ success: true, message: "Product deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, slug, description } = req.body;
    const finalSlug = slug ? slugify(slug) : slugify(name);
    const category = await Category.create({ name, slug: finalSlug, description: description || "" });
    return res.status(201).json({ success: true, data: category });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { name, slug, description } = req.body;
    const update = {};
    if (name) update.name = name;
    if (slug) update.slug = slugify(slug);
    if (description !== undefined) update.description = description;
    const category = await Category.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }
    return res.json({ success: true, data: category });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const inUse = await Product.exists({ category: req.params.id });
    if (inUse) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete category that has products",
      });
    }
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }
    return res.json({ success: true, message: "Category deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getAdminOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, orderStatus, userId } = req.query;
    const { page: p, limit: l, skip } = getPagination(page, limit);
    const filter = {};
    if (orderStatus) filter.orderStatus = orderStatus;
    if (userId && mongoose.Types.ObjectId.isValid(userId)) filter.user = userId;

    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort("-createdAt")
      .skip(skip)
      .limit(l);
    return res.json({
      success: true,
      data: orders,
      pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) || 1 },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus, isPaid, isDelivered } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (orderStatus) order.orderStatus = orderStatus;
    if (typeof isPaid === "boolean") {
      order.isPaid = isPaid;
      order.paidAt = isPaid ? new Date() : undefined;
    }
    if (typeof isDelivered === "boolean") {
      order.isDelivered = isDelivered;
      order.deliveredAt = isDelivered ? new Date() : undefined;
    }
    await order.save();
    const populated = await Order.findById(order._id).populate("user", "name email");
    return res.json({ success: true, data: populated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const { page: p, limit: l, skip } = getPagination(page, limit);
    const filter = {};
    if (search) {
      const rx = new RegExp(String(search).trim(), "i");
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const total = await User.countDocuments(filter);
    const users = await User.find(filter).sort("-createdAt").skip(skip).limit(l);
    return res.json({
      success: true,
      data: users,
      pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) || 1 },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.json({ success: true, data: user });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Cannot delete your own account" });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.json({ success: true, message: "User deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getDashboard = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalOrders = await Order.countDocuments();
    const revenueAgg = await Order.aggregate([
      { $match: { orderStatus: { $ne: "Cancelled" } } },
      { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]);
    const totalRevenue = revenueAgg[0]?.total ?? 0;

    const recentOrders = await Order.find()
      .populate("user", "name email")
      .sort("-createdAt")
      .limit(8);

    const topProducts = await Order.aggregate([
      { $match: { orderStatus: { $ne: "Cancelled" } } },
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$orderItems.product",
          unitsSold: { $sum: "$orderItems.qty" },
          revenue: { $sum: { $multiply: ["$orderItems.price", "$orderItems.qty"] } },
        },
      },
      { $sort: { unitsSold: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          unitsSold: 1,
          revenue: 1,
          name: "$product.name",
          brand: "$product.brand",
          images: "$product.images",
        },
      },
    ]);

    const start = new Date();
    start.setMonth(start.getMonth() - 6);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    const monthlySales = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start },
          orderStatus: { $ne: "Cancelled" },
        },
      },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          total: { $sum: "$totalPrice" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    const monthLabels = monthlySales.map((m) => ({
      year: m._id.year,
      month: m._id.month,
      total: m.total,
      orders: m.orders,
    }));

    return res.json({
      success: true,
      data: {
        totalUsers,
        totalOrders,
        totalRevenue,
        recentOrders,
        topSellingProducts: topProducts,
        monthlySales: monthLabels,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
