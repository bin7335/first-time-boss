import { useEffect, useState } from 'react'
import DesignDemo from './demo/DesignDemo'
import { Game } from './game/Game'
import { Start } from './game/Start'
import { useGame } from './game/store'

/** 주소 끝에 #design을 붙이면 디자인 데모(가구·캐릭터·마을 미리 보기)가, #moves를 붙이면 그 안의 동작 모음이, #crowd를 붙이면 손님 모음이 열립니다. */
function useHash(): string {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

export default function App() {
  const hash = useHash()
  const screen = useGame((s) => s.screen)
  if (hash === '#design' || hash === '#moves' || hash === '#crowd') return <DesignDemo />
  return screen === 'play' ? <Game /> : <Start />
}
