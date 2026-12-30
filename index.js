import express from "express";
import { MongoClient, ObjectId } from "mongodb";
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

// Update User API
app.patch("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, bio, image } = req.body;

    // Validate ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid user ID!",
      });
    }

    // Allowed fields
    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;
    if (image !== undefined) updateData.image = image;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).send({
        success: false,
        message: "No fields provided to update!",
      });
    }

    // Update user
    const result = await db.collection("user").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...updateData,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "User not found!",
      });
    }

    res.send({
      success: true,
      message: "User updated successfully!",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("User update error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to update user!",
    });
  }
});

// Get User Profile API
app.get("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const user = await db.collection("user").findOne({
      _id: new ObjectId(id),
    });

    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found!",
      });
    }

    res.send({
      success: true,
      user,
    });
  } catch (error) {
    console.error(error);

    res.status(500).send({
      success: false,
      message: "Failed to fetch user profile!",
    });
  }
});

// Add a new tuition api
app.post("/tuitions", async (req, res) => {
  try {
    const tuition = {
      ...req.body,
      approvalStatus: "pending",
      isActive: true,
      createdAt: new Date(),
    };

    const result = await db.collection("tuitions").insertOne(tuition);

    res.status(201).send({ success: true, result });
  } catch (error) {
    res.status(500).send({ message: "Failed to add tuition" });
  }
});

// Get All Tuitions for Admin
app.get("/admin/tuitions", async (req, res) => {
  try {
    const tuitions = await db
      .collection("tuitions")
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    res.send({
      success: true,
      tuitions,
    });
  } catch (error) {
    console.error("Get tuitions error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to fetch tuitions!",
    });
  }
});

// Approve Tuition API
app.patch("/admin/tuitions/:id/approve", async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid tuition ID!",
      });
    }

    // Update approval status
    const result = await db.collection("tuitions").updateOne(
      {
        _id: new ObjectId(id),
        approvalStatus: "pending",
      },
      {
        $set: {
          approvalStatus: "approved",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Pending tuition not found!",
      });
    }

    res.send({
      success: true,
      message: "Tuition approved successfully!",
    });
  } catch (error) {
    console.error("Approve tuition error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to approve tuition!",
    });
  }
});

// Reject Tuition API
app.patch("/admin/tuitions/:id/reject", async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid tuition ID!",
      });
    }

    // Update rejection status
    const result = await db.collection("tuitions").updateOne(
      {
        _id: new ObjectId(id),
        approvalStatus: "pending",
      },
      {
        $set: {
          approvalStatus: "rejected",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Pending tuition not found!",
      });
    }

    res.send({
      success: true,
      message: "Tuition rejected successfully!",
    });
  } catch (error) {
    console.error("Reject tuition error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to reject tuition!",
    });
  }
});


// Get My Tuitions API
app.get("/my-tuitions", async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).send({
        success: false,
        message: "Tutor email is required!",
      });
    }

    const tuitions = await db
      .collection("tuitions")
      .find({
        tutorEmail: email,
      })
      .sort({ createdAt: -1 })
      .toArray();

    res.send({
      success: true,
      tuitions,
    });
  } catch (error) {
    console.error("Get my tuitions error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to fetch my tuitions!",
    });
  }
});

// Get Public Tuitions API with Server-Side Pagination
app.get("/tuitions", async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 6);

    const skip = (page - 1) * limit;

    const filter = {
      approvalStatus: "approved",
      isActive: true,
    };

    const totalTuitions = await db
      .collection("tuitions")
      .countDocuments(filter);

    const tuitions = await db
      .collection("tuitions")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    const totalPages = Math.ceil(totalTuitions / limit);

    res.send({
      success: true,
      tuitions,
      pagination: {
        currentPage: page,
        limit,
        totalTuitions,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Get public tuitions error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to fetch public tuitions!",
    });
  }
});

// Get Latest 6 Tuitions for Home Page
app.get("/latest-tuitions", async (req, res) => {
  try {
    const tuitions = await db
      .collection("tuitions")
      .find({
        approvalStatus: "approved",
        isActive: true,
      })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();

    res.send({
      success: true,
      tuitions,
    });
  } catch (error) {
    console.error("Get latest tuitions error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to fetch latest tuitions!",
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running at ${PORT}`);
});

export default app;