import type { CorsOptions } from "cors";

import { serverConfig } from "./server.config";

const allowedOrigins = serverConfig.FRONTEND_URL
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

export const corsOptions: CorsOptions = {

    origin: (origin, callback) => {

        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(null, false);
    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Correlation-ID"
    ],

    exposedHeaders: [
        "X-Correlation-ID"
    ],

    optionsSuccessStatus: 204,

    maxAge: 600
};