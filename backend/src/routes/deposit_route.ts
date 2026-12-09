import express from "express";
import { uploadCsv, uploadDeposits } from "../controllers/deposit_controller";

const depositRouter = express.Router();

depositRouter.post("/:id/upload", uploadCsv, uploadDeposits);

export default depositRouter;
