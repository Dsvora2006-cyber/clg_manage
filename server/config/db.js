import mongoose from "mongoose";

export default function connectDatabase() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/college";
  return mongoose.connect(mongoUri);
}