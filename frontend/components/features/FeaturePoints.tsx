import Image, { type StaticImageData } from "next/image";

type Props = {
  title: string;
  blocks: { title: string; body: string }[];
  icons: StaticImageData[];
  /** Video demo (mis. layanan) ditampilkan di dalam bingkai HP. */
  video?: string;
  /** Gambar konten (tangkapan layar aplikasi) bila tidak ada video. */
  image?: StaticImageData;
  /** Judul gradien di atas kartu (dipakai di slide daftar fitur). */
  heading?: string;
  /** Kartu tanpa garis tepi, untuk latar abu terang. */
  soft?: boolean;
};

export default function FeaturePoints({
  title,
  blocks,
  icons,
  video,
  image,
  heading,
  soft = false,
}: Props) {
  const hasMedia = Boolean(video || image);
  return (
    <section className="mx-auto max-w-site px-4 py-7 sm:py-12 lg:py-16">
      {heading && (
        <h2 className="text-gradient-brand mx-auto mb-5 w-fit text-center text-[26px] font-bold leading-tight sm:text-[34px] lg:hidden">
          {heading}
        </h2>
      )}

      <div
        className={
          hasMedia ? "grid items-center gap-5 sm:gap-10 lg:grid-cols-[260px_1fr] lg:gap-12" : ""
        }
      >
        {video && (
          <div className="mx-auto w-[155px] rounded-[20px] border-[5px] border-[#3a3a3a] bg-black shadow-xl sm:w-[210px] sm:rounded-[26px] sm:border-[7px] lg:w-full">
            <video
              className="block aspect-[9/19] w-full rounded-[14px] object-cover sm:rounded-[18px]"
              src={video}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-label={title}
            />
          </div>
        )}
        {!video && image && (
          <Image
            src={image}
            alt={title}
            sizes="(min-width: 1024px) 260px, (min-width: 640px) 220px, 160px"
            className="mx-auto h-auto w-full max-w-[160px] sm:max-w-[220px] lg:max-w-[260px]"
          />
        )}

        {/* Mobile (< sm): Grid 2x2 ringkas dengan ikon di dalam kartu; sm+: ikon bulat 78px menimpa tepi atas kartu. */}
        <div>
          {heading && (
            <h2 className="text-gradient-brand mx-auto hidden w-fit text-center text-[42px] font-bold leading-tight lg:block">
              {heading}
            </h2>
          )}
          <ul
            className={`grid grid-cols-2 gap-3 sm:gap-x-6 sm:gap-y-14 ${
              heading ? "pt-1 sm:pt-14" : "pt-3 sm:pt-10"
            }`}
          >
            {blocks.map((b, i) => (
              <li
                key={b.title}
                className={`relative rounded-[16px] bg-white p-3.5 text-center sm:rounded-[20px] sm:px-6 sm:pb-8 sm:pt-12 ${
                  soft ? "shadow-2xs sm:shadow-none" : "border border-gray-200"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--brand)_0%,var(--brand-purple)_100%)] sm:absolute sm:left-1/2 sm:top-0 sm:mb-0 sm:h-[78px] sm:w-[78px] sm:-translate-x-1/2 sm:-translate-y-1/2"
                >
                  {icons[i] && (
                    <Image
                      src={icons[i]}
                      alt=""
                      width={40}
                      height={40}
                      className="h-5 w-5 object-contain sm:h-10 sm:w-10"
                    />
                  )}
                </span>
                <h3 className="text-gradient-brand mx-auto w-fit text-[13px] font-bold leading-snug sm:text-lg">
                  {b.title}
                </h3>
                <p className="mt-1.5 text-[11.5px] leading-snug text-gray-700 sm:mt-3 sm:text-[14px] sm:leading-relaxed">
                  {b.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
