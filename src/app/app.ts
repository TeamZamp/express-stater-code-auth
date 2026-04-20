import express from "express";
import type { Application } from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { errorHandeller } from "../middleware/error.middleware";
import { router } from "../routes";
dotenv.config();

const app: Application = express();
//global middlewares
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

//routes v1
app.use("/api/v1", router);
app.use(errorHandeller);

export { app };
