import type { DollLook, Student } from '@contracts/guild'
import { baseImgFor, itemById } from '@contracts/guild'
import { cn } from '@/lib/utils'

const INK = '#241d16'

/**
 * 向量五官：viewBox 0 0 100 100，與基底圖同尺寸（82% 寬、置中）疊加。
 * 座標已依底圖實測臉部橢圓校正（臉心 46.4%, 37.3%）：
 * 眼 (34.5, 32.4) / (56.7, 32.4)，嘴 (45.6, 42.9)，腮紅 (28.9/62.3, 37.9)
 */
function Face({ look }: { look: DollLook }) {
  const exL = 34.5
  const exR = 56.7
  const ey = 32.4
  const mx = 45.6
  const my = 42.9

  const eyes = () => {
    switch (look.eyes) {
      case 'round':
        return (
          <g fill={INK}>
            <ellipse cx={exL} cy={ey} rx={3.1} ry={3.7} />
            <ellipse cx={exR} cy={ey} rx={3.1} ry={3.7} />
            <circle cx={exL + 1} cy={ey - 1.2} r={1} fill="#fff" />
            <circle cx={exR + 1} cy={ey - 1.2} r={1} fill="#fff" />
          </g>
        )
      case 'sparkle':
        return (
          <g fill={INK}>
            <ellipse cx={exL} cy={ey} rx={2.9} ry={3.5} />
            <ellipse cx={exR} cy={ey} rx={2.9} ry={3.5} />
            <path d={`M ${exL + 0.6} ${ey - 1.8} l 0.55 1.15 1.25 0.18 -0.9 0.88 0.22 1.24 -1.12 -0.58 -1.11 0.58 0.21 -1.24 -0.9 -0.88 1.25 -0.18 z`} fill="#fff" />
            <path d={`M ${exR + 0.6} ${ey - 1.8} l 0.55 1.15 1.25 0.18 -0.9 0.88 0.22 1.24 -1.12 -0.58 -1.11 0.58 0.21 -1.24 -0.9 -0.88 1.25 -0.18 z`} fill="#fff" />
          </g>
        )
      case 'happy':
        return (
          <g stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none">
            <path d={`M ${exL - 3.1} ${ey + 1} Q ${exL} ${ey - 3.6} ${exL + 3.1} ${ey + 1}`} />
            <path d={`M ${exR - 3.1} ${ey + 1} Q ${exR} ${ey - 3.6} ${exR + 3.1} ${ey + 1}`} />
          </g>
        )
      case 'dot':
        return (
          <g fill={INK}>
            <circle cx={exL} cy={ey} r={2} />
            <circle cx={exR} cy={ey} r={2} />
          </g>
        )
      case 'determined':
        return (
          <g>
            <g fill={INK}>
              <ellipse cx={exL} cy={ey + 0.4} rx={2.6} ry={3} />
              <ellipse cx={exR} cy={ey + 0.4} rx={2.6} ry={3} />
            </g>
            <g stroke={INK} strokeWidth={1.4} strokeLinecap="round">
              <path d={`M ${exL - 3.4} ${ey - 4.6} L ${exL + 2.6} ${ey - 3.2}`} />
              <path d={`M ${exR + 3.4} ${ey - 4.6} L ${exR - 2.6} ${ey - 3.2}`} />
            </g>
          </g>
        )
      case 'heart':
        return (
          <g fill="#e0576a">
            <path d={`M ${exL} ${ey + 2.6} c -3.4 -2.6 -5.6 -5 -4.4 -7.4 c 0.9 -1.8 3.2 -1.9 4.4 -0.3 c 1.2 -1.6 3.5 -1.5 4.4 0.3 c 1.2 2.4 -1 4.8 -4.4 7.4 z`} />
            <path d={`M ${exR} ${ey + 2.6} c -3.4 -2.6 -5.6 -5 -4.4 -7.4 c 0.9 -1.8 3.2 -1.9 4.4 -0.3 c 1.2 -1.6 3.5 -1.5 4.4 0.3 c 1.2 2.4 -1 4.8 -4.4 7.4 z`} />
          </g>
        )
      default:
        return null
    }
  }

  const mouth = () => {
    switch (look.mouth) {
      case 'smile':
        return <path d={`M ${mx - 3.8} ${my - 1} Q ${mx} ${my + 4} ${mx + 3.8} ${my - 1}`} stroke={INK} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      case 'open':
        return (
          <g>
            <path d={`M ${mx - 4} ${my - 1.4} Q ${mx} ${my + 6.4} ${mx + 4} ${my - 1.4} Q ${mx} ${my + 0.6} ${mx - 4} ${my - 1.4} z`} fill={INK} />
            <ellipse cx={mx} cy={my + 2.6} rx={2.2} ry={1.2} fill="#e08a8a" />
          </g>
        )
      case 'cat':
        return (
          <g stroke={INK} strokeWidth={1.7} strokeLinecap="round" fill="none">
            <path d={`M ${mx - 4} ${my - 0.8} Q ${mx - 2} ${my + 2.2} ${mx} ${my - 0.2}`} />
            <path d={`M ${mx} ${my - 0.2} Q ${mx + 2} ${my + 2.2} ${mx + 4} ${my - 0.8}`} />
          </g>
        )
      case 'wow':
        return <ellipse cx={mx} cy={my} rx={2.2} ry={2.8} fill={INK} />
      case 'grin':
        return (
          <g>
            <path d={`M ${mx - 4.6} ${my - 1.6} Q ${mx} ${my + 5.2} ${mx + 4.6} ${my - 1.6} Q ${mx} ${my + 0.2} ${mx - 4.6} ${my - 1.6} z`} fill={INK} />
            <path d={`M ${mx - 3.6} ${my - 0.9} Q ${mx} ${my + 0.5} ${mx + 3.6} ${my - 0.9} L ${mx + 3.6} ${my + 0.2} Q ${mx} ${my + 1.7} ${mx - 3.6} ${my + 0.2} z`} fill="#fff" />
          </g>
        )
      case 'smug':
        return <path d={`M ${mx - 2.8} ${my + 1.2} Q ${mx + 1.6} ${my + 3} ${mx + 4.4} ${my - 1.6}`} stroke={INK} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      default:
        return null
    }
  }

  const blush = () => {
    if (look.blush === 'pink')
      return (
        <g fill="#f5a8b8" opacity={0.75}>
          <ellipse cx={28.9} cy={37.9} rx={3} ry={1.9} />
          <ellipse cx={62.3} cy={37.9} rx={3} ry={1.9} />
        </g>
      )
    if (look.blush === 'orange')
      return (
        <g stroke="#f0a060" strokeWidth={1.1} strokeLinecap="round" opacity={0.85}>
          <path d={`M 27 36 l 4 3 M 28 35 l 4 3`} />
          <path d={`M 58.5 36 l 4 3 M 59.5 35 l 4 3`} />
        </g>
      )
    return null
  }

  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: '82%', zIndex: 3 }}>
      {blush()}
      {eyes()}
      {mouth()}
    </svg>
  )
}

interface Props {
  equipped: Student['equipped']
  look?: DollLook
  className?: string
}

/** 小蚵人紙娃娃：背裝 → 基底(膚色×蚵殼預合成) → 五官 → 頭飾 → 左手 → 右手 */
export default function PaperDoll({ equipped, look, className }: Props) {
  const back = equipped.back ? itemById(equipped.back) : undefined
  const head = equipped.head ? itemById(equipped.head) : undefined
  const handL = equipped.handL ? itemById(equipped.handL) : undefined
  const handR = equipped.handR ? itemById(equipped.handR) : undefined

  const layer = (
    item: { id: string; name: string; img: string; scale: number; cx: number; cy: number; rot?: number },
    z: number,
  ) => (
    <img
      key={item.id + z}
      src={item.img}
      alt={item.name}
      draggable={false}
      className="pointer-events-none absolute"
      style={{
        width: `${item.scale * 100}%`,
        left: `${item.cx * 100}%`,
        top: `${item.cy * 100}%`,
        transform: `translate(-50%, -50%) rotate(${item.rot ?? 0}deg)`,
        zIndex: z,
      }}
    />
  )

  return (
    <div className={cn('relative aspect-square w-full', className)}>
      {back && layer(back, 1)}
      <img
        src={baseImgFor(look)}
        alt="小蚵人勇者"
        draggable={false}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: '82%', zIndex: 2 }}
      />
      {look && <Face look={look} />}
      {head && layer(head, 4)}
      {handL && layer(handL, 5)}
      {handR && layer(handR, 6)}
    </div>
  )
}
