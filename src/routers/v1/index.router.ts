import express from 'express';
import pingRouter from './ping.router';
import authRouter from "./auth.router";

import profileRouter from "./profile.router";

const v1Router = express.Router();
v1Router.use("/profile", profileRouter);
import adminRouter from "./admin.router";
v1Router.use("/admins", adminRouter);
import userRouter from "./user.router";
v1Router.use("/users", userRouter);

v1Router.use('/ping',  pingRouter);
v1Router.use("/auth", authRouter);

export default v1Router;

