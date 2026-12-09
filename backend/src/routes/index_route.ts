import express from "express";
import userRouter from "./user_route";
import depositRouter from "./deposit_route";
import advanceRouter from "./advance_route";
import { updateRepaymentResult } from "../controllers/advance_controller";

const indexRouter = express.Router();

indexRouter.use("/users", userRouter);
indexRouter.use("/users", depositRouter);
indexRouter.use("/users", advanceRouter);
indexRouter.post("/advances/:id/repayment-result", updateRepaymentResult);

export default indexRouter;
