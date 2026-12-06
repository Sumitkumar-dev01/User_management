import express from 'express';
import pingRouter from './ping.router';
import authRouter from "./auth.router";

const v1Router = express.Router();
import adminRouter from "./admin.router";
v1Router.use("/admins", adminRouter);


v1Router.use('/ping',  pingRouter);
v1Router.use("/auth", authRouter);

export default v1Router;

