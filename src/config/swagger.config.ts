import swaggerJsdoc from "swagger-jsdoc";
import { serverConfig } from "./server.config";

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: "3.0.3",

        info: {
            title: "User Management System",
            version: "1.0.0",
            description: "Role-based User Management System APIs"
        },

        servers: [
            {
                url: `http://localhost:${serverConfig.PORT}/api/v1`,
                description: "Development Server"
            }
        ],

        components: {
            securitySchemes: {
                cookieAuth: {
                    type: "apiKey",
                    in: "cookie",
                    name: "accessToken"
                }
            }
        }
    },

    apis: ["./src/routers/**/*.ts"]
};

export const swaggerSpec = swaggerJsdoc(options);