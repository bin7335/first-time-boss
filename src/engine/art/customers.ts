// 가게 손님·지나가는 주민의 모습을 무작위로(하지만 같은 씨앗이면 늘 같게) 뽑습니다.
// 동물 10종 × 동물마다 자연스러운 털빛 몇 가지 × 옷 색 × 소품(모자·안경·목도리·가방) × 키를 섞어요.
import type { AnimalKind, AvatarLook, BagKind, HatKind } from '../types'

/** 동물별 털빛(털, 무늬·주둥이 색). 첫 번째는 원래 쓰던 색입니다. */
export const FUR: Record<AnimalKind, [fur: string, accent: string][]> = {
  dog: [
    ['#f6e7d2', '#b98a66'], // 크림
    ['#e8b878', '#fff3e0'], // 황금
    ['#a87a5a', '#f1dcc4'], // 갈색
    ['#fbf6ef', '#c9a184'], // 흰둥이
    ['#6a5f5a', '#efe4da'], // 검둥이
  ],
  cat: [
    ['#f4c98b', '#fff6e6'], // 치즈
    ['#cfd3dc', '#ffffff'], // 회색
    ['#5c5860', '#f3ecee'], // 까망
    ['#b48a6a', '#f3e3d0'], // 고등어
    ['#efe3d3', '#8a6f5e'], // 샴
  ],
  bear: [
    ['#e6c3a0', '#fbe9d6'], // 연갈색
    ['#a77b5a', '#e8cfb3'], // 갈색
    ['#735849', '#dcc3a8'], // 진갈색
    ['#f6f2ea', '#e3d6c6'], // 북극곰
    ['#d9a066', '#f6e1c3'], // 꿀색
  ],
  rabbit: [
    ['#e9e4f5', '#f7c6d0'], // 연보라빛 흰색
    ['#fffaf4', '#f7c6d0'], // 흰색
    ['#c9a27f', '#f3dfcf'], // 갈색
    ['#b9b6bd', '#f2e2e8'], // 회색
    ['#625c60', '#efd3da'], // 까망
  ],
  fox: [
    ['#f2a676', '#fff4e6'], // 주황
    ['#e3875a', '#fff0e0'], // 붉은여우
    ['#f4f1ec', '#d9dde6'], // 북극여우
    ['#a9a19a', '#f0ebe4'], // 회색여우
  ],
  penguin: [
    ['#5d6b86', '#ffffff'], // 남색
    ['#43475a', '#ffffff'], // 검정
    ['#a9adb5', '#f6f6f6'], // 새끼 회색
    ['#6f8fb0', '#fffaf0'], // 파랑
  ],
  otter: [
    ['#b98f72', '#f3e0cc'], // 갈색
    ['#8a6650', '#efd9c4'], // 진갈색
    ['#cfae8e', '#f8ecdc'], // 연갈색
  ],
  owl: [
    ['#b9a48c', '#f6ead9'], // 갈색
    ['#f1eee7', '#ffffff'], // 흰올빼미
    ['#d8b88f', '#fff6ea'], // 가면올빼미
    ['#9d978f', '#ebe5dd'], // 회색
  ],
  deer: [
    ['#dcb48e', '#fbefe0'], // 꽃사슴
    ['#c8956a', '#fff3e3'], // 붉은 갈색
    ['#b08a6e', '#f6e6d4'], // 고동색
  ],
  hamster: [
    ['#f6d9a6', '#ffffff'], // 골든
    ['#e9b98a', '#fff7ec'], // 진한 골든
    ['#cfc8c0', '#ffffff'], // 회색
    ['#fffaf0', '#f6d9a6'], // 흰색
    ['#c99a6e', '#fbefe0'], // 갈색
  ],
}

/** 옷 색. 크림 배경에 어울리는 부드러운 색 위주에 진한 색을 조금 섞었습니다. */
export const OUTFITS = [
  '#f08f72', '#8fb8de', '#8fc9a8', '#f6c85f', '#c5b4ea', '#9fd3c0', '#f3a6a0', '#5b6b8c',
  '#e9788a', '#f3a36b', '#8fa9c9', '#b5d38a', '#d7a5c9', '#7fb5b0', '#e8d6b0', '#a88c74',
  '#6f9a7a', '#d96f5a', '#f4e1a1', '#7a8cc9',
]

/** 모자·목도리·가방 색(소품은 옷보다 조금 또렷하게) */
export const TRIMS = [
  '#e25f4f', '#f2b134', '#4f8fc9', '#5aa57a', '#8b6cc4', '#f4f0e6', '#4a4f63', '#e98aa6', '#7b5b45', '#3fa3a0',
]

const HATS: HatKind[] = ['cap', 'beanie', 'beret']
const BAGS: BagKind[] = ['backpack', 'crossbody']
const ANIMALS = Object.keys(FUR) as AnimalKind[]

/** 뿔이 있는 사슴은 모자를 쓰지 않아요. 토끼는 귀가 빠져나오는 비니만 씁니다. */
function hatsFor(animal: AnimalKind): HatKind[] {
  if (animal === 'deer') return []
  if (animal === 'rabbit') return ['beanie']
  return HATS
}

/** 같은 rnd라면 언제나 같은 손님이 나옵니다. avoid와 동물·옷이 같으면(대표와 헷갈리면) 다시 뽑아요. */
export function customerLook(rnd: () => number, avoid?: AvatarLook): AvatarLook {
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)]
  let animal = pick(ANIMALS)
  let outfit = pick(OUTFITS)
  for (let i = 0; i < 6 && avoid && animal === avoid.animal && outfit === avoid.outfit; i++) {
    animal = pick(ANIMALS)
    outfit = pick(OUTFITS)
  }
  if (avoid && animal === avoid.animal && outfit === avoid.outfit) outfit = OUTFITS[(OUTFITS.indexOf(outfit) + 1) % OUTFITS.length]
  const [fur, accent] = pick(FUR[animal])
  const look: AvatarLook = { animal, fur, accent, outfit }

  const hats = hatsFor(animal)
  if (hats.length && rnd() < 0.42) {
    look.hat = pick(hats)
    look.hatColor = pick(TRIMS)
  }
  if (rnd() < 0.24) look.glasses = true
  if (rnd() < 0.26) look.scarf = pick(TRIMS)
  if (rnd() < 0.34) {
    look.bag = pick(BAGS)
    look.bagColor = pick(TRIMS)
  }
  // 열에 하나쯤은 아이 손님(작게), 나머지는 키를 조금씩 다르게
  look.scale = rnd() < 0.1 ? 0.74 + rnd() * 0.06 : 0.88 + rnd() * 0.2
  return look
}

/** 씨앗 하나로 손님 n명을 뽑습니다. */
export function customerLooks(seed: number, n: number, avoid?: AvatarLook): AvatarLook[] {
  const rnd = seededRandom(seed)
  return Array.from({ length: n }, () => customerLook(rnd, avoid))
}

/** 씨앗으로 정해지는 난수(mulberry32) */
export function seededRandom(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
