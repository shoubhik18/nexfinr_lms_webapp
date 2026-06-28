import Image, { type ImageProps } from 'next/image';
import Link from 'next/link';

import logo from '@/assets/nexfinr-logo.jpeg';

type BrandLogoVariant = 'header' | 'sidebar' | 'auth';

const VARIANTS: Record<
  BrandLogoVariant,
  { height: number; width: number; className: string }
> = {
  header: { height: 36, width: 140, className: 'h-9 w-auto max-w-[140px]' },
  sidebar: { height: 40, width: 160, className: 'h-10 w-auto max-w-[160px]' },
  auth: { height: 56, width: 220, className: 'mx-auto h-14 w-auto max-w-[220px]' },
};

export interface BrandLogoProps {
  href?: string;
  variant?: BrandLogoVariant;
  className?: string;
  priority?: boolean;
}

export function BrandLogo({
  href,
  variant = 'header',
  className = '',
  priority = false,
}: BrandLogoProps) {
  const size = VARIANTS[variant];
  const imageProps: Pick<ImageProps, 'src' | 'alt' | 'width' | 'height' | 'priority' | 'className'> = {
    src: logo,
    alt: 'NexProCode',
    width: size.width,
    height: size.height,
    priority,
    className: `${size.className} ${className}`.trim(),
  };

  if (href) {
    return (
      <Link href={href} className="inline-flex shrink-0 items-center">
        <Image {...imageProps} />
      </Link>
    );
  }

  return <Image {...imageProps} />;
}

export default BrandLogo;
