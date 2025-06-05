// @ts-check
import { join } from "path";
import { readFileSync } from "fs";
import express from "express";
import serveStatic from "serve-static";

import shopify from "./shopify.js";
import productCreator from "./product-creator.js";
import PrivacyWebhookHandlers from "./privacy.js";
import mongoose from "mongoose";

const PORT = parseInt(
  process.env.BACKEND_PORT || process.env.PORT || "3000",
  10
);

const STATIC_PATH =
  process.env.NODE_ENV === "production"
    ? `${process.cwd()}/frontend/dist`
    : `${process.cwd()}/frontend/`;

const app = express();

// Set up Shopify authentication and webhook handling
app.get(shopify.config.auth.path, shopify.auth.begin());
app.get(
  shopify.config.auth.callbackPath,
  shopify.auth.callback(),
  shopify.redirectToShopifyOrAppRoot()
);
app.post(
  shopify.config.webhooks.path,
  shopify.processWebhooks({ webhookHandlers: PrivacyWebhookHandlers })
);

// If you are adding routes outside of the /api path, remember to
// also add a proxy rule for them in web/frontend/vite.config.js

app.use("/api/*", shopify.validateAuthenticatedSession());

app.use(express.json());

// 1. connection to mongoose
// 2. create schema 
// 3. models
// 4. crud operations

mongoose.connect(
  "mongodb+srv://kritisharmaekrocx:X2CyJfBIJsV3f6Sd@cluster0.xk8cgqd.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
)
.then(() => {
  console.log("--- Connected to Mongoose Successfully ---");
})
.catch((error) => {
  console.log("--- Mongoose Can't Connect ---", error);
});

// User Schema
let userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
  },
  useremail: {
    type: String,
    required: true,
    unique: true,
  }
});

let User = mongoose.model("userdata", userSchema);

// Bundle Schema
let bundleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    required: true,
    enum: ['fixed', 'mix', 'volume'],
  },
  discount: {
    type: Number,
    required: true,
  },
  productIds: [{
    type: String,
    required: true,
  }],
  orders: {
    type: Number,
    default: 0,
  },
  revenue: {
    type: String,
    default: "$0.00",
  },
  conversion: {
    type: String,
    default: "0%",
  },
  status: {
    type: String,
    enum: ['Draft', 'Active', 'Inactive'],
    default: 'Draft',
  },
}, {
  timestamps: true, // This will add createdAt and updatedAt fields
});

let Bundle = mongoose.model("Bundle", bundleSchema);

// ------------------- BUNDLE CRUD API -------------------

// GET all bundles
app.get("/api/bundles", async (_req, res) => {
  try {
    const bundles = await Bundle.find({}).sort({ createdAt: -1 });
    res.status(200).json(bundles);
  } catch (error) {
    console.error("Error fetching bundles:", error);
    res.status(500).json({ error: "Failed to fetch bundles", details: error.message });
  }
});

// GET one bundle
app.get("/api/bundles/:id", async (req, res) => {
  try {
    const bundle = await Bundle.findById(req.params.id);
    if (!bundle) {
      return res.status(404).json({ error: "Bundle not found" });
    }
    res.status(200).json(bundle);
  } catch (error) {
    console.error("Error fetching bundle:", error);
    if (error.name === 'CastError') {
      return res.status(400).json({ error: "Invalid bundle ID format" });
    }
    res.status(500).json({ error: "Failed to fetch bundle", details: error.message });
  }
});

// CREATE new bundle
app.post("/api/bundles", async (req, res) => {
  try {
    const { name, type, discount, productIds } = req.body;

    if (!name || !type || discount === undefined || !productIds || !productIds.length) {
      return res.status(400).json({ error: "Missing required fields: name, type, discount, and productIds are required" });
    }

    const newBundle = new Bundle({
      name,
      type,
      discount,
      productIds,
      orders: 0,
      revenue: "$0.00",
      conversion: "0%",
      status: "Draft",
    });

    const savedBundle = await newBundle.save();
    res.status(201).json(savedBundle);
  } catch (error) {
    console.error("Error creating bundle:", error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: "Validation error", details: error.message });
    }
    res.status(500).json({ error: "Failed to create bundle", details: error.message });
  }
});

// UPDATE bundle
app.put("/api/bundles/:id", async (req, res) => {
  try {
    const updatedBundle = await Bundle.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!updatedBundle) {
      return res.status(404).json({ error: "Bundle not found" });
    }

    res.status(200).json(updatedBundle);
  } catch (error) {
    console.error("Error updating bundle:", error);
    if (error.name === 'CastError') {
      return res.status(400).json({ error: "Invalid bundle ID format" });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: "Validation error", details: error.message });
    }
    res.status(500).json({ error: "Failed to update bundle", details: error.message });
  }
});

// DELETE bundle
app.delete("/api/bundles/:id", async (req, res) => {
  try {
    const deletedBundle = await Bundle.findByIdAndDelete(req.params.id);
    
    if (!deletedBundle) {
      return res.status(404).json({ error: "Bundle not found" });
    }

    res.status(204).send(); // No content
  } catch (error) {
    console.error("Error deleting bundle:", error);
    if (error.name === 'CastError') {
      return res.status(400).json({ error: "Invalid bundle ID format" });
    }
    res.status(500).json({ error: "Failed to delete bundle", details: error.message });
  }
});

app.get("/api/products/count", async (_req, res) => {
  const client = new shopify.api.clients.Graphql({
    session: res.locals.shopify.session,
  });

  const countData = await client.request(`
    query shopifyProductCount {
      productsCount {
        count
      }
    }
  `);

  res.status(200).send({ count: countData.data.productsCount.count });
});

app.post("/api/products", async (_req, res) => {
  let status = 200;
  let error = null;

  try {
    await productCreator(res.locals.shopify.session);
  } catch (e) {
    console.log(`Failed to process products/create: ${e.message}`);
    status = 500;
    error = e.message;
  }
  res.status(status).send({ success: status === 200, error });
});

app.get("/api/products/all", async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    if (!session) {
      return res.status(401).json({ error: "Unauthorized: No Shopify session found" });
    }

    const { limit = 50, page_info } = req.query;
    
    // Validate page_info if provided
    const queryParams = {
      session,
      limit: Number(limit),
    };
    
    if (page_info && page_info.trim() !== '') {
      queryParams.page_info = page_info;
    }

    const response = await shopify.api.rest.Product.all(queryParams);
    res.status(200).json(response);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

app.get("/api/customers/all", async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    if (!session) {
      return res.status(401).json({ error: "Unauthorized: No Shopify session found" });
    }

    const { limit = 50, page_info } = req.query;
    const queryParams = {
      session,
      limit: Number(limit),
    };

    if (page_info && page_info.trim() !== '') {
      queryParams.page_info = page_info;
    }

    // Fetch customers from Shopify
    const response = await shopify.api.rest.Customer.all(queryParams);

    // Process customer data
    const customers = response.map(customer => ({
      id: customer.id,
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      orders_count: customer.orders_count,
    }));

    res.status(200).json({ data: customers });
  } catch (error) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});
app.get("/api/sales/total", async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    if (!session) {
      return res.status(401).json({ error: "Unauthorized: No Shopify session found" });
    }

    // Fetch products from Shopify
    const productsRes = await shopify.api.rest.Product.all({ session });

    // Calculate total sales from product variants (price * inventory quantity)
    const totalSales = productsRes.reduce((acc, product) => {
      return acc + product.variants.reduce((sum, variant) => {
        return sum + (parseFloat(variant.price) * variant.inventory_quantity);
      }, 0);
    }, 0);

    res.status(200).json({ totalSales });
  } catch (error) {
    console.error("Error calculating total sales:", error);
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});





app.use(shopify.cspHeaders());
app.use(serveStatic(STATIC_PATH, { index: false }));

app.use("/*", shopify.ensureInstalledOnShop(), async (_req, res, _next) => {
  return res
    .status(200)
    .set("Content-Type", "text/html")
    .send(
      readFileSync(join(STATIC_PATH, "index.html"))
        .toString()
        .replace("%VITE_SHOPIFY_API_KEY%", process.env.SHOPIFY_API_KEY || "")
    );
});

app.listen(PORT);