import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ReportDetailClient from "@/components/dashboard/reports/ReportDetailClient";
import { findReportCatalogItem, type ReportSlug } from "@/lib/dashboard/reports-catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = findReportCatalogItem(slug);
  return {
    title: item ? item.title : "Laporan",
  };
}

export default async function DashboardReportDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = findReportCatalogItem(slug);
  if (!item) {
    notFound();
  }
  return <ReportDetailClient slug={item.slug as ReportSlug} />;
}
