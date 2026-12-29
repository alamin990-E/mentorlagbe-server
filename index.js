import express from "express";
import { MongoClient } from "mongodb";
import cors from "cors";
import "dotenv/config";

const app = express();
const PORT = 8000;


// Middlewares
app.use(cors());
app.use(express.json());

const client = new MongoClient(process.env.MONGODB_URI);

// Connect MongoDB
export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
    throw err;
  }
}

// Database
const mongoClient = await connectToMongoDB();
const db = mongoClient.db("mentorlagbe");

// Test API
app.get("/", (req, res) => {
  res.send({ message: "MentorLagbe Server is running!" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running at ${PORT}`);
});

export default app;