// 운영 작업(ops task) — 관리자 세션 없이, 미리 고정한 대상에만 한 번 실행하는 검토 해소·콘텐츠 보정.
//
// 관리자 화면의 "검토 해소"·본문 보정은 로그인 세션이 있어야 한다. 무인 캠페인의 결과를 사람이 읽고
// 고칠 때 쓸 수 있도록, 같은 서버 코어(resolveNeedsReviewItem·correctReadyContent)를 이미 인증된
// batch pump 안에서 호출한다. 임의 수정 endpoint를 여는 것이 아니다:
//   - 무엇을 할지는 settings.ops_task JSON에 대상 ID·예상 해시·바꿀 필드까지 고정돼 있어야 한다
//   - 작업 ID당 정확히 한 번만 실행된다 (결과 행 INSERT가 claim — 이미 있으면 실행하지 않는다)
//   - 만료 시각이 지나면 실행하지 않는다
// 이 파일은 순수 해석만 한다.
import type { ResolvableField } from "./needs-review-resolution"
import { parsePublishedFaqCorrectionStep, type PublishedFaqCorrectionStep } from "./published-faq-correction"
import { hasDuplicateRegistryTargets, parseRegistryVerifyStep, type RegistryVerifyStep } from "./registry-verify"

// ready 보정으로 바꿀 수 있는 필드 — 문장 필드만. FAQ·키워드·내부 링크는 선택 계층(회피·감사)과 묶여 있어 제외한다.
export const READY_CORRECTION_FIELDS = ["title", "body", "meta_description"] as const satisfies readonly ResolvableField[]
export type ReadyCorrectionField = (typeof READY_CORRECTION_FIELDS)[number]
export type ReadyCorrectionEdits = Partial<Record<ReadyCorrectionField, string>>

// ready 보정에서 FAQ는 통째로 바꾸지 않는다 — 답변 한 개만, 질문·순서·개수는 그대로.
// 질문을 바꾸면 FAQ 주제 선택(회피·감사)과 어긋나므로 질문 문구는 기대값으로 고정해 확인만 한다.
export type ReadyFaqAnswerEdit = { readonly index: number; readonly expectedQuestion: string; readonly answer: string }
export const READY_FAQ_MAX_INDEX = 9

export const OPS_TASK_SETTING_KEY = "ops_task"
export const OPS_TASK_MAX_STEPS = 10
// 검토 해소(resolve-needs-review)는 한 건이 품질 재평가 두 번 + 적용 + SEO 준비라 수 초씩 걸린다.
// 2026-11-10: 10건을 한 작업에 담았다가 8건 뒤 함수가 끝나 9번째 item이 processing에 고립됐다. 작업당 5건까지만 받는다.
export const OPS_TASK_MAX_RESOLVE_STEPS = 5
// 공공등록 확인은 step마다 외부 공공 사이트를 한 번 읽는다 — 작업당 건수를 따로 제한해 요청 수와 시간을 묶어 둔다.
export const OPS_TASK_MAX_REGISTRY_STEPS = 10

export function opsTaskResultKey(taskId: string): string {
  return `ops_task_result:${taskId}`
}

export type OpsTaskStep =
  // edits는 선택 — 문장 필드(title/body/meta_description)만. 편집이 있으면 검토한 글의 해시(expectedGeneratedHash)가 반드시 함께 있어야 한다.
  | { readonly kind: "resolve-needs-review"; readonly itemId: string; readonly generationId: string; readonly edits?: ReadyCorrectionEdits; readonly expectedGeneratedHash?: string }
  | { readonly kind: "correct-ready"; readonly placeId: string; readonly generationId: string; readonly expectedContentHash: string; readonly edits: ReadyCorrectionEdits; readonly faqAnswer?: ReadyFaqAnswerEdit; readonly reason: string }
  // 게시된 페이지의 FAQ 답변 한 개 보정 — published-faq-correction.ts
  | PublishedFaqCorrectionStep
  // 공공등록(e하늘) 근거로 장례식장 확인 상태 기록 — registry-verify.ts
  | RegistryVerifyStep

export type OpsTask = {
  readonly id: string
  readonly expiresAt: string
  // 감사 기록에 남는 주체 — 사용자 이메일을 가장하지 않는다.
  readonly actor: string
  // 중단된 작업이 남긴 게시 금지(publish_freeze)를 넘겨받아 실행할 때 그 작업 ID. 새 작업이면 null.
  // 키 자체는 반드시 있어야 한다 — 빠뜨린 설정을 "넘겨받지 않음"으로 조용히 해석하지 않는다.
  readonly inheritFreezeFrom: string | null
  readonly steps: readonly OpsTaskStep[]
}

const TASK_ID_PATTERN = /^[a-z0-9][a-z0-9-]{2,49}$/
const ACTOR_PATTERN = /^ops:[a-z0-9][a-z0-9-]{1,39}$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SHA256_PATTERN = /^[0-9a-f]{64}$/

// 엄격 해석 — 한 항목이라도 어긋나면 작업 없음(null). 일부 step만 골라 실행하지 않는다.
export function parseOpsTask(value: unknown): OpsTask | null {
  if (!isRecord(value)) {
    return null
  }
  const { id, expiresAt, actor, steps, inheritFreezeFrom } = value
  if (typeof id !== "string" || !TASK_ID_PATTERN.test(id)) {
    return null
  }
  if (typeof expiresAt !== "string" || Number.isNaN(Date.parse(expiresAt))) {
    return null
  }
  if (typeof actor !== "string" || !ACTOR_PATTERN.test(actor)) {
    return null
  }
  if (inheritFreezeFrom !== null && (typeof inheritFreezeFrom !== "string" || !TASK_ID_PATTERN.test(inheritFreezeFrom) || inheritFreezeFrom === id)) {
    return null
  }
  if (!Array.isArray(steps) || steps.length === 0 || steps.length > OPS_TASK_MAX_STEPS) {
    return null
  }
  const parsed: OpsTaskStep[] = []
  for (const raw of steps) {
    const step = parseStep(raw)
    if (step === null) {
      return null
    }
    parsed.push(step)
  }
  if (parsed.filter((step) => step.kind === "resolve-needs-review").length > OPS_TASK_MAX_RESOLVE_STEPS) {
    return null
  }
  const registrySteps = parsed.filter((step): step is RegistryVerifyStep => step.kind === "registry-verify")
  // 같은 장소·같은 시설 번호가 두 번 나오면 받지 않는다 — 같은 시설의 두 행이 차례로 확인되는 것을 막는다.
  if (registrySteps.length > OPS_TASK_MAX_REGISTRY_STEPS || hasDuplicateRegistryTargets(registrySteps)) {
    return null
  }
  return { id, expiresAt, actor, inheritFreezeFrom, steps: parsed }
}

function parseStep(raw: unknown): OpsTaskStep | null {
  if (!isRecord(raw)) {
    return null
  }
  if (raw["kind"] === "resolve-needs-review") {
    return parseResolveStep(raw)
  }
  if (raw["kind"] === "correct-published-faq") {
    return parsePublishedFaqCorrectionStep(raw)
  }
  if (raw["kind"] === "registry-verify") {
    return parseRegistryVerifyStep(raw)
  }
  if (raw["kind"] === "correct-ready") {
    const { placeId, generationId, expectedContentHash, edits, reason, faqAnswer } = raw
    if (!isUuid(placeId) || !isUuid(generationId) || typeof expectedContentHash !== "string" || !SHA256_PATTERN.test(expectedContentHash)) {
      return null
    }
    if (typeof reason !== "string" || reason.trim().length === 0) {
      return null
    }
    if (!isRecord(edits)) {
      return null
    }
    const parsedFaqAnswer = faqAnswer === undefined ? undefined : parseReadyFaqAnswer(faqAnswer)
    if (parsedFaqAnswer === null) {
      return null
    }
    const keys = Object.keys(edits)
    // 바꿀 것이 하나는 있어야 한다 — 문장 필드 또는 FAQ 답변 한 개.
    if ((keys.length === 0 && parsedFaqAnswer === undefined) || !keys.every((key) => (READY_CORRECTION_FIELDS as readonly string[]).includes(key))) {
      return null
    }
    const parsedEdits: Record<string, string> = {}
    for (const key of keys) {
      const text = edits[key]
      if (typeof text !== "string" || text.trim().length === 0) {
        return null
      }
      parsedEdits[key] = text
    }
    return { kind: "correct-ready", placeId, generationId, expectedContentHash, edits: parsedEdits, ...(parsedFaqAnswer === undefined ? {} : { faqAnswer: parsedFaqAnswer }), reason }
  }
  return null
}

const RESOLVE_STEP_KEYS = ["kind", "itemId", "generationId", "edits", "expectedGeneratedHash"]

// 검토 해소 step — 모르는 키는 받지 않는다. FAQ·키워드·내부 링크 편집은 이 경로로 넘기지 않는다(선택 계층과 묶여 있다).
function parseResolveStep(raw: Record<string, unknown>): OpsTaskStep | null {
  if (!Object.keys(raw).every((key) => RESOLVE_STEP_KEYS.includes(key))) {
    return null
  }
  const { itemId, generationId, edits, expectedGeneratedHash } = raw
  if (!isUuid(itemId) || !isUuid(generationId)) {
    return null
  }
  if (edits === undefined && expectedGeneratedHash === undefined) {
    return { kind: "resolve-needs-review", itemId, generationId }
  }
  // 편집과 해시는 함께만 — 해시 없는 편집은 검토 뒤 바뀐 글에 덮어쓸 수 있고, 편집 없는 해시는 의도가 불분명하다.
  if (!isRecord(edits) || typeof expectedGeneratedHash !== "string" || !SHA256_PATTERN.test(expectedGeneratedHash)) {
    return null
  }
  const keys = Object.keys(edits)
  if (keys.length === 0 || !keys.every((key) => (READY_CORRECTION_FIELDS as readonly string[]).includes(key))) {
    return null
  }
  const parsedEdits: Record<string, string> = {}
  for (const key of keys) {
    const text = edits[key]
    if (typeof text !== "string" || text.trim().length === 0) {
      return null
    }
    parsedEdits[key] = text
  }
  return { kind: "resolve-needs-review", itemId, generationId, edits: parsedEdits, expectedGeneratedHash }
}

function parseReadyFaqAnswer(raw: unknown): ReadyFaqAnswerEdit | null {
  if (!isRecord(raw)) {
    return null
  }
  const { index, expectedQuestion, answer } = raw
  if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index > READY_FAQ_MAX_INDEX) {
    return null
  }
  if (typeof expectedQuestion !== "string" || expectedQuestion.trim().length === 0) {
    return null
  }
  // 답변은 한 줄 — FAQ 편집 형식(질문 | 답변, 줄 단위)과 화면 표시가 같은 문장을 유지하게.
  if (typeof answer !== "string" || answer.trim().length === 0 || /[\r\n]/.test(answer)) {
    return null
  }
  return { index, expectedQuestion, answer }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value)
}

export function isOpsTaskExpired(task: OpsTask, nowIso: string): boolean {
  return Date.parse(nowIso) >= Date.parse(task.expiresAt)
}
