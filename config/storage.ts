import { S3Client } from "@aws-sdk/client-s3";
import env from "@/lib/env";

// Cloudflare R2 endpoint format: https://<accountid>.r2.cloudflarestorage.com
const getR2Endpoint = () => {
  // If URL already contains r2.cloudflarestorage.com, it's the API endpoint
  if (env.CLOUDFLARE_URL?.includes("r2.cloudflarestorage.com")) {
    return env.CLOUDFLARE_URL;
  }
  // Otherwise, build endpoint from account ID
  if (env.CLOUDFLARE_ACCOUNT_ID) {
    return `https://${env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  }
  // Fallback to provided URL
  return env.CLOUDFLARE_URL;
};

export const R2 = new S3Client({
  region: "auto", // R2 uses "auto" as region
  endpoint: getR2Endpoint(),
  credentials: {
    accessKeyId: env.CLOUDFLARE_ACCESS_KEY,
    secretAccessKey: env.CLOUDFLARE_SECRET_KEY,
  },
  forcePathStyle: false, // Important for R2
});
