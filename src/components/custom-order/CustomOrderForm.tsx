"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { ImageUploader } from "./ImageUploader";
import { CheckCircle } from "lucide-react";

interface FormFields {
  name: string;
  email: string;
  phone: string;
  productType: string;
  description: string;
}

export function CustomOrderForm() {
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormFields>();

  async function onSubmit(data: FormFields) {
    if (files.length === 0) {
      setServerError("Please upload at least one reference photo.");
      return;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      const formData = new FormData();
      formData.append("name", data.name);
      formData.append("email", data.email);
      if (data.phone) formData.append("phone", data.phone);
      formData.append("productType", data.productType);
      formData.append("description", data.description);
      // Honeypot field — should always be empty for real users
      const honeypotEl = document.querySelector<HTMLInputElement>(
        'input[name="website"]',
      );
      if (honeypotEl?.value) {
        formData.append("website", honeypotEl.value);
      }
      files.forEach((file) => formData.append("images", file));

      const res = await fetch("/api/custom-orders", {
        method: "POST",
        body: formData,
      });

      if (res.status === 429) {
        const retryAfter = res.headers.get("Retry-After");
        setServerError(
          retryAfter
            ? `You've submitted recently. Please wait ${retryAfter} seconds before submitting again.`
            : "You've submitted recently. Please wait before submitting again.",
        );
        return;
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setServerError(body.error || "Something went wrong. Please try again.");
        return;
      }

      const body = await res.json();
      setOrderId(body.id || null);
      setSubmitted(true);
    } catch {
      setServerError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint/40">
          <CheckCircle size={32} className="text-sage" />
        </div>
        <h2 className="mt-6 text-2xl font-medium tracking-brand text-text-primary">
          Custom Order Submitted!
        </h2>
        <p className="mt-4 text-text-secondary leading-relaxed">
          Thank you for your order. We will review your photos and get back to
          you at the email address you provided.
        </p>
        {orderId && (
          <p className="mt-2 text-sm text-text-muted">
            Reference: {orderId}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      noValidate
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <Input
          label="Your Name"
          placeholder="Jane Smith"
          {...register("name", { required: "Name is required" })}
          error={errors.name?.message}
        />
        <Input
          label="Email"
          type="email"
          placeholder="jane@example.com"
          {...register("email", {
            required: "Email is required",
            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: "Please enter a valid email",
            },
          })}
          error={errors.email?.message}
        />
      </div>

      <Input
        label="Phone (optional)"
        type="tel"
        placeholder="(555) 123-4567"
        {...register("phone")}
      />

      <Select
        label="Product Type"
        placeholder="Select a product type..."
        options={[
          { value: "STATUE", label: "Statue" },
          { value: "KEYCHAIN", label: "Keychain" },
          { value: "LAMP", label: "Lamp" },
        ]}
        {...register("productType", { required: "Please select a product type" })}
        error={errors.productType?.message}
      />

      <Textarea
        label="Describe your pet and what you'd like"
        placeholder="Tell us about your pet, the type of product you'd like (statue, keychain, or lamp), and any special details..."
        rows={5}
        {...register("description", {
          required: "Please describe your pet and desired product",
          minLength: {
            value: 10,
            message: "Please provide at least 10 characters",
          },
          maxLength: {
            value: 2000,
            message: "Description must be 2000 characters or less",
          },
        })}
        error={errors.description?.message}
      />

      {/* Honeypot field — visually hidden, catches bots that auto-fill all fields */}
      <div
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", top: "-9999px" }}
      >
        <label htmlFor="website">Website</label>
        <input
          type="text"
          id="website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <ImageUploader files={files} onChange={setFiles} />

      {serverError && (
        <p className="text-sm text-error" role="alert">
          {serverError}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? "Submitting..." : "Submit Custom Order"}
      </Button>
    </form>
  );
}
