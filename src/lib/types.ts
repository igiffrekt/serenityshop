export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count?: { products: number };
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
  order: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stripePriceId: string | null;
  images: ProductImage[];
  category: Category;
  categoryId: string;
  featured: boolean;
  active: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number; // display only — server re-validates on checkout
  image: string;
  categoryName: string;
  quantity: number;
}

export interface CustomOrderFormData {
  name: string;
  email: string;
  phone?: string;
  description: string;
  referenceImages: File[];
}
