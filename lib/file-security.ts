import "server-only";

import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import type { ScanStatus } from "./store-types";

const execFileAsync = promisify(execFile);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PACKAGE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_SCREENSHOTS = 5;

const ALLOWED_PACKAGE_EXTS = new Set([
  ".apk",
  ".zip",
  ".gz",
  ".deb",
  ".exe",
  ".dmg",
  ".appimage",
  ".iso",
  ".pdf",
]);

const SAFE_STORED_FILENAME = /^[a-f0-9-]+(?:\.tar\.gz|\.[a-z0-9]{2,8})$/i;

export function detectImageExt(buffer: Buffer): ".png" | ".jpg" | ".webp" | null {
  if (buffer.length < 12) return null;
  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return ".png";
  }
  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return ".jpg";
  }
  // WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return ".webp";
  }
  return null;
}

export async function savePublicProductImage(
  file: File
): Promise<{ fileUrl: string } | { error: string }> {
  if (file.size <= 0) {
    return { error: "Uploaded image file is empty." };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "Product images must be 5 MB or smaller." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExt(buffer);
  if (!ext) {
    return { error: "Product images must be valid PNG, JPG, or WEBP files." };
  }

  const dir = path.join(process.cwd(), "uploads", "products");
  fs.mkdirSync(dir, { recursive: true });
  const filename = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(dir, filename);
  fs.writeFileSync(fullPath, buffer, { mode: 0o644 });

  return { fileUrl: `/api/uploads/products/${filename}` };
}

function looksLikeDisguisedWebScript(buffer: Buffer): boolean {
  const head = buffer
    .subarray(0, Math.min(buffer.length, 512))
    .toString("utf8")
    .trimStart()
    .toLowerCase();
  return (
    head.startsWith("<!doctype html") ||
    head.startsWith("<html") ||
    head.startsWith("<svg") ||
    head.startsWith("<script") ||
    head.startsWith("<?php")
  );
}

function validatePackageSignature(ext: string, buffer: Buffer): boolean {
  if (buffer.length === 0) return false;
  if (looksLikeDisguisedWebScript(buffer)) return false;

  if (ext === ".zip" || ext === ".apk") {
    // ZIP/APK local file header (PK\x03\x04) or empty archive (PK\x05\x06)
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07)
    );
  }
  if (ext === ".tar.gz" || ext === ".gz") {
    return buffer.length >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b;
  }
  if (ext === ".pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (ext === ".deb") {
    return buffer.subarray(0, 8).toString("ascii") === "!<arch>\n";
  }
  if (ext === ".exe") {
    return buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a;
  }
  // .dmg, .appimage, .iso vary by format headers; non-empty & non-script verified above
  return true;
}

/**
 * Runs ClamAV (`clamscan`) if installed on the host. Never executes the uploaded file.
 * If ClamAV is not installed on the host, transparently reports `scanner_unavailable`
 * so administrators know manual/external scanning is required before approval.
 */
async function scanQuarantinedFile(
  filePath: string
): Promise<{ status: ScanStatus; details: string }> {
  try {
    await execFileAsync("clamscan", ["--no-summary", "--infected", filePath], {
      timeout: 30_000,
    });
    return {
      status: "clean",
      details: "Scanned with host ClamAV (no threats detected).",
    };
  } catch (err) {
    const error = err as { code?: number | string; stdout?: string };
    if (error.code === "ENOENT") {
      return {
        status: "scanner_unavailable",
        details:
          "ClamAV (clamscan) is not installed on this host. File remains quarantined until verified and approved by an administrator.",
      };
    }
    if (error.code === 1) {
      return {
        status: "flagged",
        details: (error.stdout || "ClamAV detected a potential threat.").trim(),
      };
    }
    return {
      status: "pending_scan",
      details: "Automated scan did not complete; manual security review required.",
    };
  }
}

export interface StoredSoftwareArtifact {
  originalFilename: string;
  storageZone: "quarantine" | "approved";
  storageFilename: string;
  fileSizeBytes: number;
  sha256Hash: string;
  scanStatus: ScanStatus;
  scanDetails: string;
}

/**
 * Validates, hashes, scans, and stores an uploaded installer file.
 * Files are ALWAYS written with non-executable permissions (0o640) and are
 * stored in `uploads/quarantine/` by default unless explicitly published by an admin.
 */
export async function storeUploadedSoftwarePackage(
  file: File,
  options?: { directApproveForAdmin?: boolean }
): Promise<{ artifact: StoredSoftwareArtifact } | { error: string }> {
  if (file.size <= 0) {
    return { error: "Uploaded installation file is empty." };
  }
  if (file.size > MAX_PACKAGE_BYTES) {
    return { error: "Uploaded installation file must be 25 MB or smaller." };
  }

  const cleanOriginalName = path.basename(file.name || "package").slice(0, 200);
  const lowerName = cleanOriginalName.toLowerCase();
  const ext = lowerName.endsWith(".tar.gz")
    ? ".tar.gz"
    : path.extname(lowerName);

  if (!ALLOWED_PACKAGE_EXTS.has(ext === ".tar.gz" ? ".gz" : ext)) {
    return {
      error:
        "Unsupported file type. Allowed formats: .apk, .zip, .tar.gz, .deb, .exe, .dmg, .appimage, .iso, .pdf.",
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validatePackageSignature(ext, buffer)) {
    return {
      error:
        "The uploaded file content does not match its declared format or failed security validation.",
    };
  }

  const sha256Hash = crypto.createHash("sha256").update(buffer).digest("hex");
  const storageFilename = `${crypto.randomUUID()}${ext}`;

  // Always write to quarantine first for scanning (never executable)
  const quarantineDir = path.join(process.cwd(), "uploads", "quarantine");
  fs.mkdirSync(quarantineDir, { recursive: true });
  const quarantinePath = path.join(quarantineDir, storageFilename);
  fs.writeFileSync(quarantinePath, buffer, { mode: 0o640 });

  const scan = await scanQuarantinedFile(quarantinePath);

  if (scan.status === "flagged") {
    fs.rmSync(quarantinePath, { force: true });
    return {
      error:
        "Security scan flagged the uploaded installation file and rejected the upload.",
    };
  }

  if (options?.directApproveForAdmin) {
    const packagesDir = path.join(process.cwd(), "uploads", "packages");
    fs.mkdirSync(packagesDir, { recursive: true });
    const approvedPath = path.join(packagesDir, storageFilename);
    fs.renameSync(quarantinePath, approvedPath);
    fs.chmodSync(approvedPath, 0o640);

    return {
      artifact: {
        originalFilename: cleanOriginalName,
        storageZone: "approved",
        storageFilename,
        fileSizeBytes: buffer.length,
        sha256Hash,
        scanStatus: scan.status,
        scanDetails: scan.details,
      },
    };
  }

  return {
    artifact: {
      originalFilename: cleanOriginalName,
      storageZone: "quarantine",
      storageFilename,
      fileSizeBytes: buffer.length,
      sha256Hash,
      scanStatus: scan.status,
      scanDetails: scan.details,
    },
  };
}

/**
 * Promotes a quarantined software package to approved downloadable storage.
 * Must ONLY be called after explicit administrator approval/publish.
 */
export function promoteQuarantinedPackage(storageFilename: string): boolean {
  if (!SAFE_STORED_FILENAME.test(storageFilename)) return false;
  const quarantinePath = path.join(
    process.cwd(),
    "uploads",
    "quarantine",
    storageFilename
  );
  const packagesDir = path.join(process.cwd(), "uploads", "packages");
  const approvedPath = path.join(packagesDir, storageFilename);

  if (fs.existsSync(approvedPath)) return true;
  if (!fs.existsSync(quarantinePath)) return false;

  fs.mkdirSync(packagesDir, { recursive: true });
  fs.renameSync(quarantinePath, approvedPath);
  fs.chmodSync(approvedPath, 0o640);
  return true;
}

export function quarantineApprovedPackage(storageFilename: string): void {
  if (!SAFE_STORED_FILENAME.test(storageFilename)) return;
  const approvedPath = path.join(
    process.cwd(),
    "uploads",
    "packages",
    storageFilename
  );
  if (!fs.existsSync(approvedPath)) return;
  const quarantineDir = path.join(process.cwd(), "uploads", "quarantine");
  fs.mkdirSync(quarantineDir, { recursive: true });
  fs.renameSync(approvedPath, path.join(quarantineDir, storageFilename));
}
