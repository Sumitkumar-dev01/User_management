import { Router } from "express";
import { forgotPassword, getMe, login, logout, refresh, registerUser, resetPassword } from "../../controllers/index.controller";
import { authenticate, authorize } from "../../middlewares/index.middleware";
import { forgotPasswordSchema, loginSchema, registerUserSchema, resetPasswordSchema, validateRequestBody } from "../../validators";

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
 *       429:
 *         description: Too many login attempts from this IP address
 *         headers:
 *           Retry-After:
 *             description: Seconds to wait before retrying
 *             schema:
 *               type: integer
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
    authorize("MANAGE_ADMINS"),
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
 *                 minLength: 2
 *                 maxLength: 20
 *                 description: Letters and spaces only. Length is checked after trimming leading and trailing spaces.
 *                 example: Amit Kumar
 *               email:
 *                 type: string
 *                 format: email
 *                 example: amit@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 maxLength: 15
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


/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh the current login session
 *     description: Uses the refreshToken cookie and rotates both authentication cookies. No request body is required.
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Session refreshed
 *       401:
 *         description: Refresh session is missing, expired, revoked, or reused
 */
authRouter.post("/refresh", refresh);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout from the application
 *     description: Revokes the refresh session and clears both authentication cookies.
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Logout successful
 *       500:
 *         description: Internal server error
 */
authRouter.post("/logout", logout);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Request a password reset email
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       202: { description: Request accepted }
 *       400: { description: Invalid email }
 *       429: { description: Too many requests }
 *       503: { description: Password reset queue unavailable }
 * /auth/reset-password:
 *   post:
 *     summary: Set a new password using a one-time reset token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password]
 *             properties:
 *               token: { type: string }
 *               password: { type: string, format: password, minLength: 8, maxLength: 15 }
 *     responses:
 *       200: { description: Password reset and existing sessions revoked }
 *       400: { description: Invalid input or expired or used token }
 */
authRouter.post("/forgot-password", validateRequestBody(forgotPasswordSchema), forgotPassword);
authRouter.post("/reset-password", validateRequestBody(resetPasswordSchema), resetPassword);

export default authRouter;
