import type { StaticImageData } from "next/image";

import hero1 from "@/assets/images/misc/whats-app-image-2025-10-28-at-14.16.26-25f7e42b-1.webp";
import hero2 from "@/assets/images/misc/image-4.webp";
import hero3 from "@/assets/images/misc/whats-app-image-2025-10-28-at-14.16.32-64bbe747-1.webp";

import benefit1 from "@/assets/images/promo/komisi.webp";
import benefit2 from "@/assets/images/promo/komisi-2.webp";
import benefit3 from "@/assets/images/promo/komisi-3.webp";
import benefit4 from "@/assets/images/promo/publikasi.webp";
import benefit5 from "@/assets/images/promo/5-2.webp";
import benefit6 from "@/assets/images/promo/gambar-mitra.webp";

import pIkatan from "@/assets/images/partner/ikatan-laundry.webp";
import pMaytag from "@/assets/images/misc/maytag.webp";
import pMesinCuci from "@/assets/images/partner/mesincucilaundry.webp";
import pLaundryPreneur from "@/assets/images/partner/laundry-preneur.webp";
import pAsosiasi from "@/assets/images/partner/asosiasi-laundry-indonesia.webp";
import pMulyaJaya from "@/assets/images/misc/mulya-jaya-abadi.webp";
import pInduk from "@/assets/images/partner/induk-laundry.webp";
import pNaga from "@/assets/images/partner/naga-laundry.webp";
import pRaja from "@/assets/images/partner/raja-laundry.webp";
import pJambi from "@/assets/images/partner/jambi-laundry.webp";
import pPartner11 from "@/assets/images/misc/whats-app-image-2026-03-06-at-13.46.50.webp";

import contactBannerBg from "@/assets/images/misc/kemitraan-hero-section-4.webp";

export const partnershipHeroImages: StaticImageData[] = [hero1, hero2, hero3];

export const partnershipStatTargets: { target: number; suffix: string }[] = [
  { target: 9000, suffix: "+" },
  { target: 500, suffix: "+" },
  { target: 60, suffix: "" },
  { target: 5000, suffix: "+" },
];

export const partnershipBenefitImages: StaticImageData[] = [
  benefit1,
  benefit2,
  benefit3,
  benefit4,
  benefit5,
  benefit6,
];

export const partnershipLogos: { src: StaticImageData; alt: string }[] = [
  { src: pIkatan, alt: "Ikatan Laundry" },
  { src: pMaytag, alt: "Maytag" },
  { src: pMesinCuci, alt: "MesinCuciLaundry" },
  { src: pLaundryPreneur, alt: "Laundry Preneur" },
  { src: pAsosiasi, alt: "Asosiasi Laundry Indonesia" },
  { src: pMulyaJaya, alt: "Mulya Jaya Abadi" },
  { src: pInduk, alt: "Induk Laundry" },
  { src: pNaga, alt: "Naga Laundry" },
  { src: pRaja, alt: "Raja Laundry" },
  { src: pJambi, alt: "Jambi Laundry" },
  { src: pPartner11, alt: "Mitra Piposmart" },
];

export const partnershipContactBannerImage: StaticImageData = contactBannerBg;
