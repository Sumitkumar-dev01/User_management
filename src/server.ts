import express from 'express';
import { serverConfig } from './config';
import v1Router from './routers/v1/index.router';
import v2Router from './routers/v2/index.router';
import { appErrorHandler, genericErrorHandler } from './middlewares/error.middleware';
import logger from './config/logger.config';
import { attachCorrelationIdMiddleware } from './middlewares/correlation.middleware';
const app = express();

app.use(express.json());

import cookieParser from "cookie-parser";
app.use(express.json());
app.use(cookieParser());
app.use(attachCorrelationIdMiddleware);
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.config";

import cors from "cors";

import { corsOptions } from "./config/cors.config";

app.use(cors(corsOptions));

app.use(express.json());

app.use(cookieParser());

app.use(attachCorrelationIdMiddleware);

app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
);



/**
 * Registering all the routers and their corresponding routes with out app server object.
 */

app.use(attachCorrelationIdMiddleware);
app.use('/api/v1', v1Router);
app.use('/api/v2', v2Router); 


/**
 * Add the error handler middleware
 */

app.use(appErrorHandler);
app.use(genericErrorHandler);


app.listen(serverConfig.PORT, () => {
    logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
    logger.info(`Press Ctrl+C to stop the server.`);
    console.log(`server is running on the port ${serverConfig.PORT}`)

});
