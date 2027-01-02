const WIDTHS = [180, 225, 270, 360, 540];

/**
 * Logo Piposmart Pro. Versi marun untuk mode terang, versi putih untuk mode gelap.
 * Ukuran file pas dengan kerapatan layar supaya logo dan tagline tetap tajam.
 */
export default function BrandWordmark({ width, className = "" }: { width: 180 | 225; className?: string }) {
  const height = Math.round((width * 2) / 9);
  const srcSet = (prefix: string) =>
    WIDTHS.filter((w) => w >= width)
      .map((w) => `/assets/dashboard/logo/${prefix}-${w}.webp ${+(w / width).toFixed(2)}x`)
      .join(", ");
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/dashboard/logo/wordmark-540.webp"
        srcSet={srcSet("wordmark")}
        alt="Piposmart Pro"
        width={width}
        height={height}
        className={`${className} dark:hidden`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/dashboard/logo/wordmark-dark-540.webp"
        srcSet={srcSet("wordmark-dark")}
        alt="Piposmart Pro"
        width={width}
        height={height}
        className={`${className} hidden dark:block`}
      />
    </>
  );
}
