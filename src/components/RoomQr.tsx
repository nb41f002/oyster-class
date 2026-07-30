import { QRCodeSVG } from 'qrcode.react'
import { useMemo, useState } from 'react'
import { Copy, Check, QrCode } from 'lucide-react'

type Props = {
  roomCode: string
  /** player | host，預設學生端 */
  role?: 'player' | 'host'
  size?: number
  className?: string
}

/** 產生可掃碼加入的連結（同網域 + 房間碼 + 角色） */
export function joinUrl(roomCode: string, role: 'player' | 'host' = 'player') {
  const base = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : ''
  const u = new URL(base || 'http://localhost:3001/')
  u.searchParams.set('code', roomCode)
  u.searchParams.set('role', role)
  return u.toString()
}

export default function RoomQr({ roomCode, role = 'player', size = 140, className }: Props) {
  const url = useMemo(() => joinUrl(roomCode, role), [roomCode, role])
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      prompt('複製連結：', url)
    }
  }

  if (!roomCode || roomCode === 'LOCAL') {
    return (
      <div className={className}>
        <div className="rounded-xl border border-[#4a3d28] bg-[#1a150e] p-3 text-xs leading-relaxed text-[#8a7d5e]">
          <QrCode size={14} className="mr-1 inline text-[#d4a437]" />
          本機演示無法跨裝置同步。線上公會建立後，此處會顯示 QR 供學生掃碼。
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      <div className="flex flex-col items-center gap-2 rounded-xl border border-[#4a3d28] bg-[#1a150e] p-3">
        <div className="rounded-lg bg-white p-2">
          <QRCodeSVG value={url} size={size} bgColor="#ffffff" fgColor="#241d16" level="M" includeMargin={false} />
        </div>
        <div className="text-center text-[10px] leading-snug text-[#8a7d5e]">
          學生掃碼 → 自動帶入房間碼（{role === 'player' ? '學生端' : '教師端'}）
        </div>
        <button type="button" onClick={copy} className="btn-ghost-dark w-full py-1.5 text-xs">
          {copied ? <Check size={12} className="inline text-[#7a9e4e]" /> : <Copy size={12} className="inline" />}
          {' '}{copied ? '已複製連結' : '複製加入連結'}
        </button>
      </div>
    </div>
  )
}
