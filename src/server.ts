import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { corsOptions, logger, serverConfig, swaggerSpec } from "./config";
import { attachCorrelationIdMiddleware, errorHandler, notFoundHandler } from "./middlewares/index.middleware";
import { v1Router, v2Router } from "./routers";

const app = express();

app.use(attachCorrelationIdMiddleware);
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/v1", v1Router);
app.use("/api/v2", v2Router);

app.get("/", (_req, res) => {
    res.send("hey server is running at localhost:3000");
});

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(serverConfig.PORT, () => {
    logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
    logger.info("Press Ctrl+C to stop the server.");
});
