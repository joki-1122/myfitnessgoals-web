import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { Link } from '@/i18n/routing';
import { Locale } from '@/i18n/routing';
import { LocalizedBlogPost } from '@/data/blog/posts';

type BlogIndexContentProps = {
  locale: Locale;
  currentPage: number;
  totalPages: number;
  posts: LocalizedBlogPost[];
};

function getBlogIndexPath(page: number) {
  return page === 1 ? '/blog' : `/blog/page/${page}`;
}

export function BlogIndexContent({
  locale,
  currentPage,
  totalPages,
  posts,
}: BlogIndexContentProps) {
  const isHr = locale === 'hr';

  return (
    <>
      <Header locale={locale} />
      <main className="pt-28 pb-20 min-h-screen bg-background">
        <Container>
          <div className="max-w-4xl">
            <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-3 py-0.5 text-[11px] font-medium uppercase tracking-wider text-primary">
              Blog
            </span>
            <h1 className="mt-6 text-[40px] font-[family-name:var(--font-display)] tracking-tight text-foreground md:text-[48px]">
              {isHr ? 'Blog o fitnessu, prehrani i treningu' : 'Fitness, Nutrition & Training Blog'}
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
              {isHr
                ? 'Članci za početnike i rekreativce: kreatin, hodanje, HYROX, mršavljenje, trening snage i prehrana bez kompliciranja.'
                : 'Articles for beginners and recreational athletes: creatine, walking, HYROX, fat loss, strength training, and nutrition without the fluff.'}
            </p>
            {totalPages > 1 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                {isHr
                  ? `Stranica ${currentPage} od ${totalPages}`
                  : `Page ${currentPage} of ${totalPages}`}
              </p>
            ) : null}
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article
                key={post.id}
                className="rounded-lg border border-border bg-card p-7 shadow-subtle transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
                  <span className="font-medium text-primary">{post.content.category}</span>
                  <span>{post.content.readTime}</span>
                </div>
                <h2 className="mt-4 text-[22px] font-light tracking-tight leading-tight text-foreground">
                  {post.content.title}
                </h2>
                <p className="mt-4 text-base leading-7 text-muted-foreground">
                  {post.content.excerpt}
                </p>
                <div className="mt-6 flex items-center justify-between gap-4 text-sm text-muted-foreground">
                  <span>{post.content.updatedAt}</span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="font-normal text-primary hover:text-primary-hover"
                  >
                    {isHr ? 'Pročitaj članak' : 'Read article'}
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 ? (
            <nav
              className="mt-12 flex flex-wrap items-center justify-center gap-3"
              aria-label={isHr ? 'Paginacija bloga' : 'Blog pagination'}
            >
              {currentPage > 1 ? (
                <Link
                  href={getBlogIndexPath(currentPage - 1)}
                  className="rounded-full border border-border px-4 py-2 text-sm font-normal text-foreground transition-colors hover:bg-secondary"
                >
                  {isHr ? 'Prethodna' : 'Previous'}
                </Link>
              ) : null}

              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => {
                const isActive = page === currentPage;

                return (
                  <Link
                    key={page}
                    href={getBlogIndexPath(page)}
                    aria-current={isActive ? 'page' : undefined}
                    className={
                      isActive
                        ? 'rounded-full bg-primary px-4 py-2 text-sm font-normal text-primary-foreground'
                        : 'rounded-full border border-border px-4 py-2 text-sm font-normal text-foreground transition-colors hover:bg-secondary'
                    }
                  >
                    {page}
                  </Link>
                );
              })}

              {currentPage < totalPages ? (
                <Link
                  href={getBlogIndexPath(currentPage + 1)}
                  className="rounded-full border border-border px-4 py-2 text-sm font-normal text-foreground transition-colors hover:bg-secondary"
                >
                  {isHr ? 'Sljedeća' : 'Next'}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </Container>
      </main>
      <Footer locale={locale} />
    </>
  );
}
