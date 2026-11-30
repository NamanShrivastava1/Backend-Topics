import express from "express";
import client, { register } from "prom-client"; // Metrics Collection

import { doSomeHeavyTask } from "./util.js";

const app = express();

const collectDefaultMetrics = client.collectDefaultMetrics;

collectDefaultMetrics({ register: client.register });

app.get("/", (req, res) => {
  return res.json({ message: "Hello from Express Server!" });
});

app.get("/slow", async (req, res) => {
  try {
    const timeTaken = await doSomeHeavyTask();
    return res.json({
      status: "Success",
      message: `Heavy task completed in ${timeTaken}ms`,
    });
  } catch (error) {
    return res.status(500).json({
      status: "Error",
      message: "Internal Server Error",
    });
  }
});

app.get("/metrics", async (req, res) => {
  res.setHeader("Content-Type", client.register.contentType);
  const metrics = await client.register.metrics();
  res.send(metrics);
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
