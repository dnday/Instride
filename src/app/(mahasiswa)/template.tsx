"use client";

import type { ReactNode } from "react";

import { PageEnter } from "@/components/Motion";

// template.tsx dipasang ulang setiap pindah halaman: isi halaman masuk halus, navigasi (di layout) tetap diam.
// Dengan reduce motion, MotionConfig mematikan geseran dan hanya menyisakan opacity.
export default function StudentTemplate({ children }: { children: ReactNode }) {
  return <PageEnter>{children}</PageEnter>;
}
