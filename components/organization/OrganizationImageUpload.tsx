"use client";

import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "@/components/ui/use-toast";
import { useTranslations } from "next-intl";
import {
  Loader2,
  Upload,
  X,
  Image as ImageIcon,
  Camera,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { mutate } from "swr";
import { cn } from "@/lib/utils";

interface OrganizationImageUploadProps {
  type: "logo" | "cover";
  currentImageUrl?: string | null;
  onUploadComplete?: (url: string) => void;
}

export function OrganizationImageUpload({
  type,
  currentImageUrl,
  onUploadComplete,
}: OrganizationImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    currentImageUrl || null
  );
  const t = useTranslations("Organization");

  const maxFileSize = type === "logo" ? 2 * 1024 * 1024 : 5 * 1024 * 1024;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: async (acceptedFiles) => {
      try {
        const file = acceptedFiles[0];
        if (!file) return;

        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl(objectUrl);

        setIsUploading(true);
        setUploadSuccess(false);
        const formData = new FormData();
        formData.append("file", file);

        const endpoint =
          type === "logo"
            ? "/api/organization/logo"
            : "/api/organization/cover";

        const response = await fetch(endpoint, {
          method: "POST",
          body: formData,
          credentials: "include",
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to upload ${type}: ${response.status}`);
        }

        const data = await response.json();
        const imageUrl = type === "logo" ? data.logo : data.coverImage;

        setPreviewUrl(imageUrl);
        onUploadComplete?.(imageUrl);
        setUploadSuccess(true);

        mutate("/api/organization");

        toast({
          title: t("uploadSuccess"),
          description: t(`${type}Uploaded`),
        });

        setTimeout(() => setUploadSuccess(false), 3000);
      } catch (error) {
        setPreviewUrl(currentImageUrl || null);
        toast({
          title: t("uploadError"),
          description:
            error instanceof Error ? error.message : t("unexpectedError"),
          variant: "destructive",
        });
      } finally {
        setIsUploading(false);
      }
    },
    maxSize: maxFileSize,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp"],
    },
    onDropRejected: (rejectedFiles) => {
      const error = rejectedFiles[0]?.errors[0];
      if (error?.code === "file-too-large") {
        toast({
          title: t("uploadError"),
          description: t("fileTooLarge", {
            maxSize: Math.round(maxFileSize / (1024 * 1024)),
          }),
          variant: "destructive",
        });
      } else {
        toast({
          title: t("uploadError"),
          description: t("invalidFileType"),
          variant: "destructive",
        });
      }
    },
  });

  const removeImage = () => {
    setPreviewUrl(null);
    setUploadSuccess(false);
  };

  const isLogo = type === "logo";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
            {isLogo ? (
              <>
                <Camera className="h-4 w-4 text-gray-500" />
                {t("organizationLogo")}
              </>
            ) : (
              <>
                <ImageIcon className="h-4 w-4 text-gray-500" />
                {t("organizationCover")}
              </>
            )}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {isLogo ? t("logoHint") : t("coverHint")}
          </p>
        </div>
        {previewUrl && (
          <Button
            variant="ghost"
            size="sm"
            onClick={removeImage}
            disabled={isUploading}
            className="text-gray-500 hover:text-red-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {previewUrl ? (
        <div className="relative group">
          <div
            className={cn(
              "relative overflow-hidden rounded-xl border-2 transition-all duration-300",
              isLogo
                ? "w-32 h-32 border-gray-200 dark:border-gray-700"
                : "w-full h-48 border-gray-200 dark:border-gray-700",
              uploadSuccess && "border-green-500 dark:border-green-400"
            )}
          >
            <Image
              src={previewUrl}
              alt={type}
              fill
              className={cn(
                "object-cover transition-transform duration-300 group-hover:scale-105",
                isUploading && "opacity-50"
              )}
            />
            {isUploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                <div className="bg-white dark:bg-gray-800 p-3 rounded-full">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              </div>
            )}
            {uploadSuccess && (
              <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center animate-pulse">
                <div className="bg-green-500 p-2 rounded-full">
                  <Check className="h-5 w-5 text-white" />
                </div>
              </div>
            )}
          </div>

          {!isUploading && !uploadSuccess && (
            <div
              {...getRootProps()}
              className={cn(
                "absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl flex items-center justify-center cursor-pointer"
              )}
            >
              <input {...getInputProps()} />
              <div className="text-center">
                <Upload className="h-8 w-8 text-white mx-auto mb-2" />
                <p className="text-sm text-white font-medium">
                  {t("replaceImage")}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer",
            isLogo ? "w-32 h-32" : "w-full h-48",
            isDragActive
              ? "border-primary bg-primary/5 scale-[1.02]"
              : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 bg-gray-50 dark:bg-gray-900/50"
          )}
        >
          <input {...getInputProps()} />
          <div className="h-full flex flex-col items-center justify-center p-4">
            {isUploading ? (
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            ) : (
              <>
                <div
                  className={cn(
                    "p-3 rounded-full mb-3 transition-colors",
                    isDragActive
                      ? "bg-primary/20"
                      : "bg-gray-100 dark:bg-gray-800"
                  )}
                >
                  <Upload
                    className={cn(
                      "h-6 w-6 transition-colors",
                      isDragActive
                        ? "text-primary"
                        : "text-gray-400 dark:text-gray-500"
                    )}
                  />
                </div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 text-center">
                  {isDragActive
                    ? t("dropImage")
                    : isLogo
                    ? t("uploadLogo")
                    : t("uploadCover")}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {t("maxFileSize", {
                    maxSize: Math.round(maxFileSize / (1024 * 1024)),
                  })}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
