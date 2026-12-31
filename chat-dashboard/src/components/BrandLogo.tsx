import Image from 'next/image';

export default function BrandLogo({ size = 40, priority = false }: { size?: number; priority?: boolean }) {
  return <Image src="/logo.png?v=th-bot-green-1" alt="Logo TH Bot" width={size} height={size} priority={priority} unoptimized className="shrink-0 rounded-xl object-contain" />;
}
