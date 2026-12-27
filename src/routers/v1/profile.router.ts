import { Router, raw } from "express";
import { getProfile, updateProfile, getProfilePhoto, uploadProfilePhoto, removeProfilePhoto } from "../../controllers/index.controller";
import { authenticate } from "../../middlewares/index.middleware";
import { ForbiddenError } from "../../utils/errors";

const profileRouter = Router();

profileRouter.use(authenticate, (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.user?.role !== "USER" && req.user?.role !== "ADMIN") {
        return next(new ForbiddenError("Self-service profiles are available to users and administrators."));
    }
    next();
});

profileRouter.get("/", getProfile);
profileRouter.patch("/", updateProfile);
profileRouter.get("/photo", getProfilePhoto);
profileRouter.put("/photo", raw({ type: ["image/jpeg", "image/png"], limit: "1mb", inflate: false }), uploadProfilePhoto);
profileRouter.delete("/photo", removeProfilePhoto);

export default profileRouter;
