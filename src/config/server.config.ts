// This file contains all the basic configuration logic for the app server to work
import dotenv from 'dotenv';



type ServerConfig = {
    PORT: number
    DATABASE_URL: string
    JWT_SECRET: string;
    REDIS_URL: string;
    FRONTEND_URL :string,
    NODE_ENV:string
}

function loadEnv() {
    dotenv.config();
    console.log(`Environment variables loaded`);
}

loadEnv();

export const serverConfig: ServerConfig = {
    PORT: Number(process.env.PORT) || 3001,
    DATABASE_URL : String(process.env.DATABASE_URL),
    JWT_SECRET: process.env.JWT_SECRET || "",
    REDIS_URL: process.env.REDIS_URL || "",
    FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
    NODE_ENV: process.env.NODE_ENV || "development",
};
