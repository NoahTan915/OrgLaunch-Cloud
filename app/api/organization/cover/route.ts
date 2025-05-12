import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/lucia";
import { db } from "@/lib/database/db";
import { CloudflareStorageService } from "@/lib/storage/CloudflareStorageService";
import { logger } from "@/utils/logger";

const storageService = new CloudflareStorageService();

export async function POST(req: NextRequest) {
  try {
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const userWithOrg = await db.user.findUnique({
      where: { id: user.id },
      select: { organizationId: true, organization: true },
    });

    if (!userWithOrg?.organizationId) {
      return NextResponse.json(
        { error: "No organization found" },
        { status: 404 }
      );
    }

    // Delete old cover if exists
    if (userWithOrg.organization?.coverImage) {
      try {
        const oldCoverPath = userWithOrg.organization.coverImage
          .split("/")
          .slice(-3)
          .join("/");
        await storageService.deleteFile(oldCoverPath);
      } catch (error) {
        logger({
          message: "Error deleting old cover",
          context: error,
        }).error();
      }
    }

    // Upload new cover
    const uploadResult = await storageService.uploadFile(file, {
      entityId: userWithOrg.organizationId,
      entityType: "organization-cover",
      createdBy: user.id,
    });

    // Update organization with new cover URL
    const organization = await db.organization.update({
      where: { id: userWithOrg.organizationId },
      data: { coverImage: uploadResult.url },
    });

    // Save document record
    await db.document.create({
      data: {
        fileName: uploadResult.newFileName,
        fileUrl: uploadResult.url,
        fileSize: uploadResult.size,
        mimeType: file.type,
        entityId: userWithOrg.organizationId,
        entityType: "organization-cover",
        createdBy: user.id,
      },
    });

    return NextResponse.json({ coverImage: uploadResult.url });
  } catch (error) {
    logger({
      message: "Error uploading cover image",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to upload cover image" },
      { status: 500 }
    );
  }
}
