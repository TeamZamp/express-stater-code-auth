import express from "express";
import type { Application } from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
dotenv.config();

const app: Application = express();
//global middlewares
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

export { app };
