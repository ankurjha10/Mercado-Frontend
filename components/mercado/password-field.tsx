'use client'

import { useState, type ComponentProps } from 'react'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack } from '@astryxdesign/core/Layout'
import { TextInput } from '@astryxdesign/core/TextInput'

type FieldStatus = ComponentProps<typeof TextInput>['status']

export function PasswordField({
  label,
  value,
  onChange,
  status,
  autoComplete,
  description,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  status?: FieldStatus
  autoComplete: 'current-password' | 'new-password'
  description?: string
}) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <HStack gap={2} vAlign="end">
      <TextInput
        label={label}
        type={isVisible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        status={status}
        description={description}
        autoComplete={autoComplete}
        isRequired
        width="fill"
      />
      <Button
        label={isVisible ? 'Hide password' : 'Show password'}
        variant="ghost"
        icon={<Icon icon={isVisible ? EyeSlashIcon : EyeIcon} />}
        isIconOnly
        onClick={() => setIsVisible((visible) => !visible)}
      />
    </HStack>
  )
}
