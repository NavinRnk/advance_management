import express from "express";
import {
    getAdvanceLimit,
    getAdvanceHistory,
    requestAdvance
} from "../controllers/advance_controller";

const advanceRouter = express.Router();

advanceRouter.get("/:id/limit", getAdvanceLimit);
advanceRouter.post("/:id/advances", requestAdvance);
advanceRouter.get("/:id/advances", getAdvanceHistory);


export default advanceRouter;
