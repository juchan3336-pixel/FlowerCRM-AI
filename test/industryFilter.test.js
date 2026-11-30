import assert from "node:assert/strict";
import test from "node:test";

import { isIndustryMatch } from "../src/industryFilter.js";

test("accepts broader valid Kakao industry labels", () => {
  assert.equal(isIndustryMatch("회계사무소", "세무회계사무소", "한빛세무회계사무소"), true);
  assert.equal(isIndustryMatch("회계법인", "서비스,산업 > 전문대행 > 공인회계사", "신원회계법인"), true);
  assert.equal(isIndustryMatch("세무사무소", "세무회계", "김기찬세무회계사무소"), true);
  assert.equal(isIndustryMatch("법률사무소", "법무사사무소", "새울산법무사사무소"), true);
  assert.equal(isIndustryMatch("의원", "클리닉", "서울피부과클리닉"), true);
  assert.equal(isIndustryMatch("자동차판매점", "자동차영업소", "현대자동차 울산판매대리점"), true);
});

test("excludes non-parlor funeral noise and non-venue wedding shops", () => {
  assert.equal(isIndustryMatch("장례식장", "장례식장 / 장례식장", "가천대길병원 장례식장"), true);
  assert.equal(isIndustryMatch("장례식장", "장례식장 / 반려동물장례", "21그램 반려동물장례식장"), false);
  assert.equal(isIndustryMatch("장례식장", "장례식장 / 장례", "SJ산림조합상조"), false);
  assert.equal(isIndustryMatch("장례식장", "장례식장 / 납골당", "e편한자리추모공원"), false);
  assert.equal(isIndustryMatch("장례식장", "장례식장 / 장례식장", "파주문산장례문화원 장례식장근조화환"), false);
  assert.equal(isIndustryMatch("웨딩홀", "웨딩홀 / 예식장", "63컨벤션센터"), true);
  assert.equal(isIndustryMatch("웨딩홀", "웨딩홀 / 간판", "CC싸인"), false);
  assert.equal(isIndustryMatch("웨딩홀", "웨딩홀 / 웨딩드레스", "라포레 웨딩드레스"), false);
});
