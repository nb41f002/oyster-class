import { cn } from '@/lib/utils'

type Props = {
  src?: string
  emoji?: string
  alt?: string
  className?: string
  /** tailwind size classes, e.g. h-12 w-12 */
  sizeClass?: string
}

/** 食材／料理圖示：優先 img，缺圖才 fallback emoji */
export default function FoodIcon({ src, emoji, alt = '', className, sizeClass = 'h-12 w-12' }: Props) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={cn('object-contain drop-shadow', sizeClass, className)}
      />
    )
  }
  return <span className={cn('inline-flex items-center justify-center leading-none', sizeClass, className)}>{emoji ?? '🍽️'}</span>
}
