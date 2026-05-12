import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Category from "./models/Category.js";
import Product from "./models/Product.js";
import Review from "./models/Review.js";
import Order from "./models/Order.js";

const sampleImages = () => [
  `https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80`,
  `https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600&q=80`,
];

async function seed() {
  await connectDB();

  await Review.deleteMany({});
  await Order.deleteMany({});
  await Product.deleteMany({});
  await Category.deleteMany({});
  await User.deleteMany({});

  const adminPass = await bcrypt.hash("Admin123!", 12);
  const admin = await User.create({
    name: "Admin User",
    email: "admin@shoes.com",
    password: adminPass,
    role: "admin",
  });

  const categoriesData = [
    { name: "Formal Shoes", slug: "formal-shoes", description: "Elegant formal footwear for professional and special occasions." },
    { name: "Casual Sneakers", slug: "casual-sneakers", description: "Everyday comfort and street style." },
    { name: "Sports Shoes", slug: "sports-shoes", description: "High-performance sports footwear for all activities." },
    { name: "Boots", slug: "boots", description: "Stylish and durable boots for every season." },
    { name: "Loafers", slug: "loafers", description: "Classic slip-on loafers for effortless style." },
    { name: "Sandals", slug: "sandals", description: "Comfortable and breathable sandals for warm weather." },
    { name: "Running Shoes", slug: "running-shoes", description: "Performance footwear for road and trail running." },
    { name: "Dress Shoes", slug: "dress-shoes", description: "Premium dress shoes for formal occasions." },
    { name: "Hiking Boots", slug: "hiking-boots", description: "Rugged hiking boots for outdoor adventures." },
    { name: "Walking Shoes", slug: "walking-shoes", description: "Comfortable walking shoes for daily strolls." },
    { name: "Athletic Shoes", slug: "athletic-shoes", description: "Versatile athletic shoes for gym and training." },
    { name: "Comfort Shoes", slug: "comfort-shoes", description: "Ergonomic comfort shoes for all-day wear." },
    { name: "Work Boots", slug: "work-boots", description: "Heavy-duty work boots for tough environments." },
    { name: "Canvas Shoes", slug: "canvas-shoes", description: "Lightweight canvas shoes for casual wear." },
    { name: "Leather Shoes", slug: "leather-shoes", description: "Genuine leather shoes crafted with premium materials." }
  ];

  const createdCategories = {};
  for (const cat of categoriesData) {
    createdCategories[cat.slug] = await Category.create(cat);
  }

  const catRunning = createdCategories["running-shoes"];
  const catCasual = createdCategories["casual-sneakers"];

  const productsData = [
    {
      name: "Velocity Runner Pro",
      brand: "StrideLab",
      description: "Lightweight mesh upper with responsive foam midsole.",
      price: 129.99,
      discountPrice: 99.99,
      sizes: ["7", "8", "9", "10", "11"],
      stock: 40,
      isFeatured: true,
      category: catRunning._id,
    },
    {
      name: "Urban Dash 360",
      brand: "MetroKicks",
      description: "Breathable knit with cushioned heel for daily miles.",
      price: 89,
      sizes: ["8", "9", "10", "11", "12"],
      stock: 55,
      isFeatured: true,
      category: catRunning._id,
    },
    {
      name: "Trail Blazer XT",
      brand: "PeakPath",
      description: "Aggressive outsole grip for off-road terrain.",
      price: 149,
      discountPrice: 119,
      sizes: ["7", "8", "9", "10"],
      stock: 25,
      category: catRunning._id,
    },
    {
      name: "Sprint Elite Carbon",
      brand: "StrideLab",
      description: "Carbon plate racing flat for PB chasers.",
      price: 199.99,
      sizes: ["8", "9", "10", "11"],
      stock: 15,
      isFeatured: true,
      category: catRunning._id,
    },
    {
      name: "Morning Jog Soft",
      brand: "CloudStep",
      description: "Plush cushioning with wide toe box.",
      price: 79.5,
      sizes: ["6", "7", "8", "9", "10", "11"],
      stock: 60,
      category: catRunning._id,
    },
    {
      name: "Classic Low Canvas",
      brand: "RetroWalk",
      description: "Timeless low-top sneaker in durable canvas.",
      price: 59.99,
      sizes: ["7", "8", "9", "10", "11", "12"],
      stock: 80,
      isFeatured: true,
      category: catCasual._id,
    },
    {
      name: "Street Mono Slip",
      brand: "MonoTone",
      description: "Minimal one-piece upper, easy slip-on.",
      price: 69,
      discountPrice: 54.99,
      sizes: ["8", "9", "10", "11"],
      stock: 45,
      category: catCasual._id,
    },
    {
      name: "Heritage Leather 85",
      brand: "RetroWalk",
      description: "Premium leather with vintage sidewall branding.",
      price: 95,
      sizes: ["7", "8", "9", "10", "11"],
      stock: 30,
      category: catCasual._id,
    },
    {
      name: "Neon Pop Trainer",
      brand: "MetroKicks",
      description: "Bold colors, padded collar, lifestyle comfort.",
      price: 74.99,
      sizes: ["6", "7", "8", "9", "10"],
      stock: 50,
      isFeatured: true,
      category: catCasual._id,
    },
    {
      name: "Court Day Classic",
      brand: "RetroWalk",
      description: "Low-profile cupsole for casual courtside style.",
      price: 65,
      sizes: ["8", "9", "10", "11", "12"],
      stock: 42,
      category: catCasual._id,
    },
  ];

  const products = await Product.insertMany(
    productsData.map((p, i) => ({
      ...p,
      images: sampleImages(),
      ratings: 0,
      numReviews: 0,
    }))
  );

  console.log("Seed complete.");
  console.log("Admin login:", admin.email, "/ Admin123!");
  console.log("Categories created:", Object.values(createdCategories).map(c => c.name).join(", "));
  console.log("Products created:", products.length);

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
