import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().min(1, "Description is required").max(5000),
  price: z.coerce
    .number()
    .int("Price must be a whole number (in cents)")
    .positive("Price must be positive"),
  categoryId: z.string().min(1, "Category is required"),
  featured: z.coerce.boolean().optional().default(false),
});

export const updateProductSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(5000).optional(),
  price: z.coerce.number().int().positive().optional(),
  categoryId: z.string().min(1).optional(),
  featured: z.coerce.boolean().optional(),
  active: z.coerce.boolean().optional(),
});

export const createCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
});

export const createCustomOrderSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  email: z.string().email("Valid email is required"),
  phone: z.string().max(20).optional(),
  productType: z.enum(["STATUE", "KEYCHAIN", "LAMP"], {
    error: "Product type must be STATUE, KEYCHAIN, or LAMP",
  }),
  description: z.string().min(10, "Please provide a description (at least 10 characters)").max(5000),
});

export const updateCustomOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "REVIEWED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
});

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Product ID is required"),
        quantity: z.number().int().positive().max(10),
      }),
    )
    .min(1, "At least one item is required")
    .max(20),
});

export const productQuerySchema = z.object({
  category: z.string().optional(),
  featured: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  offset: z.coerce.number().int().nonnegative().optional().default(0),
});
