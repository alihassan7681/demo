import dns from "node:dns";
import mongoose from "mongoose";

/**
 * On some Windows setups, Node's DNS resolver returns querySrv ECONNREFUSED for
 * mongodb+srv:// while nslookup works. Using reliable public DNS fixes SRV lookup.
 * Set MONGO_SKIP_DNS_FIX=1 in .env to disable (e.g. corporate VPN DNS).
 */
if (process.platform === "win32" && process.env.MONGO_SKIP_DNS_FIX !== "1") {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch {
    /* ignore */
  }
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`MongoDB connection error: ${err.message}`);
    process.exit(1);
  }
};

export default connectDB;
