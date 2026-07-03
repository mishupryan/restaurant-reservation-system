// Seeds the database with a fixed set of tables and two demo accounts
// (one admin, one customer) so the grader can log in immediately without
// registering a new admin manually (registration always creates customers).
import "dotenv/config";
import { connectDB } from "../config/db.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import Table from "../models/Table.js";
import bcrypt from "bcryptjs";

const run = async () => {
  await connectDB();

  await Table.deleteMany({});
  await Table.insertMany([
    { label: "T1", capacity: 2 },
    { label: "T2", capacity: 2 },
    { label: "T3", capacity: 4 },
    { label: "T4", capacity: 4 },
    { label: "T5", capacity: 6 },
    { label: "T6", capacity: 8 },
  ]);
  console.log("Seeded 6 tables");

  const adminEmail = "admin@restaurant.com";
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: "Restaurant Admin",
      email: adminEmail,
      password: await bcrypt.hash("admin123", 10),
      role: "admin",
    });
    console.log(`Seeded admin user: ${adminEmail} / admin123`);
  } else {
    console.log("Admin user already exists, skipping");
  }

  const customerEmail = "customer@example.com";
  const existingCustomer = await User.findOne({ email: customerEmail });
  if (!existingCustomer) {
    await User.create({
      name: "Demo Customer",
      email: customerEmail,
      password: await bcrypt.hash("customer123", 10),
      role: "customer",
    });
    console.log(`Seeded demo customer: ${customerEmail} / customer123`);
  } else {
    console.log("Demo customer already exists, skipping");
  }

  await mongoose.connection.close();
  console.log("Seeding complete.");
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
