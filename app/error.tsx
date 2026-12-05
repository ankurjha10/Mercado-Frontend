'use client'

import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack } from '@astryxdesign/core/Layout'
import { Section } from '@astryxdesign/core/Section'

export default function Error({
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return (
    <Section padding={8}>
      <Center minHeight={420}>
        <EmptyState
          title="Something went wrong"
          description="An unexpected error occurred while loading this page."
          headingLevel={1}
          actions={
            <HStack gap={2}>
              <Button label="Try again" variant="primary" onClick={() => retry()} />
              <Button label="Go home" variant="secondary" href="/" />
            </HStack>
          }
        />
      </Center>
    </Section>
  )
}
