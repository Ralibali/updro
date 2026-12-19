import { Link } from '@/lib/router-compat'
interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}
const sizes = { sm: 'text-xl', md: 'text-3xl', lg: 'text-4xl' }
export default function Logo({ size = 'md', className = '' }: LogoProps) {
  return (
    <Link
      to="/"
      className={`updro-wordmark inline-flex shrink-0 items-center whitespace-nowrap ${sizes[size]} ${className}`}
      aria-label="Updro, startsida"
    >
      <span className="text-foreground">Updro</span>
    </Link>
  )
}
