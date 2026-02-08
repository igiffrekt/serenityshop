export const SITE_NAME = "Serenity Shop";
export const SITE_DESCRIPTION =
  "Premium handcrafted pet-themed statues, keychains, and lamps. Upload photos of your pet for a custom keepsake.";

export const NAV_LINKS = [
  { href: "/products", label: "Shop" },
  { href: "/custom-order", label: "Custom Order" },
] as const;

export const MAX_CART_QUANTITY = 10;
export const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_UPLOAD_FILES = 5;
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
] as const;
