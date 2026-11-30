import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { PlaceLanding } from "@/components/public/place-landing"
import {
  HERO_INTAKE_NOTICE,
  NON_AFFILIATION_NOTICE,
  PLACE_INFO_NOTICE,
  buildHeroDisclaimer,
  buildPlaceLandingCopy,
  directionalParticle,
  resolvePlaceLandingKind,
  topicParticle,
  venuePolicyNoticeFor,
} from "@/lib/public-seo/landing-copy"
import { buildOrderCtaUrl } from "@/lib/public-seo/order-cta"
import type { PublicPageDto } from "@/lib/public-seo/types"

function makePage(overrides: Partial<PublicPageDto> = {}): PublicPageDto {
  return {
    id: "seo_place_test",
    type: "place",
    slug: "funeral-gyeongnam-test",
    path: "/places/funeral-gyeongnam-test",
    dataOrigin: "database",
    title: "합천추모공원 장례식장 근조화환",
    description: "경남 합천군 장례식장 근조화환 주문 안내입니다.",
    canonicalUrl: "https://seo.example.com/places/funeral-gyeongnam-test",
    priority: 0.8,
    changeFrequency: "weekly",
    lastModifiedAt: "2026-07-15T00:00:00.000Z",
    region: "경남",
    city: "경남",
    district: "합천군",
    address: "경남 합천군 합천읍 합천호수로 1613",
    homepage: null,
    ctaUrl: "https://팔도플라워.com",
    place: { name: "합천추모공원 장례식장", category: "funeral", detailCategory: "장례식장 / 장례식장" },
    content: { faq: [], keywords: [], internalLinks: [] },
    placeBody: null,
    editorialBody: null,
    policyNote: null,
    ...overrides,
  }
}

describe("place landing copy mapping", () => {
  it("maps funeral, hospital, and other categories to distinct landing kinds", () => {
    // Given / When / Then: DB 카테고리 값이 랜딩 분기로 매핑된다.
    expect(resolvePlaceLandingKind("funeral")).toBe("funeral")
    expect(resolvePlaceLandingKind("hospital")).toBe("hospital")
    expect(resolvePlaceLandingKind("꽃집")).toBe("general")
    expect(resolvePlaceLandingKind(null)).toBe("general")
  })

  it("keeps situation copy separated by category without mixing", () => {
    // Given: 장례식장·병원·일반 페이지.
    const funeral = buildPlaceLandingCopy(makePage())
    const hospital = buildPlaceLandingCopy(makePage({ place: { name: "테스트병원", category: "hospital", detailCategory: null } }))
    const general = buildPlaceLandingCopy(makePage({ place: { name: "부산 해운대 꽃집", category: "꽃집", detailCategory: "근조화환 전문" } }))
    const generalPathDetail = buildPlaceLandingCopy(makePage({ place: { name: "109디자인", category: "건설회사", detailCategory: "서비스,산업 > 건설,건축 > 인테리어" } }))
    const generalWithoutPlace = buildPlaceLandingCopy(makePage({ place: null, title: "테스트 장소 근조화환" }))

    // Then: 조문 문구는 장례식장에만, 쾌유 문구는 병원에만 나타난다.
    expect(funeral.situationTitle).toBe("조문 화환, 이렇게 보내세요")
    expect(JSON.stringify(funeral.situationItems)).toContain("고인의 명복")
    expect(JSON.stringify(funeral.situationItems)).not.toContain("쾌유")
    expect(JSON.stringify(hospital.situationItems)).toContain("쾌유")
    expect(JSON.stringify(hospital.situationItems)).not.toContain("조문")
    expect(JSON.stringify(general.situationItems)).not.toContain("고인의 명복")
    expect(funeral.productOrder[0]?.name).toBe("근조화환")
    expect(general.productOrder[0]?.name).toBe("축하화환")
    expect(funeral.categoryLabel).toBe("장례식장")
    expect(hospital.categoryLabel).toBe("병원")
    expect(general.categoryLabel).toBe("꽃집 · 근조화환 전문")
    expect(generalPathDetail.categoryLabel).toBe("건설회사 · 인테리어")
    expect(generalWithoutPlace.categoryLabel).toBe("장소 안내")
    expect(generalWithoutPlace.heroTitle).toContain("테스트 장소 근조화환")
  })

  it("selects Korean particles by final consonant", () => {
    // Given / When / Then: 받침 유무에 따라 로/으로, 은/는이 결정된다.
    expect(directionalParticle("장례식장")).toBe("으로")
    expect(directionalParticle("테스트병원")).toBe("으로")
    expect(directionalParticle("빌라")).toBe("로")
    expect(directionalParticle("호텔")).toBe("로")
    expect(topicParticle("장례식장")).toBe("은")
    expect(topicParticle("꽃집스튜디오")).toBe("는")
  })
})

describe("order cta url", () => {
  it("appends only public tracking params without any internal id", () => {
    // Given: 한글 도메인 주문 URL과 장소 정보.
    const url = buildOrderCtaUrl(makePage())

    // Then: 공개 정보만 파라미터로 전달되고 도메인은 원형 그대로다.
    expect(url.startsWith("https://팔도플라워.com?")).toBe(true)
    expect(url).toContain("utm_source=place_page")
    expect(url).toContain(`place_slug=funeral-gyeongnam-test`)
    expect(url).toContain(`place_name=${new URLSearchParams({ v: "합천추모공원 장례식장" }).toString().slice(2)}`)
    expect(url).toContain(`region=${encodeURIComponent("경남")}`)
    expect(url).not.toContain("place_id")
    expect(url).not.toContain("seo_place_test")
  })

  it("appends the product param for category card ctas and respects existing query strings", () => {
    // Given: 이미 쿼리가 있는 주문 URL.
    const url = buildOrderCtaUrl(makePage({ ctaUrl: "https://example.com/order?src=a" }), { product: "근조화환" })

    // Then: &로 이어 붙고 상품 파라미터가 포함된다.
    expect(url.startsWith("https://example.com/order?src=a&")).toBe(true)
    expect(url).toContain(`product=${encodeURIComponent("근조화환")}`)
  })
})

describe("place landing rendering", () => {
  it("renders the funeral landing with approved notices and no delivery guarantees", () => {
    // Given: 장례식장 published 페이지.
    const page = makePage()

    // When: 랜딩을 정적 렌더링한다.
    const markup = renderToStaticMarkup(createElement(PlaceLanding, { page }))

    // Then: 승인 문구(접수 기준·배송지 참고·비제휴 고지·판매처 아님)와 전환 요소가 렌더링된다.
    expect(markup).toContain(HERO_INTAKE_NOTICE)
    expect(markup).toContain(PLACE_INFO_NOTICE)
    expect(markup).toContain(NON_AFFILIATION_NOTICE)
    expect(markup).toContain(buildHeroDisclaimer("합천추모공원 장례식장"))
    expect(markup).toContain("합천추모공원 장례식장으로 보내는 정성스러운 근조화환")
    expect(markup).toContain("화환 주문하기")
    expect(markup).toContain("근조화환")
    // 자사몰과 나란히 스마트스토어 주문 경로가 히어로·하단 두 곳에 있고, 일회성 광고 추적 값은 싣지 않는다.
    expect(markup.split("네이버 스마트스토어에서 주문").length - 1).toBe(2)
    expect(markup).toContain("https://smartstore.naver.com/free77888?nt_source=place_page&amp;nt_medium=referral&amp;nt_detail=")
    expect(markup).not.toContain("NaPm")
    expect(markup).toContain("주문은 이렇게 진행됩니다")
    expect(markup).toContain("배송지 참고 정보")
    expect(markup).toContain("자주 묻는 질문")
    // 금지: 확정 표현·제휴 암시가 없다 (‘제휴’ 단어는 비제휴 고지문 안에서만 등장해야 한다).
    expect(markup).not.toContain("당일 배송")
    expect(markup).not.toContain("공식 접수")
    expect(markup).not.toContain("어디든")
    expect(markup.split("제휴").length - 1).toBe(1)
    expect(markup).not.toMatch(/[0-9,]+\s*원/)
  })

  it("renders category-matched webp images with alt text and no typo path", () => {
    // Given: 3개 카테고리 페이지.
    const funeral = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage() }))
    const hospital = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage({ place: { name: "테스트병원", category: "hospital", detailCategory: null } }) }))
    const general = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage({ place: { name: "테스트상사", category: "건설회사", detailCategory: null } }) }))

    // Then: 카테고리별 Hero WebP와 상품 4종 WebP가 alt와 함께 렌더링된다 (next/image는 경로를 URL 인코딩한다).
    const encoded = (path: string) => encodeURIComponent(path)
    expect(funeral).toContain(encoded("/images/place-landing/hero/funeral-hero.webp"))
    expect(hospital).toContain(encoded("/images/place-landing/hero/hospital-hero.webp"))
    expect(general).toContain(encoded("/images/place-landing/hero/general-hero.webp"))
    for (const product of ["funeral-wreath", "celebration-wreath", "opening-plant", "bouquet"]) {
      expect(funeral).toContain(encoded(`/images/place-landing/products/${product}.webp`))
    }
    expect(funeral).toContain('alt="흰 국화 근조화환 3단 스탠드"')
    expect(funeral).toContain('alt="장례식장 로비에 놓인 흰 국화 근조화환"')
    // 오타 경로·원본 파일이 코드 출력에 없어야 한다.
    expect(funeral).not.toContain("place-ianding")
    expect(funeral).not.toContain(encodeURIComponent("place-ianding"))
    expect(funeral).not.toContain("celebration-wreath-source")
    expect(funeral).not.toContain(".png")
    expect(funeral).not.toContain(encodeURIComponent(".png"))
  })

  it("marks every primary order cta with the readability class", () => {
    // Given: 랜딩 전체 렌더 — 전역 `a { color: inherit }` 규칙이 text-white 유틸리티를 덮으므로,
    // Primary CTA는 pl-cta-primary(무레이어 흰색 고정)를 반드시 가져야 한다.
    const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage() }))

    // Then: Hero + 하단 + 모바일 고정 + 상품 카드 4개 = 7곳 전부 적용, secondary(상품 보기)는 미적용.
    expect(markup.split("pl-cta-primary").length - 1).toBe(7)
    const secondaryAnchors = [...markup.matchAll(/<a[^>]*>[^<]*상품 보기/g)].map((match) => match[0])
    expect(secondaryAnchors.length).toBeGreaterThan(0)
    for (const anchor of secondaryAnchors) {
      expect(anchor).not.toContain("pl-cta-primary")
    }
  })

  it("renders the mobile sticky cta bar with order and product links", () => {
    // Given: published 페이지.
    const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage() }))

    // Then: 하단 고정 CTA 바가 모바일 전용으로 렌더링된다.
    expect(markup).toContain("sm:hidden")
    expect(markup).toContain("fixed inset-x-0 bottom-0")
    expect(markup).toContain("#place-products")
  })

  it("falls back to default faq copy when the page has no faq content", () => {
    // Given: FAQ가 비어 있는 페이지.
    const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage() }))

    // Then: 기본 FAQ 5문이 렌더링되고 미확정 답변(가격 표기)이 없다.
    expect(markup).toContain("주문은 어떻게 하나요?")
    expect(markup).toContain("장소명이 검색되지 않을 때는 어떻게 하나요?")
    expect(markup).not.toMatch(/[0-9,]+\s*원/)
  })
})

// ── 예식장 분기 + 검수 옵트인 본문 (2026-09-17 콘텐츠 보강 1차) ──────────────
import { officialHomepageLabel, resolveCuratedBodyParagraphs } from "@/lib/public-seo/curated-body"

describe("wedding landing copy (중앙 판정 재사용)", () => {
  const weddingPage = makePage({
    slug: "area-gyeongnam-changwonsi-riberakeonbensyeon",
    place: { name: "리베라컨벤션", category: "숙박/행사", detailCategory: "웨딩홀 / 예식장" },
    title: "창원시 리베라컨벤션 축하화환 주문 안내",
    description: "리베라컨벤션 축하화환 주문은 행사 일정과 확인 후 페이지에서 진행하세요.",
    address: "경남 창원시 성산구 중앙대로100번길 9",
    district: "창원시",
  })

  it("routes 예식장명 celebration pages to the wedding variant — 개업·'축 발전' 안내가 사라진다", () => {
    const copy = buildPlaceLandingCopy(weddingPage)
    expect(copy.kind).toBe("wedding")
    expect(copy.eyebrowLabel).toContain("예식장 꽃배달")
    expect(copy.situationTitle).toBe("예식 축하화환, 이렇게 보내세요")
    // 근조 상품 카드도 예식장에서는 제외한다.
    expect(copy.productOrder.map((product) => product.key)).toEqual(["celebration", "opening", "bouquet"])
    const bodyText = copy.situationItems.map((item) => `${item.title} ${item.body}`).join(" ")
    expect(bodyText).toContain("예식 날짜")
    expect(bodyText).toContain("신랑·신부")
    expect(bodyText).toContain("축 결혼")
    expect(bodyText).not.toContain("개업")
    expect(bodyText).not.toContain("축 발전")
  })

  it("routes detailCategory 웨딩홀/예식장 places without '웨딩' in the name to the wedding variant", () => {
    const brandedWedding = makePage({
      slug: "area-seoul-gangnamgu-bilradeujidi-nonhyeon",
      place: { name: "빌라드지디 논현", category: "숙박/행사", detailCategory: "웨딩홀 / 예식장" },
      title: "빌라드지디 논현 축하화환 주문 안내",
    })
    const copy = buildPlaceLandingCopy(brandedWedding)
    expect(copy.kind).toBe("wedding")
    expect(copy.eyebrowLabel).toContain("예식장 꽃배달")
    expect(copy.situationTitle).toBe("예식 축하화환, 이렇게 보내세요")
  })

  it("keeps the ENTIRE wedding page HTML free of 근조·조문·장례 (상품 카드·공통 문구·대체 FAQ 포함)", () => {
    // Given: 콘텐츠 FAQ가 비어 있어 대체 FAQ까지 렌더되는 예식장 페이지 (가장 넓은 표면).
    const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: weddingPage }))

    // Then: 전체 HTML 기준 근조 문맥 0 — situationItems 문자열 검사가 아니라 실제 렌더 계약.
    expect(markup).not.toContain("근조")
    expect(markup).not.toContain("조문")
    expect(markup).not.toContain("장례")
    expect(markup).not.toContain("빈소")
    // And: 예식 문맥은 존재한다.
    expect(markup).toContain("축하화환")
    expect(markup).toContain("축 결혼")
  })

  // 2026-11 예식장 65곳의 공식 사이트 확인에서 화환 반입 허용을 명시한 곳은 0곳이었다.
  // 페이지가 "보낼 수 있다"로 읽히지 않도록, 시설에 직접 확인하라는 안내를 눈에 보이는 곳에 싣는다.
  describe("시설 반입 정책 확인 안내", () => {
    const text = (markup: string): string => markup.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")

    it("예식장 페이지는 예식장에 직접 확인하라는 안내를 화면에 보인다", () => {
      const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: weddingPage }))

      expect(venuePolicyNoticeFor("wedding")).not.toBeNull()
      for (const line of venuePolicyNoticeFor("wedding")?.lines ?? []) {
        expect(text(markup)).toContain(line)
      }
      expect(markup).toContain('id="venue-policy"')
      // 우리 서비스의 배송 가능 여부와 시설의 반입 허용을 따로 말한다.
      expect(text(markup)).toContain("화환 반입 허용 여부를 확인한 안내가 아니며")
      expect(text(markup)).toContain("주문 전에 예식장에 반입 가능 여부")
    })

    it("안내 문구는 시설이 화환을 받아 준다고 단정하지 않는다", () => {
      for (const kind of ["wedding", "general"] as const) {
        const joined = (venuePolicyNoticeFor(kind)?.lines ?? []).join(" ")
        for (const claim of ["반입이 가능합니다", "반입 가능합니다", "받아 줍니다", "진열할 수 있습니다", "보낼 수 있습니다", "제휴", "지정"]) {
          expect(joined, `${kind}: ${claim}`).not.toContain(claim)
        }
      }
    })

    it("행사장·사업장(general) 페이지에도 받는 장소에 확인하라는 안내가 보인다", () => {
      const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage({ place: { name: "테스트상사", category: "건설회사", detailCategory: null } }) }))
      expect(text(markup)).toContain("주문 전에 받는 장소에 반입 가능 여부")
    })

    it("호텔·사업장(general) 페이지에는 근조 상품 카드와 근조 문맥이 없다", () => {
      for (const place of [
        { name: "테스트호텔", category: "호텔", detailCategory: null },
        { name: "테스트상사", category: "건설회사", detailCategory: null },
      ]) {
        const page = makePage({ place, title: `${place.name} 축하화환 주문 안내`, description: `${place.name} 축하화환 주문 안내입니다.` })
        expect(buildPlaceLandingCopy(page).productOrder.map((product) => product.name)).not.toContain("근조화환")
        const markup = renderToStaticMarkup(createElement(PlaceLanding, { page }))
        for (const term of ["근조", "조문", "빈소"]) {
          expect(markup, `${place.name}: ${term}`).not.toContain(term)
        }
      }
    })

    it("장례식장·병원 페이지에는 싣지 않는다", () => {
      expect(venuePolicyNoticeFor("funeral")).toBeNull()
      expect(venuePolicyNoticeFor("hospital")).toBeNull()
      const funeral = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage() }))
      expect(funeral).not.toContain('id="venue-policy"')
    })

    it("본문 옵트인 페이지가 아니어도 공식 홈페이지 링크를 보인다", () => {
      const page = { ...weddingPage, homepage: "https://www.example-wedding.co.kr/" }
      const markup = renderToStaticMarkup(createElement(PlaceLanding, { page }))

      expect(markup).toContain('href="https://www.example-wedding.co.kr/"')
      expect(text(markup)).toContain("공식 홈페이지 (www.example-wedding.co.kr)")
    })

    it("홈페이지가 없거나 http(s)가 아니면 링크 없이 안내만 보인다", () => {
      for (const homepage of [null, "javascript:alert(1)", "not a url"]) {
        const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: { ...weddingPage, homepage } }))
        expect(markup).toContain('id="venue-policy"')
        expect(text(markup)).not.toContain("공식 홈페이지 (")
        expect(markup).not.toContain("javascript:")
      }
    })

    it("안내를 실어도 예식장 페이지 전체에 근조 문맥이 섞이지 않는다", () => {
      const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: { ...weddingPage, homepage: "https://www.example-wedding.co.kr/" } }))
      for (const term of ["근조", "조문", "장례", "빈소"]) {
        expect(markup).not.toContain(term)
      }
    })
  })

  it("keeps the funeral page HTML in 근조 문맥 (회귀 방지)", () => {
    const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: makePage() }))
    expect(markup).toContain("근조화환")
    expect(markup).toContain("조문")
    expect(markup).not.toContain("축 결혼")
  })

  it("keeps non-wedding celebration and funeral pages unchanged", () => {
    const hotel = buildPlaceLandingCopy(makePage({ place: { name: "아이스퀘어호텔", category: "숙박/행사", detailCategory: null } }))
    expect(hotel.kind).toBe("general") // 예식장 명칭 근거 없는 호텔은 기존 일반 분기 유지
    const pension = buildPlaceLandingCopy(makePage({ place: { name: "바다뷰컨벤션펜션", category: "숙박/행사", detailCategory: null } }))
    expect(pension.kind).toBe("general") // 숙박시설명 방어 유지
    const funeral = buildPlaceLandingCopy(makePage())
    expect(funeral.kind).toBe("funeral")
    expect(funeral.situationItems.map((item) => item.body).join(" ")).toContain("근조화환")
  })
})

describe("장소 본문 공개 (검수 편집 본문만)", () => {
  const LEGACY_SLUG = "funeral-gyeongbuk-andongsi-andongjeonmunjangryesikjang"
  const editorialBody = { paragraphs: ["검수한 첫 문단입니다.", "검수한 둘째 문단입니다."], sources: [], reviewedAt: "2026-11-10" }

  it("편집 본문이 붙은 페이지만 본문을 돌려준다 — DB 본문은 어떤 slug에서도 쓰지 않는다", () => {
    expect(resolveCuratedBodyParagraphs(makePage({ slug: "funeral-gyeongnam-other", placeBody: "일반 안내 본문입니다." }))).toBeNull()
    // 예전 옵트인 slug라도 편집 본문이 없으면 DB 본문으로 돌아가지 않는다.
    expect(resolveCuratedBodyParagraphs(makePage({ slug: LEGACY_SLUG, placeBody: "첫 문단입니다.\n\n둘째 문단입니다." }))).toBeNull()
    expect(resolveCuratedBodyParagraphs(makePage({ slug: LEGACY_SLUG, placeBody: "DB 본문", editorialBody }))).toEqual(editorialBody.paragraphs)
    expect(resolveCuratedBodyParagraphs(makePage({ editorialBody: { ...editorialBody, paragraphs: [] } }))).toBeNull()
  })

  it("renders the 확인 안내 section with 공식 홈페이지 link only for pages with an editorial body", () => {
    const curated = makePage({
      slug: LEGACY_SLUG,
      place: { name: "안동전문장례식장", category: "funeral", detailCategory: null },
      placeBody: "노출되면 안 되는 DB 본문",
      editorialBody,
      homepage: "http://www.8210101.com/",
    })
    const markup = renderToStaticMarkup(createElement(PlaceLanding, { page: curated }))
    expect(markup).toContain("안동전문장례식장 확인 안내")
    expect(markup).toContain("검수한 첫 문단입니다.")
    expect(markup).not.toContain("노출되면 안 되는 DB 본문")
    expect(markup).toContain('href="http://www.8210101.com/"')
    expect(markup).toContain("공식 홈페이지 (www.8210101.com)")

    const plain = makePage({ slug: LEGACY_SLUG, placeBody: "노출되면 안 되는 본문" })
    const plainMarkup = renderToStaticMarkup(createElement(PlaceLanding, { page: plain }))
    expect(plainMarkup).not.toContain("확인 안내")
    expect(plainMarkup).not.toContain("노출되면 안 되는 본문")
  })

  it("keeps homepage labels safe — 잘못된 URL은 링크를 만들지 않는다", () => {
    expect(officialHomepageLabel("http://www.8210101.com/")).toBe("www.8210101.com")
    expect(officialHomepageLabel("javascript:alert(1)")).toBeNull()
    expect(officialHomepageLabel("not-a-url")).toBeNull()
  })
})
