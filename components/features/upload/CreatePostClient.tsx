'use client'

import { useRouter } from 'next/navigation'
import { toast } from '@shelby-protocol/ui/components'
import MediaUpload from './MediaUpload'

export default function CreatePostClient() {
  const router = useRouter()

  return (
    <MediaUpload
      onUploadSuccess={() => {
        toast.success('Post uploaded successfully!')
        router.push('/')
      }}
      onUploadError={(error) => {
        console.error('Upload error:', error)
        toast.error(error || 'Upload failed')
      }}
    />
  )
}
