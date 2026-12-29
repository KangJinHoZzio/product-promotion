// 문구, 숫자, 장면 길이. 여기서만 고친다.
export const list = 29000, discount = 30, sale = 20300;
if (Math.round(list * (1 - discount / 100)) !== sale) throw new Error('할인 가격이 맞지 않습니다');
export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export const text = {
  notice: '연습용 가상 제품',
  name: 'Hello Clear',
  hello: '소리가 먼저 인사합니다',
  hero: '속까지 투명한 무선 이어폰',
  features: ['속까지 보이는 디자인', '귀에 편안하게', '열면 바로 보이는 상태'],
  chart: '착용 전과 후',
  chartNote: '실습용 가상 데이터이며, 실제 시험 결과가 아닙니다',
  parts: '제품 구성',
  likes: '좋아요 예시 화면',
  likesNote: '실제 고객 반응이 아닌 모의 카운트',
  reel: ['짧은 영상으로', '먼저 만나보세요'],
  site: 'www.helloclear.example',
  siteNote: '사이트 시안',
  priceNote: '실습용 가상 가격',
  end: '오늘의 첫 소리, Hello.',
  cta: 'Hello Clear 만나보기',
};
// 0~100 가상 지수
export const chart = [
  {label: '주변 소음 크기', before: 80, after: 25},
  {label: '소리 선명도', before: 40, after: 90},
];
export const places = [
  {src: 'showcase/subway.png', label: '지하철에서도'},
  {src: 'showcase/cafe.png', label: '카페에서도'},
  {src: 'showcase/street.png', label: '거리에서도'},
];
export const parts = [
  {src: 'showcase/left.png', label: '왼쪽 이어버드', scale: 1},
  {src: 'showcase/right.png', label: '오른쪽 이어버드', scale: 1},
  {src: 'showcase/case-closed.png', label: '충전 케이스', scale: 1},
];
export const likeTotal = 1284;
export const c = {bg: '#060D15', ink: '#0A1722', text: '#F2F8FB', sub: '#A9BFCC', line: '#25404F', cyan: '#7FE0FF', gold: '#E9BE7A', orange: '#FF7321'};
// 장면 길이(프레임). 합계 1350 = 45초
export const len = [120, 120, 120, 150, 150, 120, 120, 180, 120, 150];
