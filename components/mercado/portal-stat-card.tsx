import type { ReactNode } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { VStack } from '@astryxdesign/core/Layout'
import { Heading, Text } from '@astryxdesign/core/Text'

export function PortalStatCard({
  label,
  value,
  supporting,
  icon,
}: {
  label: string
  value: ReactNode
  supporting?: string
  icon?: ReactNode
}) {
  return (
    <Card padding={5}>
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
    </Card>
  )
}
