import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware";
import { authorize } from "../../middlewares/role.middleware";
import { validateRequestBody } from "../../validators";
import { createAdminSchema } from "../../validators/admin.validator";
import {
    createAdmin,
    getAllAdmins
} from "../../controllers/admin.controller";


const adminRouter = Router();
adminRouter.get("/", getAllAdmins);

adminRouter.use(
    authenticate,
    authorize("SUPER_ADMIN")
);

adminRouter.post(
    "/",
    validateRequestBody(createAdminSchema),
    createAdmin
);

/**
 * @swagger
 * /admins:
 *   post:
 *     summary: Create a new Admin
 *     description: Only Super Admin can create an Admin account.
 *     tags: [Admin Management]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rahul Kumar
 *               email:
 *                 type: string
 *                 format: email
 *                 example: rahul@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Rahul@123
 *     responses:
 *       201:
 *         description: Admin created successfully
 *       400:
 *         description: Invalid input or email already exists
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       500:
 *         description: Internal server error
 */


/**
 * @swagger
 * /admins:
 *   get:
 *     summary: Get all Admins
 *     description: Fetch Admins with pagination, search and filtering.
 *     tags: [Admin Management]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Admins fetched successfully
 *       400:
 *         description: Invalid query parameters
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       500:
 *         description: Internal server error
 */

export default adminRouter;