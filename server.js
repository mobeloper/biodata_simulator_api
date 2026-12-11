import * as dotenv from "dotenv";
dotenv.config();
// Keep dotenv import and config before everything else


//import express, { Application, Request, Response } from "express";
import express from "express";
import cors from "cors";
import mountRoutes from "./routes/api.routes.js";
import { createMllpListener } from "./formatters/hl7v2/mllp.js";
import { mountMcpHttp } from "./mcp/http.js";

//const express = require("express");
//const cors = require("cors");

const app = express();
//const app: Application = express();


//global.__basedir = __dirname;

var corsOptions = {
origin: (process.env.CORS_ORIGINS || "http://localhost:4200").split(",")
};

//app.use(helmet()); // needs to come before any route declaration, including cors()

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors(corsOptions));

mountRoutes(app);
// Optional remote MCP endpoint (POST /mcp). Off by default; set MCP_HTTP=true, and MCP_TOKEN to require a bearer token.
if (process.env.MCP_HTTP === "true") mountMcpHttp(app);
//module.exports = app;

// const db = require("./app/models");

// //Connect to MongoDB database
// //TODO:
// // register to mongodb and get user/password to put in .env file

// db.mongoose
// .connect(db.url, {
//  useNewUrlParser: true,
//   useUnifiedTopology: true
// })
// .then(() => {
//   console.log("Connected to the database");
// })
// .catch(error => {
//   console.log("Cannot connect to the database", error);
//   process.exit();
// });



//Default route
app.get("/", (req, res) => {
  res.json({ message: "Simpl Healthcare Health and Medical Data Simulator" });

});

//app.use(errorHandler);

//require("./routes/api.routes")(app);

const PORT = process.env.PORT || 8080;

// app.listen(PORT, () => {
//   console.log(`[server]: API server is running on port ${PORT}.`);
// });

app.listen(PORT, async () => {
  // initialize connection to the databases
  //await initDB();
  console.log(`[server]: API server is running on port ${PORT}.`);
});

// Optional HL7 v2 MLLP listener (acknowledges every message). Enable with MLLP_PORT, e.g. MLLP_PORT=2575.
if (process.env.MLLP_PORT) {
  createMllpListener({
    port: Number(process.env.MLLP_PORT),
    host: process.env.MLLP_HOST || "127.0.0.1",
    onMessage: () => console.log("[hl7]: message received, ACK sent"),
  }).then(() => console.log(`[hl7]: MLLP listener on ${process.env.MLLP_HOST || "127.0.0.1"}:${process.env.MLLP_PORT}`))
    .catch((e) => console.error("[hl7]: MLLP listener failed:", e.message));
}
