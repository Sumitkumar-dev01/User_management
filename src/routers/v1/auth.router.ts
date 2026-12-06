import { Router } from "express";
import { login } from "../../controllers/auth.controller";
import { validateRequestBody } from "../../validators";
import { loginSchema } from "../../validators/auth.validator";

import { authenticate } from "../../middlewares/auth.middleware";
import { getMe } from "../../controllers/auth.controller";

import { authorize } from "../../middlewares/role.middleware";
import {
    registerUser
} from "../../controllers/user.controller";

import {
    registerUserSchema
} from "../../validators/user.validator";
const authRouter = Router();

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login to the application
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: superadmin@example.com
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Invalid credentials
 *       403:
 *         description: Account is inactive
 *       500:
 *         description: Internal server error
 */

authRouter.post(
    "/login",
    validateRequestBody(loginSchema),
    login
);



/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get authenticated user
 *     tags: [Authentication]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Account is inactive
 */

authRouter.get("/me", authenticate, getMe);

/**
 * @swagger
 * /auth/super-admin-test:
 *   get:
 *     summary: Test Super Admin authorization
 *     tags: [Authentication]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Access granted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */

authRouter.get(
    "/super-admin-test",
    authenticate,
    authorize("SUPER_ADMIN"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Super Admin access granted",
            data: req.user
        });
    }
);


authRouter.post(
    "/register",
    validateRequestBody(registerUserSchema),
    registerUser
);


/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new User
 *     description: Public registration API for regular Users.
 *     tags: [Authentication]
 *     security: []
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
 *                 example: Amit Kumar
 *               email:
 *                 type: string
 *                 format: email
 *                 example: amit@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Amit@123
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Invalid request data
 *       409:
 *         description: Email already exists
 *       500:
 *         description: Internal server error
 */

export default authRouter;


