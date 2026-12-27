import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { BadRequestError, NotFoundError } from "../utils/errors";
import { accountRegistrationSchema } from "../validators/account-registration.validator";

const profileFields = {
    name: true, email: true, phone: true, city: true, country: true,
    profilePhoto: { select: { userId: true } }
} as const;

const location = z.string().trim().min(1).max(80).nullable().optional();
const profileUpdate = accountRegistrationSchema.pick({ name: true }).partial().extend({
    phone: z.string().trim().regex(/^\+?[0-9][0-9 ().-]{5,29}$/).nullable().optional(),
    city: location,
    country: location
}).refine(data => Object.keys(data).length > 0, "Provide a profile field to update.");

function profileResponse({ profilePhoto, ...details }: Awaited<ReturnType<typeof readProfile>>) {
    return { ...details, hasPhoto: Boolean(profilePhoto) };
}

function readProfile(id: number) {
    return prisma.user.findUniqueOrThrow({ where: { id }, select: profileFields });
}

export const getProfile: RequestHandler = async (req, res) => {
    res.json({ data: profileResponse(await readProfile(req.user!.id)) });
};

export const updateProfile: RequestHandler = async (req, res) => {
    const data = profileUpdate.parse(req.body);
    const profile = await prisma.user.update({
        where: { id: req.user!.id }, data, select: profileFields
    });
    res.json({ data: profileResponse(profile) });
};

export const getProfilePhoto: RequestHandler = async (req, res) => {
    const photo = await prisma.profilePhoto.findUnique({ where: { userId: req.user!.id } });
    if (!photo) throw new NotFoundError("No profile photo has been uploaded.");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", photo.contentType);
    res.send(Buffer.from(photo.bytes));
};

export const uploadProfilePhoto: RequestHandler = async (req, res) => {
    const bytes: unknown = req.body;
    const contentType = req.get("Content-Type");
    if (!Buffer.isBuffer(bytes) || !bytes.length) {
        throw new BadRequestError("Upload a JPEG or PNG image up to 1 MB.");
    }
    const png = contentType === "image/png" && bytes.length >= 45 &&
        bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) &&
        bytes.subarray(-12).equals(Buffer.from("0000000049454e44ae426082", "hex"));
    const jpeg = contentType === "image/jpeg" && bytes.length >= 8 &&
        bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")) &&
        bytes.subarray(-2).equals(Buffer.from("ffd9", "hex"));
    if (!png && !jpeg) throw new BadRequestError("The file must match its JPEG or PNG content type.");

    const userId = req.user!.id;
    const photo = { bytes: Uint8Array.from(bytes), contentType: png ? "image/png" : "image/jpeg" };
    await prisma.profilePhoto.upsert({
        where: { userId }, create: { userId, ...photo }, update: photo
    });
    res.status(204).end();
};

export const removeProfilePhoto: RequestHandler = async (req, res) => {
    await prisma.profilePhoto.deleteMany({ where: { userId: req.user!.id } });
    res.status(204).end();
};
