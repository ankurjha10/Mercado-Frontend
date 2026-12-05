'use client'

import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Section } from '@astryxdesign/core/Section'

export default function NotFound() {
  return (
    <Section padding={8}>
      <Center minHeight={420}>
        <EmptyState
          title="Page not found"
          description="The page you are looking for does not exist or may have moved."
          headingLevel={1}
          actions={<Button label="Back to storefront" variant="primary" href="/" />}
        />
      </Center>
    </Section>
  )
}
