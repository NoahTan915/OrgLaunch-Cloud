"use server";
import { db } from "@/lib/database/db";
import { SignInSchema } from "@/types";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { sendEmail } from "@/lib/sendGrid";
import { logger } from "@/utils/logger";
import { addFreeTrialSubscription } from "@/lib/lucia/auth";

const generateMagicLink = async (email: string, userId: string) => {
  const token = jwt.sign({ email: email, userId }, process.env.JWT_SECRET!, {
    expiresIn: "5m",
  });

  const url = `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/magic-link?token=${token}`;

  return {
    success: true,
    message: "Magic link generated successfully",
    data: {
      token,
      url,
    },
  };
};

export const signIn = async (values: z.infer<typeof SignInSchema>) => {
  try {
    SignInSchema.parse(values);

    const existedUser = await db.user.findUnique({
      where: { email: values.email },
    });

    if (existedUser) {
      const res = await generateMagicLink(values.email, existedUser.id);

      await Promise.all([
        db.magicLink.create({
          data: {
            userId: existedUser.id,
            token: res.data.token,
          },
        }),
        sendEmail({
          to: values.email,
          subject: "signup link",
          html: `<div>click to sign up ${res.data.url}</div>`,
        }),
      ]);
    } else {
      const user = await db.user.create({
        data: {
          email: values.email,
        },
      });

      const organizationName = values.email.split("@")[0];
      const slug = organizationName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      const res = await generateMagicLink(values.email, user.id);
      console.log(res);

      await Promise.all([
        db.organization.create({
          data: {
            name: `${organizationName}'s Organization`,
            slug: `${slug}-${Date.now()}`,
            members: {
              connect: { id: user.id },
            },
          },
        }),
        db.magicLink.create({
          data: {
            userId: user.id,
            token: res.data.token,
          },
        }),
        addFreeTrialSubscription(db, user.id),
        sendEmail({
          to: values.email,
          subject: "signup link",
          html: `<div>click to sign up ${res.data.url}</div>`,
        }),
      ]);
    }

    return {
      success: true,
      message: "Magic link sent successfully",
      data: null,
    };
  } catch (error: any) {
    logger({
      message: "Failed to sign in",
      context: error,
    }).error();
    return {
      success: false,
      message: error?.message,
      data: null,
    };
  }
};
