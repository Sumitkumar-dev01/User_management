import type { CookieOptions, RequestHandler, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { serverConfig } from "../config";
import { limitLoginAttempts } from "../middlewares/index.middleware";
import { enqueuePasswordReset } from "../producers";
import { AuthService, accessTokenLifetimeSeconds, resetAccountPassword } from "../services";
import { UnauthorizedError } from "../utils/errors";

const authService = new AuthService();

const accessCookie: CookieOptions = {
    httpOnly: true,
    secure: serverConfig.NODE_ENV === "production",
    sameSite: "strict",
    path: "/"
};

const refreshCookie: CookieOptions = { ...accessCookie, path: "/api/v1/auth" };

function setAuthCookies(res: Response, session: Awaited<ReturnType<AuthService["refresh"]>>) {
    res.setHeader("Cache-Control", "no-store");
    res.cookie("accessToken", session.accessToken, {
        ...accessCookie,
        maxAge: accessTokenLifetimeSeconds * 1000
    });
    res.cookie("refreshToken", session.refreshToken, {
        ...refreshCookie,
        expires: session.refreshExpiresAt
    });
}

function clearAuthCookies(res: Response) {
    res.setHeader("Cache-Control", "no-store");
    res.clearCookie("accessToken", accessCookie);
    res.clearCookie("refreshToken", refreshCookie);
}

export const login: RequestHandler = async (req, res) => {
    const { email, password } = req.body;
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const result = await limitLoginAttempts(ip, () => authService.login(email, password));

    setAuthCookies(res, result);
    res.status(StatusCodes.OK).json({
        success: true,
        message: "Login successful",
        data: { user: result.user }
    });
};

export const refresh: RequestHandler = async (req, res) => {
    try {
        const result = await authService.refresh(req.cookies?.refreshToken);
        setAuthCookies(res, result);
        res.status(StatusCodes.OK).json({
            success: true,
            message: "Session refreshed successfully"
        });
    } catch (error) {
        if (error instanceof UnauthorizedError) clearAuthCookies(res);
        throw error;
    }
};

export const getMe: RequestHandler = (req, res) => {
    res.status(StatusCodes.OK).json({
        success: true,
        message: "User fetched successfully",
        data: req.user
    });
};

export const logout: RequestHandler = async (req, res) => {
    await authService.logout(req.cookies?.refreshToken);
    clearAuthCookies(res);
    res.status(StatusCodes.OK).json({
        success: true,
        message: "Logout successful"
    });
};

export const forgotPassword: RequestHandler = async (req, res) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    await enqueuePasswordReset(req.body.email, ip);
    res.setHeader("Cache-Control", "no-store");
    res.status(StatusCodes.ACCEPTED).json({
        success: true,
        message: "If an active account exists with that email, a password reset link will be sent."
    });
};

export const resetPassword: RequestHandler = async (req, res) => {
    await resetAccountPassword(req.body.token, req.body.password);
    clearAuthCookies(res);
    res.status(StatusCodes.OK).json({ success: true, message: "Password reset successfully. Sign in again." });
};
