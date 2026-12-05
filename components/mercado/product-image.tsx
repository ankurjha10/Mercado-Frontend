import { ShoppingBagIcon } from '@heroicons/react/24/outline'
import { AspectRatio } from '@astryxdesign/core/AspectRatio'
import { Icon } from '@astryxdesign/core/Icon'
import { Center } from '@astryxdesign/core/Center'

export function ProductImage({
  src,
  alt,
  size,
}: {
  src: string | null
  alt: string
  size?: number
}) {
  const frameStyle = size ? { width: size, height: size, flexShrink: 0 } : undefined

  if (!src) {
    return (
      <div style={frameStyle}>
        <AspectRatio ratio={1}>
          <Center
            width="100%"
            height="100%"
            style={{
              borderRadius: 'var(--radius-element)',
              background: 'var(--color-background-muted)',
            }}
          >
            <Icon icon={ShoppingBagIcon} label={`No image for ${alt}`} />
          </Center>
        </AspectRatio>
      </div>
    )
  }

  return (
    <div style={frameStyle}>
      <AspectRatio ratio={1}>
        {/* Product images come from the merchant's media host, so they are not routed through next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-element)' }}
        />
      </AspectRatio>
    </div>
  )
}
