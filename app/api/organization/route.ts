import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import { z } from "zod";
import { logger } from "@/utils/logger";

const updateOrganizationSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
  website: z.string().url().optional().nullable().or(z.literal("")),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().max(20).optional().nullable(),
  address: z.string().max(200).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  country: z.string().max(100).optional().nullable(),
  postalCode: z.string().max(20).optional().nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userWithOrg = await db.user.findUnique({
      where: { id: user.id },
      include: { organization: true },
    });

    if (!userWithOrg?.organization) {
      return NextResponse.json({ organization: null });
    }

    return NextResponse.json({ organization: userWithOrg.organization });
  } catch (error) {
    logger({
      message: "Error fetching organization",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to fetch organization" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validatedData = updateOrganizationSchema.parse(body);

    const userWithOrg = await db.user.findUnique({
      where: { id: user.id },
      include: { organization: true },
    });

    if (!userWithOrg?.organizationId) {
      const slug = validatedData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      const organization = await db.organization.create({
        data: {
          name: validatedData.name,
          description: validatedData.description || null,
          slug: `${slug}-${Date.now()}`,
          website: validatedData.website || null,
          email: validatedData.email || null,
          phone: validatedData.phone || null,
          address: validatedData.address || null,
          city: validatedData.city || null,
          country: validatedData.country || null,
          postalCode: validatedData.postalCode || null,
          members: {
            connect: { id: user.id },
          },
        },
      });

      return NextResponse.json({ organization });
    }

    const organization = await db.organization.update({
      where: { id: userWithOrg.organizationId },
      data: {
        name: validatedData.name,
        description: validatedData.description || null,
        website: validatedData.website || null,
        email: validatedData.email || null,
        phone: validatedData.phone || null,
        address: validatedData.address || null,
        city: validatedData.city || null,
        country: validatedData.country || null,
        postalCode: validatedData.postalCode || null,
      },
    });

    return NextResponse.json({ organization });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid data", details: error.errors },
        { status: 400 }
      );
    }
    logger({
      message: "Error updating organization",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to update organization" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validatedData = updateOrganizationSchema.parse(body);

    const userWithOrg = await db.user.findUnique({
      where: { id: user.id },
      select: { organizationId: true },
    });

    if (userWithOrg?.organizationId) {
      return NextResponse.json(
        { error: "Organization already exists" },
        { status: 400 }
      );
    }

    const slug = validatedData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const organization = await db.organization.create({
      data: {
        name: validatedData.name,
        description: validatedData.description || null,
        slug: `${slug}-${Date.now()}`,
        website: validatedData.website || null,
        email: validatedData.email || null,
        phone: validatedData.phone || null,
        address: validatedData.address || null,
        city: validatedData.city || null,
        country: validatedData.country || null,
        postalCode: validatedData.postalCode || null,
        members: {
          connect: { id: user.id },
        },
      },
    });

    return NextResponse.json({ organization }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid data", details: error.errors },
        { status: 400 }
      );
    }
    logger({
      message: "Error creating organization",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to create organization" },
      { status: 500 }
    );
  }
}
