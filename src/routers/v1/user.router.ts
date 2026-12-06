import { Router } from "express";

import {
    createUser
} from "../../controllers/user.controller";

import {
    authenticate
} from "../../middlewares/auth.middleware";

import {
    authorize
} from "../../middlewares/role.middleware";

import {
    validateRequestBody
} from "../../validators";

import {
    registerUserSchema
} from "../../validators/user.validator";

const userRouter = Router();

// Protect all User Management APIs

userRouter.use(
    authenticate,
    authorize("ADMIN")
);

// Create User by Admin

userRouter.post(
    "/",
    validateRequestBody(registerUserSchema),
    createUser
);


/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create User by Admin
 *     description: Allows an authenticated Admin to create a regular User account.
 *     tags: [User Management]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rohit Kumar
 *               email:
 *                 type: string
 *                 format: email
 *                 example: rohit@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Rohit@123
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       409:
 *         description: Email already exists
 *       500:
 *         description: Internal server error
 */
export default userRouter;


