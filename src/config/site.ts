/**
 * 사이트 전역 설정
 * - betaFree: 베타 기간에는 Pro 모드 등 모든 기능 무료 (로그인은 선택, 기록 동기화용)
 *   정식 오픈 때 false 로 바꾸면 회원 10회 / Pro 무제한 정책이 다시 적용됩니다.
 * - 광고(AdSense)는 앱 화면에 넣지 않습니다. 가이드·소개 페이지에서만 나옵니다(scripts/guides.ts).
 */
export const SITE = {
  name: '실모벅벅',
  fullName: '실모벅벅 - 모의고사 타이머',
  betaFree: true,
  /** 공유 문구·결과 카드에 들어가는 대표 주소 */
  url: 'https://silbuk.com',
};
