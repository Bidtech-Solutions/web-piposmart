/** Karakter pelanggan sesuai gender, sama dengan app mobile. */
export default function CustomerAvatar({ gender, className = "" }: { gender?: string; className?: string }) {
  const g = (gender ?? "").trim().toLowerCase();
  const female = g === "p" || g === "w" || g.includes("perempuan") || g.includes("wanita");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/avatars/customer_${female ? "woman" : "man"}.webp`}
      alt=""
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  );
}
