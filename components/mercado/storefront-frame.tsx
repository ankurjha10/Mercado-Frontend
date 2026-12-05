'use client'

import type { ReactNode } from 'react'
import { HStack, Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { Section } from '@astryxdesign/core/Section'
import { Text } from '@astryxdesign/core/Text'
import { useSession } from '@/lib/session'
import { StorefrontHeader } from './storefront-header'

export function StorefrontFrame({ children }: { children: ReactNode }) {
  const { session } = useSession()

  return (
    <Layout
      header={
        <Section padding={0} paddingInline={4}>
          <StorefrontHeader />
        </Section>
      }
      footer={
        <LayoutFooter hasDivider role="contentinfo" label="Site footer">
          <Section padding={0} paddingInline={6}>
            <HStack justify="between" vAlign="center" gap={4} wrap="wrap">
              <Text type="supporting" color="secondary">
                Mercado · Multi-seller marketplace
              </Text>
              <HStack gap={4} wrap="wrap">
                <Link href="/">
                  <Text type="supporting" color="secondary">
                    Shop
                  </Text>
                </Link>
                {session ? (
                  <>
                    <Link href="/cart">
                      <Text type="supporting" color="secondary">
                        Cart
                      </Text>
                    </Link>
                    <Link href="/orders">
                      <Text type="supporting" color="secondary">
                        Orders
                      </Text>
                    </Link>
                    <Link href="/account">
                      <Text type="supporting" color="secondary">
                        Account
                      </Text>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/sign-in">
                      <Text type="supporting" color="secondary">
                        Sign in
                      </Text>
                    </Link>
                    <Link href="/create-account">
                      <Text type="supporting" color="secondary">
                        Create account
                      </Text>
                    </Link>
                  </>
                )}
              </HStack>
            </HStack>
          </Section>
        </LayoutFooter>
      }
    >
      <LayoutContent>
        <Section padding={0} paddingInline={6} paddingBlock={6}>
          {children}
        </Section>
      </LayoutContent>
    </Layout>
  )
}
