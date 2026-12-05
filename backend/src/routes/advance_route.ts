import express from "express";
import {getAdvanceLimit,requestAdvance,getAdvanceHistory} from "../controllers/advance_controller";

const advanceRouter = express.Router();

advanceRouter.get("/api/users/:id/limit", getAdvanceLimit);

advanceRouter.post("/api/users/:id/advances", requestAdvance);

advanceRouter.get("/api/users/:id/advances", getAdvanceHistory);

export default advanceRouter;
