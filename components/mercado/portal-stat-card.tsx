import type { ReactNode } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { VStack } from '@astryxdesign/core/Layout'
import { Heading, Text } from '@astryxdesign/core/Text'

export function PortalStatCard({
  label,
  value,
  supporting,
  icon,
  href,
}: {
  label: string
  value: ReactNode
  supporting?: string
  icon?: ReactNode
  href?: string
}) {
  const body = (
    <VStack gap={2}>
      <Text type="supporting" color="secondary" weight="semibold">
        {label}
      </Text>
      <Heading level={2}>{value}</Heading>
      {supporting ? (
        <Text type="supporting" color="secondary">
          {supporting}
        </Text>
      ) : null}
      {icon}
    </VStack>
  )

  if (href) {
    return (
      <ClickableCard label={label} href={href} padding={5}>
        {body}
      </ClickableCard>
    )
  }

  return <Card padding={5}>{body}</Card>
}
