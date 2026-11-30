import Image from "next/image"
import Link from "next/link"

import { COARSE_ADDRESS_OFFICIAL_SITE_NOTICE, isCoarseAddressOnlySlug } from "@/lib/public-seo/address-visibility"
import {
  HERO_INTAKE_NOTICE,
  HERO_TRUST_LINE,
  NON_AFFILIATION_NOTICE,
  ORDER_PROCESS_STEPS,
  PLACE_INFO_NOTICE,
  PLACE_LANDING_HERO_IMAGES,
  WHY_ITEMS,
  buildHeroDisclaimer,
  buildPlaceLandingCopy,
  buildPlaceLandingFaq,
  directionalParticle,
  type ProductCategoryCopy,
  type SituationItem,
  venuePolicyNoticeFor,
} from "@/lib/public-seo/landing-copy"
import { officialHomepageLabel, resolveCuratedBodyParagraphs } from "@/lib/public-seo/curated-body"
import { buildOrderCtaUrl, buildSmartstoreOrderUrl, SMARTSTORE_CTA_LABEL } from "@/lib/public-seo/order-cta"
import type { PublicPageDto } from "@/lib/public-seo/types"
import { PlaceLandingStickyCta } from "./place-landing-sticky-cta"

const HERO_CTA_ID = "place-hero-order-cta"
const PRODUCTS_SECTION_ID = "place-products"

// 소속 P1 허브 링크 — 라우트 계층(hubForPage)이 판정해 내려준다. null이면 기존 화면 그대로.
export type PlaceHubLink = {
  readonly href: string
  readonly label: string
}

// 같은 업종 관련 장소 (최대 5곳) — anchor는 업체명 중심 (키워드 과최적화 방지).
export type RelatedPlaceLink = {
  readonly href: string
  readonly name: string
  readonly district: string | null
}

type PlaceLandingProps = {
  readonly page: PublicPageDto
  readonly hubLink?: PlaceHubLink | null
  readonly relatedPlaces?: readonly RelatedPlaceLink[]
  // 허브 인덱스(/hub) breadcrumb 단계 — 허브 편입 페이지에만 표시된다 (hubIndexHref가 null이면 미표시).
  readonly hubIndexHref?: string | null
  readonly hubIndexLabel?: string
}

// 소비자용 전환형 랜딩 — 데이터·메타·JSON-LD 계층은 페이지 라우트에 그대로 두고 렌더링만 담당한다.
export function PlaceLanding({ page, hubLink = null, relatedPlaces = [], hubIndexHref = null, hubIndexLabel = "지역별 화환 안내" }: PlaceLandingProps) {
  const copy = buildPlaceLandingCopy(page)
  const placeName = page.place?.name ?? page.title
  const orderUrl = buildOrderCtaUrl(page)
  const smartstoreUrl = buildSmartstoreOrderUrl(page)
  const faq = page.content.faq.length > 0 ? page.content.faq.map((entry) => ({ title: entry.question, body: entry.answer })) : buildPlaceLandingFaq(placeName, copy.kind)
  // 검수 옵트인 장소 본문 — 목록에 없는 페이지는 null이라 기존 화면 그대로다.
  const curatedBodyParagraphs = resolveCuratedBodyParagraphs(page)
  const homepageLabel = page.homepage !== null ? officialHomepageLabel(page.homepage) : null
  const editorialSources = page.editorialBody?.sources ?? []
  const venuePolicyNotice = venuePolicyNoticeFor(copy.kind)
  const locationText = [page.region, page.city, page.district].filter((value): value is string => value !== null).filter((value, index, all) => all.indexOf(value) === index).join(" · ")

  return (
    <div className="place-landing bg-[var(--pl-bg)] pb-24 text-[var(--pl-ink)] sm:pb-0" data-theme={copy.kind}>
      {/* 상단 톤 밴드 — 업종별(장례 격식 / 예식 화사 / 병원 온화) 분위기를 첫 화면에서 즉시 전달 */}
      <div className="border-b border-[var(--pl-line)]/80 bg-[linear-gradient(180deg,var(--pl-hero-from)_0%,var(--pl-hero-to)_100%)]">
        <div className="mx-auto flex max-w-5xl flex-col px-5 sm:px-8">
          <nav aria-label="breadcrumb" className="pt-6 text-xs text-[var(--pl-soft)]">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link className="transition-colors duration-150 hover:text-[var(--pl-navy)]" href="/">
                  홈
                </Link>
              </li>
              {hubIndexHref !== null && hubLink !== null ? (
                <>
                  <li aria-hidden="true">/</li>
                  <li>
                    <a className="transition-colors duration-150 hover:text-[var(--pl-navy)]" href={hubIndexHref}>
                      {hubIndexLabel}
                    </a>
                  </li>
                </>
              ) : null}
              {hubLink !== null ? (
                <>
                  <li aria-hidden="true">/</li>
                  <li>
                    <a className="transition-colors duration-150 hover:text-[var(--pl-navy)]" href={hubLink.href}>
                      {hubLink.label.replace(" 전체 보기", "")}
                    </a>
                  </li>
                </>
              ) : null}
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-semibold text-[var(--pl-muted)]">
                {page.title}
              </li>
            </ol>
          </nav>

          {/* A. Hero */}
          <header className="grid gap-8 py-10 sm:py-14 lg:grid-cols-[1.12fr_0.88fr] lg:items-center">
            <div className="flex flex-col gap-4">
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--pl-line)] bg-white/90 px-3.5 py-1.5 text-xs font-bold tracking-[0.04em] text-[var(--pl-navy)] shadow-xs">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--pl-gold)]" />
                {copy.eyebrowLabel}
              </p>
              <h1 className="text-3xl font-bold leading-[1.24] tracking-[-0.015em] [font-family:var(--pl-serif)] sm:text-4xl lg:text-[2.65rem]">
                {page.editorialBody?.heading ?? copy.heroTitle}
              </h1>
              <p className="max-w-xl text-base leading-7 text-[var(--pl-muted)]">{page.description}</p>
              <div className="rounded-2xl border border-[var(--pl-line)] bg-white/85 px-4 py-3 shadow-xs">
                <p className="text-xs font-semibold tracking-[0.01em] text-[var(--pl-gold)]">{HERO_TRUST_LINE}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--pl-soft)]">{HERO_INTAKE_NOTICE}</p>
              </div>
              <div className="mt-1 flex flex-wrap gap-3">
                <a
                  className="pl-cta-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--pl-navy)] px-8 text-sm font-bold text-white shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--pl-navy-hover)] hover:shadow-lg"
                  href={orderUrl}
                  id={HERO_CTA_ID}
                >
                  <span>화환 주문하기</span>
                  <span aria-hidden="true">→</span>
                </a>
                <a
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[var(--pl-navy)]/30 bg-white px-6 text-sm font-bold text-[var(--pl-navy)] shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--pl-navy)] hover:bg-[var(--pl-panel)]/50"
                  href={smartstoreUrl}
                  rel="noopener"
                >
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#03c75a]" />
                  {SMARTSTORE_CTA_LABEL}
                </a>
                <a
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--pl-line)] bg-white/70 px-6 text-sm font-semibold text-[var(--pl-muted)] transition-colors duration-150 hover:border-[var(--pl-navy)] hover:text-[var(--pl-navy)]"
                  href={`#${PRODUCTS_SECTION_ID}`}
                >
                  상품 보기
                </a>
              </div>
              <p className="mt-1 max-w-xl border-l-2 border-[var(--pl-gold)] pl-3 text-xs leading-5 text-[var(--pl-soft)]">{buildHeroDisclaimer(placeName)}</p>
            </div>
            <div className="relative aspect-video overflow-hidden rounded-3xl border border-[var(--pl-line)] bg-white shadow-[var(--pl-card-shadow)] lg:aspect-[4/3]">
              <Image
                alt={PLACE_LANDING_HERO_IMAGES[copy.kind].alt}
                className="object-cover"
                fill
                priority
                sizes="(min-width: 1024px) 45vw, 100vw"
                src={PLACE_LANDING_HERO_IMAGES[copy.kind].src}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-5 pb-4 pt-10 text-white">
                <p className="text-[11px] font-semibold tracking-[0.04em] text-white/80">{copy.categoryLabel}</p>
                <p className="mt-0.5 truncate text-sm font-bold">{placeName}</p>
              </div>
            </div>
          </header>
        </div>
      </div>

      <div className="mx-auto flex max-w-5xl flex-col px-5 sm:px-8">

        {/* A1. 시설 반입 정책 확인 안내 — 예식장·행사장·사업장 페이지. 본문 옵트인과 무관하게 항상 보인다. */}
        {venuePolicyNotice !== null ? (
          <section aria-labelledby="venue-policy-heading" className="py-10" id="venue-policy">
            <div className="max-w-3xl rounded-2xl border border-[var(--pl-line)] bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-[var(--pl-navy)] [font-family:var(--pl-serif)]" id="venue-policy-heading">
                {venuePolicyNotice.heading}
              </h2>
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm leading-6 text-[var(--pl-muted)]">
                {venuePolicyNotice.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {/* 시설별 정책 참고 메모 — 공식 공지의 작성일을 밝히고, 그 공지만으로 확인되지 않는 것을 함께 적는다. */}
              {page.policyNote !== null ? (
                <div className="mt-4 border-t border-[var(--pl-line)] pt-4 text-sm leading-6" id="venue-policy-note">
                  <p className="font-bold text-[var(--pl-soft)]">이 예식장의 공식 안내 참고</p>
                  <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-[var(--pl-muted)]">
                    {page.policyNote.lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[var(--pl-soft)]">
                    <a className="font-semibold text-[var(--pl-navy)] underline-offset-4 transition-colors duration-150 hover:underline" href={page.policyNote.source.url} rel="noopener nofollow">
                      {page.policyNote.source.label}
                    </a>
                    <span> · 확인일 {page.policyNote.reviewedAt}</span>
                  </p>
                </div>
              ) : null}
              {/* 공식 홈페이지 링크 — 검수 본문 영역이 이미 같은 링크를 보여 주는 페이지에서는 중복하지 않는다. */}
              {curatedBodyParagraphs === null && homepageLabel !== null && page.homepage !== null ? (
                <p className="mt-4 text-sm leading-6">
                  <span className="font-bold text-[var(--pl-soft)]">공식 안내 </span>
                  <a
                    className="font-semibold text-[var(--pl-navy)] underline-offset-4 transition-colors duration-150 hover:underline"
                    href={page.homepage}
                    rel="noopener"
                  >
                    {placeName} 공식 홈페이지 ({homepageLabel})
                  </a>
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* A2. 장소 확인 안내 — 검수 옵트인(curated-body) 페이지에만 표시되는 독립 본문 영역 */}
        {curatedBodyParagraphs !== null ? (
          <section aria-labelledby="place-body-heading" className="border-t border-[var(--pl-line)] py-12">
            <h2 className="text-2xl font-bold [font-family:var(--pl-serif)]" id="place-body-heading">
              {placeName} 확인 안내
            </h2>
            <div className="mt-5 flex max-w-3xl flex-col gap-4 rounded-2xl border border-[var(--pl-line)] bg-white p-6 shadow-xs">
              {curatedBodyParagraphs.map((paragraph) => (
                <p className="text-sm leading-7 text-[var(--pl-muted)]" key={paragraph.slice(0, 40)}>
                  {paragraph}
                </p>
              ))}
              {homepageLabel !== null && page.homepage !== null ? (
                <p className="text-sm leading-6">
                  <span className="font-bold text-[var(--pl-soft)]">공식 안내 </span>
                  <a
                    className="font-semibold text-[var(--pl-navy)] underline-offset-4 transition-colors duration-150 hover:underline"
                    href={page.homepage}
                    rel="noopener"
                  >
                    {placeName} 공식 홈페이지 ({homepageLabel})
                  </a>
                  <span className="text-[var(--pl-soft)]"> — 시설 정보와 일정 확인은 공식 안내를 이용해 주세요.</span>
                </p>
              ) : null}
              {/* 검수 편집 본문의 출처 — 본문의 사실을 확인한 공식 상세 페이지와 확인일 */}
              {editorialSources.length > 0 && page.editorialBody !== null ? (
                <div className="border-t border-[var(--pl-line)] pt-4 text-sm leading-6" id="place-body-sources">
                  <p className="font-bold text-[var(--pl-soft)]">확인한 공식 안내 (확인일 {page.editorialBody.reviewedAt})</p>
                  <ul className="mt-1 flex list-disc flex-col gap-1 pl-5">
                    {editorialSources.map((source) => (
                      <li key={source.url}>
                        <a className="font-semibold text-[var(--pl-navy)] underline-offset-4 transition-colors duration-150 hover:underline" href={source.url} rel="noopener nofollow">
                          {source.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* B. 빠른 상품 선택 — 가장 시선이 머무는 전환 섹션 */}
        <section aria-labelledby="products-heading" className="my-8 rounded-3xl border border-[var(--pl-line)] bg-[var(--pl-panel)]/65 p-6 sm:my-10 sm:p-8" id={PRODUCTS_SECTION_ID}>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold tracking-[0.06em] text-[var(--pl-gold)]">CATEGORY</p>
              <h2 className="mt-1 text-2xl font-bold [font-family:var(--pl-serif)]" id="products-heading">
                어떤 꽃이 필요하신가요?
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-[var(--pl-muted)]">보내는 목적에 맞는 카테고리를 선택하세요.</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {copy.productOrder.map((product, index) => (
              <ProductCard
                featured={index === 0}
                key={product.key}
                orderHref={buildOrderCtaUrl(page, { product: product.name })}
                product={product}
              />
            ))}
          </div>
        </section>

        {/* C. 신뢰 */}
        <section aria-labelledby="why-heading" className="py-10 sm:py-12">
          <p className="text-xs font-bold tracking-[0.06em] text-[var(--pl-gold)]">SERVICE</p>
          <h2 className="mt-1 text-2xl font-bold [font-family:var(--pl-serif)]" id="why-heading">
            왜 전국팔도플라워인가
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_ITEMS.map((item, index) => (
              <FeatureCard index={index} item={item} key={item.title} />
            ))}
          </div>
        </section>

        {/* D. 주문 절차 */}
        <section aria-labelledby="process-heading" className="border-t border-[var(--pl-line)] py-10 sm:py-12">
          <p className="text-xs font-bold tracking-[0.06em] text-[var(--pl-gold)]">HOW TO ORDER</p>
          <h2 className="mt-1 text-2xl font-bold [font-family:var(--pl-serif)]" id="process-heading">
            주문은 이렇게 진행됩니다
          </h2>
          <ol className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {ORDER_PROCESS_STEPS.map((step, index) => (
              <li className="flex flex-col gap-2 rounded-2xl border border-[var(--pl-line)] bg-white p-5 shadow-xs" key={step.title}>
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--pl-navy)] text-xs font-bold text-white"
                  >
                    {index + 1}
                  </span>
                  <span aria-hidden="true" className="text-[11px] font-bold tracking-[0.08em] text-[var(--pl-gold)]">
                    STEP 0{index + 1}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-[var(--pl-ink)]">{step.title}</p>
                <p className="text-xs leading-5 text-[var(--pl-muted)]">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* F. 상황별 안내 (카테고리 분기) */}
        <section aria-labelledby="situation-heading" className="border-t border-[var(--pl-line)] py-10 sm:py-12">
          <p className="text-xs font-bold tracking-[0.06em] text-[var(--pl-gold)]">GUIDE</p>
          <h2 className="mt-1 text-2xl font-bold [font-family:var(--pl-serif)]" id="situation-heading">
            {copy.situationTitle}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {copy.situationItems.map((item) => (
              <DashItem item={item} key={item.title} />
            ))}
          </div>
        </section>

        {/* G. FAQ */}
        <section aria-labelledby="faq-heading" className="border-t border-[var(--pl-line)] py-10 sm:py-12">
          <p className="text-xs font-bold tracking-[0.06em] text-[var(--pl-gold)]">FAQ</p>
          <h2 className="mt-1 text-2xl font-bold [font-family:var(--pl-serif)]" id="faq-heading">
            자주 묻는 질문
          </h2>
          <div className="mt-6 flex flex-col gap-3">
            {faq.map((entry) => (
              <details className="group rounded-2xl border border-[var(--pl-line)] bg-white px-5 py-4 shadow-xs transition-colors duration-150 open:border-[var(--pl-navy)]/40" key={entry.title}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold marker:content-none">
                  <span>{entry.title}</span>
                  <span aria-hidden="true" className="shrink-0 text-lg font-bold text-[var(--pl-gold)] transition-transform duration-150 group-open:rotate-45">
                    ＋
                  </span>
                </summary>
                <p className="mt-3 border-t border-[var(--pl-line)]/70 pt-3 text-sm leading-6 text-[var(--pl-muted)]">{entry.body}</p>
              </details>
            ))}
          </div>
        </section>

        {/* E. 장소 정보 — 배송지 참고 정보 (하단 배치) */}
        <section aria-labelledby="place-info-heading" className="border-t border-[var(--pl-line)] py-10 sm:py-12">
          <h2 className="text-2xl font-bold [font-family:var(--pl-serif)]" id="place-info-heading">
            배송지 참고 정보
          </h2>
          <div className="mt-6 grid gap-6 rounded-2xl border border-[var(--pl-line)] bg-white p-6 shadow-xs lg:grid-cols-[1fr_320px]">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
              <dt className="text-[var(--pl-soft)]">장소명</dt>
              <dd className="m-0 font-semibold">{placeName}</dd>
              <dt className="text-[var(--pl-soft)]">분류</dt>
              <dd className="m-0">{copy.categoryLabel}</dd>
              {locationText.length > 0 ? (
                <>
                  <dt className="text-[var(--pl-soft)]">지역</dt>
                  <dd className="m-0">{locationText}</dd>
                </>
              ) : null}
              {page.address !== null ? (
                <>
                  <dt className="text-[var(--pl-soft)]">주소</dt>
                  <dd className="m-0">{page.address}</dd>
                </>
              ) : null}
              <dt className="text-[var(--pl-soft)]">안내</dt>
              <dd className="m-0 text-[var(--pl-muted)]">
                {PLACE_INFO_NOTICE}
                {isCoarseAddressOnlySlug(page.slug) ? ` ${COARSE_ADDRESS_OFFICIAL_SITE_NOTICE}` : null}
              </dd>
            </dl>
            {page.content.internalLinks.length > 0 ? (
              <nav aria-label="관련 안내" className="border-t border-[var(--pl-line)] pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <p className="text-sm font-bold text-[var(--pl-soft)]">관련 안내</p>
                <ul className="mt-3 flex flex-col gap-2">
                  {page.content.internalLinks.map((link) => (
                    <li key={link.href}>
                      <a className="text-sm font-semibold text-[var(--pl-navy)] underline-offset-4 transition-colors duration-150 hover:underline" href={link.href}>
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
          </div>
          <p className="mt-5 border-l-2 border-[var(--pl-gold)] pl-3 text-xs leading-5 text-[var(--pl-soft)]">{NON_AFFILIATION_NOTICE}</p>
        </section>

        {/* G2. 지역 허브·관련 장소 — 렌더 계층 내부링크 (AI 생성 콘텐츠와 무관, 허브 편입 페이지에만 표시) */}
        {hubLink !== null || relatedPlaces.length > 0 ? (
          <section aria-label="같은 지역 안내" className="border-t border-[var(--pl-line)] py-10">
            {relatedPlaces.length > 0 ? (
              <nav aria-label="관련 장소">
                <h2 className="text-lg font-bold [font-family:var(--pl-serif)]">함께 찾는 곳</h2>
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {relatedPlaces.map((related) => (
                    <li key={related.href}>
                      <a
                        className="flex items-baseline justify-between gap-2 rounded-xl border border-[var(--pl-line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--pl-navy)] shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--pl-navy)]"
                        href={related.href}
                      >
                        <span>{related.name}</span>
                        {related.district !== null ? <span className="text-xs font-normal text-[var(--pl-soft)]">{related.district}</span> : null}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
            {hubLink !== null ? (
              <p className="mt-5">
                <a className="text-sm font-bold text-[var(--pl-navy)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--pl-navy-hover)]" href={hubLink.href}>
                  {hubLink.label} →
                </a>
              </p>
            ) : null}
          </section>
        ) : null}

        {/* H. 하단 전환 배너 CTA */}
        <section aria-label="주문 안내" className="my-10 rounded-3xl bg-[var(--pl-navy)] px-6 py-12 text-center text-white shadow-[var(--pl-card-shadow)] sm:my-14 sm:px-10 sm:py-14">
          <p className="text-xs font-bold tracking-[0.1em] text-white/75">PALDO FLOWER</p>
          <h2 className="mt-2 text-2xl font-bold [font-family:var(--pl-serif)] sm:text-3xl">마음을 전할 준비가 되셨나요?</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-white/85">
            {placeName}
            {directionalParticle(placeName)} 보내는 화환, 지금 주문하실 수 있습니다.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a
              className="pl-cta-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--pl-gold)] px-8 text-sm font-bold text-white shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:opacity-95"
              href={orderUrl}
            >
              <span>화환 주문하기</span>
              <span aria-hidden="true">→</span>
            </a>
            <a
              className="pl-cta-inverted inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-bold shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--pl-panel)]"
              href={smartstoreUrl}
              rel="noopener"
            >
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#03c75a]" />
              {SMARTSTORE_CTA_LABEL}
            </a>
            <a
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/40 px-7 text-sm font-bold text-white transition-colors duration-150 hover:bg-white/10"
              href={`#${PRODUCTS_SECTION_ID}`}
            >
              상품 보기
            </a>
          </div>
        </section>
      </div>

      <PlaceLandingStickyCta heroCtaId={HERO_CTA_ID} orderHref={orderUrl} productsHref={`#${PRODUCTS_SECTION_ID}`} />
    </div>
  )
}

function ProductCard({ product, orderHref, featured }: Readonly<{ product: ProductCategoryCopy; orderHref: string; featured: boolean }>) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--pl-line)] bg-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--pl-navy)]/50 hover:shadow-md">
      <div className="relative aspect-[4/5] overflow-hidden bg-[var(--pl-panel)]">
        <Image
          alt={product.image.alt}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          fill
          sizes="(min-width: 1024px) 25vw, 50vw"
          src={product.image.src}
        />
        {featured ? (
          <span className="absolute left-3 top-3 rounded-full bg-[var(--pl-navy)]/90 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur-xs">
            대표 추천
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-base font-bold text-[var(--pl-ink)]">{product.name}</p>
        <p className="text-xs leading-5 text-[var(--pl-muted)]">{product.purpose}</p>
        <div className="mt-auto pt-3">
          <a
            className="pl-cta-primary inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-full bg-[var(--pl-navy)] px-4 text-xs font-bold text-white transition-colors duration-150 hover:bg-[var(--pl-navy-hover)]"
            href={orderHref}
          >
            <span>바로 주문</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </div>
  )
}

function FeatureCard({ item, index }: Readonly<{ item: SituationItem; index: number }>) {
  const icons = ["◎", "✦", "▣", "✓"] as const
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[var(--pl-line)] bg-white p-5 shadow-xs">
      <span
        aria-hidden="true"
        className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--pl-panel)] text-sm font-bold text-[var(--pl-navy)]"
      >
        {icons[index % icons.length]}
      </span>
      <p className="mt-1 text-sm font-bold text-[var(--pl-ink)]">{item.title}</p>
      <p className="text-xs leading-5 text-[var(--pl-muted)]">{item.body}</p>
    </div>
  )
}

function DashItem({ item }: Readonly<{ item: SituationItem }>) {
  return (
    <div className="rounded-2xl border border-[var(--pl-line)] border-t-2 border-t-[var(--pl-gold)] bg-white p-5 shadow-xs">
      <p className="text-sm font-bold text-[var(--pl-ink)]">{item.title}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--pl-muted)]">{item.body}</p>
    </div>
  )
}
