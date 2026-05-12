import mongoose from "mongoose";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import { getPagination } from "../utils/apiFeatures.js";

const effectivePriceExpr = { $ifNull: ["$discountPrice", "$price"] };

async function updateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const avg = stats[0]?.avg ?? 0;
  const count = stats[0]?.count ?? 0;
  await Product.findByIdAndUpdate(productId, {
    ratings: Math.round(avg * 10) / 10,
    numReviews: count,
  });
}

const buildProductFilter = async (query) => {
  const filter = {};
  const { category, brand, size, minPrice, maxPrice } = query;

  if (category) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    } else {
      const cat = await Category.findOne({ slug: String(category).toLowerCase() });
      if (cat) filter.category = cat._id;
    }
  }
  if (brand) {
    filter.brand = new RegExp(String(brand).trim(), "i");
  }
  if (size) {
    filter.sizes = String(size);
  }

  const minP = minPrice !== undefined && minPrice !== "" ? Number(minPrice) : null;
  const maxP = maxPrice !== undefined && maxPrice !== "" ? Number(maxPrice) : null;
  const priceConds = [];
  if (minP !== null && !Number.isNaN(minP)) {
    priceConds.push({ $gte: [effectivePriceExpr, minP] });
  }
  if (maxP !== null && !Number.isNaN(maxP)) {
    priceConds.push({ $lte: [effectivePriceExpr, maxP] });
  }
  if (priceConds.length) {
    filter.$expr = { $and: priceConds };
  }

  return filter;
};

const buildSort = (sortParam) => {
  switch (sortParam) {
    case "price_asc":
      return { price: 1 };
    case "price_desc":
      return { price: -1 };
    case "rating":
      return { ratings: -1, numReviews: -1 };
    case "newest":
      return { createdAt: -1 };
    default:
      return { createdAt: -1 };
  }
};

export const getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, sort } = req.query;
    const { page: p, limit: l, skip } = getPagination(page, limit);
    const baseFilter = await buildProductFilter(req.query);

    let searchFilter = { ...baseFilter };
    if (search) {
      const rx = new RegExp(String(search).trim(), "i");
      searchFilter = {
        ...baseFilter,
        $or: [{ name: rx }, { brand: rx }, { description: rx }],
      };
    }

    const sortObj = buildSort(sort);
    const total = await Product.countDocuments(searchFilter);
    const products = await Product.find(searchFilter)
      .populate("category", "name slug")
      .sort(sortObj)
      .skip(skip)
      .limit(l);

    return res.json({
      success: true,
      data: products,
      pagination: {
        page: p,
        limit: l,
        total,
        pages: Math.ceil(total / l) || 1,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate("category", "name slug description");
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    const reviews = await Review.find({ product: product._id })
      .populate("user", "name")
      .sort("-createdAt");

    let canReview = false;
    let hasReviewed = false;
    if (req.user) {
      const existingReview = await Review.findOne({ product: product._id, user: req.user._id });
      hasReviewed = !!existingReview;
      const ordered = await Order.findOne({
        user: req.user._id,
        orderStatus: { $ne: "Cancelled" },
        "orderItems.product": product._id,
      });
      canReview = !!ordered && !hasReviewed;
    }

    return res.json({
      success: true,
      data: { product, reviews, canReview, hasReviewed },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getFeaturedProducts = async (req, res) => {
  try {
    const products = await Product.find({ isFeatured: true })
      .populate("category", "name slug")
      .limit(12)
      .sort("-createdAt");
    return res.json({ success: true, data: products });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getNewArrivals = async (req, res) => {
  try {
    const products = await Product.find()
      .populate("category", "name slug")
      .sort("-createdAt")
      .limit(8);
    return res.json({ success: true, data: products });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const addReview = async (req, res) => {
  try {
    const { id: productId } = req.params;
    const { rating, comment } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const ordered = await Order.findOne({
      user: req.user._id,
      orderStatus: { $ne: "Cancelled" },
      "orderItems.product": product._id,
    });
    if (!ordered) {
      return res.status(403).json({
        success: false,
        message: "You can only review products you have ordered",
      });
    }

    const existing = await Review.findOne({ product: productId, user: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: "You already reviewed this product" });
    }

    const review = await Review.create({
      user: req.user._id,
      product: productId,
      rating,
      comment: comment || "",
    });
    await updateProductRating(productId);
    const populated = await Review.findById(review._id).populate("user", "name");
    return res.status(201).json({ success: true, data: populated });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: "You already reviewed this product" });
    }
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { id: productId, reviewId } = req.params;
    const review = await Review.findOne({ _id: reviewId, product: productId });
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }
    if (String(review.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "You can only delete your own review" });
    }
    await review.deleteOne();
    await updateProductRating(productId);
    return res.json({ success: true, message: "Review removed" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
