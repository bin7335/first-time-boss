import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'monopoly',
  topic: '독점',
  theme: 'economy',
  q: '원두를 파는 회사가 딱 한 곳뿐이라 다른 데서 살 수 없다면, 어떤 일이 생기기 쉬울까요?',
  choices: ['값이 저절로 내려가요', '품질이 반드시 좋아져요', '값을 마음대로 올리기 쉬워요'],
  answer: 2,
  why: '경쟁자가 없는 독점은 값을 높이고 품질을 소홀히 하기 쉬워요. 그래서 나라에서 공정한 경쟁을 지키도록 살펴요.',
}

export default item
