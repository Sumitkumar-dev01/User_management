import { Router } from "express";
import { listActivity, reactivateAccount, createUser, deactivateUser, getUsers, updateUser } from "../../controllers/index.controller";
import { authenticate, authorize } from "../../middlewares/index.middleware";
import { registerUserSchema, validateRequestBody } from "../../validators";

const userRouter = Router();

// Protect all User Management APIs

userRouter.use(
    authenticate,
    authorize("MANAGE_USERS")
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
 *                 minLength: 2
 *                 maxLength: 20
 *                 description: Letters and spaces only. Length is checked after trimming leading and trailing spaces.
 *                 example: Rohit Kumar
 *               email:
 *                 type: string
 *                 format: email
 *                 example: rohit@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 maxLength: 15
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
/**
 * @swagger
 * /users:
 *   get:
 *     summary: List regular users
 *     tags: [User Management]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 100, default: 10 } }
 *       - { in: query, name: search, schema: { type: string, maxLength: 100 } }
 *       - { in: query, name: isActive, schema: { type: boolean } }
 *       - { in: query, name: sortOrder, schema: { type: string, enum: [asc, desc], default: desc } }
 *     responses:
 *       200:
 *         description: A page of regular users and pagination metadata
 *       400:
 *         description: Invalid query parameters
 *       401:
 *         description: Authentication required
 *       403:
 *         description: User management permission required
 *
 * /users/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: integer, minimum: 1 } }
 *   patch:
 *     summary: Update a regular user's name or email
 *     tags: [User Management]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             additionalProperties: false
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 20, description: Letters and spaces only. Length is checked after trimming leading and trailing spaces. }
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: User updated
 *       400:
 *         description: Invalid user ID or update data
 *       401:
 *         description: Authentication required
 *       403:
 *         description: User management permission required
 *       404:
 *         description: Regular user not found
 *       409:
 *         description: Email already in use
 *   delete:
 *     summary: Deactivate a regular user
 *     tags: [User Management]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User deactivated
 *       400:
 *         description: Invalid user ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: User management permission required
 *       404:
 *         description: Regular user not found
 */
userRouter.get("/", getUsers);
userRouter.get("/activity", listActivity("USER"));
userRouter.patch("/:id", updateUser);
userRouter.delete("/:id", deactivateUser);

userRouter.get("/:id/history", listActivity("USER", true));
userRouter.patch("/:id/reactivate", reactivateAccount("USER"));

export default userRouter;
