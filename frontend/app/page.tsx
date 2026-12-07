import PostCard from "@/components/PostCard";
import { postsApi, safe } from "@/lib/api";
import { getI18n } from "@/lib/locale";
import { site } from "@/lib/site";

export default async function HomePage() {
  const { locale, t } = await getI18n();
  const posts = await safe(postsApi.list(locale, 1, 3), { data: [], page: 1, limit: 3, total: 0 });

  return (
    <>
      <section className="bg-gradient-to-b from-brand/10 to-white">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{t.home.heroTitle}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600">{t.home.heroSubtitle}</p>
          <a
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white hover:opacity-90"
          >
            {t.home.heroCta}
          </a>
        </div>
      </section>

      <section id="solusi" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold">{t.home.businessTypesTitle}</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {t.home.businessTypes.map((type) => (
            <div key={type} className="rounded-xl border border-gray-100 p-6 text-center font-semibold shadow-sm">
              {type}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <h2 className="text-2xl font-bold">{t.home.latestArticles}</h2>
        {posts.data.length === 0 ? (
          <p className="mt-4 text-gray-500">{t.home.noArticles}</p>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {posts.data.map((post) => (
              <PostCard key={post.id} post={post} readMore={t.home.readMore} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
