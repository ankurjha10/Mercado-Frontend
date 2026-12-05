import { Banner } from '@astryxdesign/core/Banner'
import { ApiError, describeApiError } from '@/lib/api'

function getBannerCopy(error: ApiError) {
  if (error.isUnreachable) return { status: 'error' as const, title: 'Backend unavailable' }
  if (error.status === 401) return { status: 'warning' as const, title: 'Session expired' }
  if (error.status === 403) return { status: 'warning' as const, title: 'Access denied' }
  if (error.isNotFound) return { status: 'warning' as const, title: 'Not found' }
  return { status: 'error' as const, title: 'Something went wrong' }
}

export function ApiErrorBanner({
  error,
  hideNotFound = true,
}: {
  error: unknown
  hideNotFound?: boolean
}) {
  if (!error) return null
  if (hideNotFound && error instanceof ApiError && error.isNotFound) return null

  const description = describeApiError(error)
  if (!(error instanceof ApiError)) {
    return <Banner status="error" title="Something went wrong" description={description} />
  }

  const { status, title } = getBannerCopy(error)
  return <Banner status={status} title={title} description={description} />
}
