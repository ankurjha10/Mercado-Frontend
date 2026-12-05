'use client'

import { useState, type ComponentProps } from 'react'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { InputGroup } from '@astryxdesign/core/InputGroup'
import { TextInput } from '@astryxdesign/core/TextInput'

type FieldStatus = ComponentProps<typeof TextInput>['status']
type StartIcon = ComponentProps<typeof TextInput>['startIcon']

export function PasswordField({
  label,
  value,
  onChange,
  status,
  autoComplete,
  description,
  startIcon,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  status?: FieldStatus
  autoComplete: 'current-password' | 'new-password'
  description?: string
  startIcon?: StartIcon
  placeholder?: string
}) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <InputGroup
      label={label}
      description={description}
      status={status}
      isRequired
      style={{ width: '100%' }}
    >
      <TextInput
        label={label}
        isLabelHidden
        type={isVisible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        startIcon={startIcon}
        placeholder={placeholder}
        autoComplete={autoComplete}
        isRequired
        width="fill"
      />
      <IconButton
        label={isVisible ? 'Hide password' : 'Show password'}
        variant="ghost"
        size="sm"
        icon={<Icon icon={isVisible ? EyeSlashIcon : EyeIcon} />}
        onClick={() => setIsVisible((visible) => !visible)}
      />
    </InputGroup>
  )
}
