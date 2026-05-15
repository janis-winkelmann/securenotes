import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

interface ButtonConfig {
  text: string
  link: string
}

interface TopBarProps {
  logoLink: string
  getButtonConfig?: (isLoggedIn: boolean) => ButtonConfig
  isLoggedIn?: boolean
}

export function TopBar({ logoLink, getButtonConfig, isLoggedIn = false }: TopBarProps) {
  const buttonConfig = getButtonConfig?.(isLoggedIn ?? false)

  return (
    <div className="p-10 h-9 flex flex-row justify-between items-center">

      <Link href={logoLink} className="text-2xl text-accent flex flex-row items-center gap-1">
        <Image src="/img/logo.svg" alt="logo" width={32} height={32} />
        <p>SecureNotes</p>
      </Link>
      {buttonConfig && (
        <Link href={buttonConfig.link}>
          <Button>{buttonConfig.text}</Button>
        </Link>
      )}
    </div>
  )
} 