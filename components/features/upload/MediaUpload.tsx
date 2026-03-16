'use client'

import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { useState, useRef } from 'react'
import { encodeFile } from '@/utils/encodeFile'
import { useSubmitFileToChain } from '@/hooks/useSubmitFileToChain'
import { useUploadFile } from '@/hooks/useUploadFile'
import { getShelbyClient } from '@/utils/client'

interface MediaUploadProps {
  onUploadSuccess?: (data: { fileId: string; fileUrl: string; fileType: 'image' | 'video' }) => void
  onUploadError?: (error: string) => void
}

export default function MediaUpload({ onUploadSuccess, onUploadError }: MediaUploadProps) {
  const { account, wallet } = useWallet()
  const { uploadFileToRcp } = useUploadFile()
  const { submitFileToChain } = useSubmitFileToChain()
  
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStage, setUploadStage] = useState<string>('')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [failedStage, setFailedStage] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [isPremium, setIsPremium] = useState(false)
  const [unlockPrice, setUnlockPrice] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    // Validate file type
    if (!selectedFile.type.startsWith('image/') && !selectedFile.type.startsWith('video/')) {
      onUploadError?.('Please select an image or video file')
      return
    }

    // Validate file size (max 100MB)
    if (selectedFile.size > 100 * 1024 * 1024) {
      onUploadError?.('File size must be less than 100MB')
      return
    }

    setFile(selectedFile)

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreview(reader.result as string)
    }
    reader.readAsDataURL(selectedFile)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      const fakeEvent = {
        target: { files: [droppedFile] }
      } as any
      handleFileSelect(fakeEvent)
    }
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
  }

  const handleUpload = async () => {
    if (!file || !account || !wallet) {
      onUploadError?.('Please connect your wallet first')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)
    setUploadStage('')
    setUploadError(null)
    setFailedStage(null)

    try {
      // Determine file type
      const fileType = file.type.startsWith('image/') ? 'image' : 'video'

      // Generate unique blob name to avoid conflicts (timestamp-originalname.ext)
      const timestamp = Date.now()
      const uniqueBlobName = `${timestamp}-${file.name}`

      // Step 1: Encode the file
      setUploadStage('Encoding file...')
      setUploadProgress(10)
      const commitments = await encodeFile(file)

      // Step 2: Submit the file to the chain
      setUploadStage('Submitting transaction to chain...')
      setUploadProgress(30)
      try {
        await submitFileToChain(commitments, file, uniqueBlobName)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Chain transaction failed'
        setFailedStage('Blockchain registration')
        throw new Error(msg)
      }

      // Step 3: Upload the file to the RPC
      setUploadStage('Uploading file to Shelby RPC...')
      setUploadProgress(60)
      try {
        await uploadFileToRcp(file, uniqueBlobName)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Shelby RPC upload failed'
        setFailedStage('Shelby RPC upload')
        throw new Error(msg)
      }

      // Step 4: Get the blob URL
      setUploadStage('Getting file URL...')
      setUploadProgress(80)
      const shelbyApiUrl = process.env.NEXT_PUBLIC_SHELBY_API_URL || 'https://api.shelbynet.shelby.xyz'
      const fileUrl = `${shelbyApiUrl}/v1/blobs/${account.address.toString()}/${uniqueBlobName}`
      const fileId = `${account.address.toString()}/${uniqueBlobName}`

      // Step 5: Save metadata to Supabase
      setUploadStage('Saving post metadata...')
      setUploadProgress(90)
      const formData = new FormData()
      formData.append('shelbyFileId', fileId)
      formData.append('shelbyFileUrl', fileUrl)
      formData.append('fileType', fileType)
      if (caption) {
        formData.append('caption', caption)
      }
      formData.append('isPremium', String(isPremium))
      if (isPremium && unlockPrice) {
        formData.append('unlockPriceApt', unlockPrice)
      }

      const saveResponse = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (!saveResponse.ok) {
        throw new Error('Failed to save post metadata')
      }

      setUploadProgress(100)
      setUploadStage('Upload complete!')

      // Call success callback
      onUploadSuccess?.({
        fileId,
        fileUrl,
        fileType,
      })

      // Reset form
      setFile(null)
      setPreview(null)
      setCaption('')
      setIsPremium(false)
      setUnlockPrice('')
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Upload failed'
      console.error('Upload error:', error)
      setUploadError(message)
      setIsUploading(false)
      setUploadProgress(0)
      setUploadStage('')
      onUploadError?.(message)
      // Don't reset file/preview on failure — allow the user to retry
      return
    }
    setIsUploading(false)
    setUploadProgress(0)
    setUploadStage('')
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6 md:p-7 glass-card">
      <h2 className="text-xl md:text-2xl font-semibold mb-1 tracking-tight">
        Create new post
      </h2>
      <p className="mb-6 text-xs text-muted uppercase tracking-[0.18em]">
        Image · Video · Shelby blob
      </p>

      {/* File Upload Area */}
      <div
        className="border border-dashed border-border/70 rounded-2xl p-6 md:p-8 text-center cursor-pointer hover:border-brand-strong transition-colors mb-4 bg-surface-2/80"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        {preview ? (
          <div className="space-y-4">
            {file?.type.startsWith('image/') ? (
              <img
                src={preview}
                alt="Preview"
                className="max-h-96 mx-auto rounded-xl"
              />
            ) : (
              <video
                src={preview}
                controls
                className="max-h-96 mx-auto rounded-xl"
              />
            )}
            <p className="text-xs text-muted-2">{file?.name}</p>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setFile(null)
                setPreview(null)
                if (fileInputRef.current) {
                  fileInputRef.current.value = ''
                }
              }}
              className="text-xs text-red-400 hover:text-red-300"
            >
              Remove
            </button>
          </div>
        ) : (
          <div>
            <svg
              className="mx-auto h-12 w-12 text-muted-2"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="mt-3 text-sm text-muted">
              Click to upload or drag and drop
            </p>
            <p className="text-[11px] text-muted-2 mt-1">
              PNG, JPG, GIF, MP4 up to 100MB
            </p>
          </div>
        )}
      </div>

      {/* Caption Input */}
      {file && (
        <div className="mb-4">
          <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-[0.16em]">
            Caption
          </label>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a caption..."
            className="w-full px-4 py-3 border border-border/70 rounded-xl focus:ring-2 focus:ring-brand focus:border-transparent resize-none bg-surface text-sm"
            rows={4}
          />
        </div>
      )}

      {/* Premium toggle */}
      {file && (
        <div className="mb-4 rounded-xl border border-border/70 bg-surface-2/80 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Premium content</p>
              <p className="text-xs text-muted mt-0.5">Only subscribers or payers can view this post</p>
            </div>
            <button
              type="button"
              onClick={() => setIsPremium(p => !p)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isPremium ? 'bg-gradient-to-r from-pink-500 to-fuchsia-500' : 'bg-gray-300 dark:bg-[#3e4042]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  isPremium ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {isPremium && (
            <div className="mt-3">
              <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-[0.16em]">
                Per-post unlock price (APT) — optional
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Leave empty for subscription-only"
                value={unlockPrice}
                onChange={(e) => setUnlockPrice(e.target.value)}
                className="w-full px-3 py-2 border border-border/70 rounded-lg text-sm bg-surface focus:ring-2 focus:ring-pink-400 focus:outline-none"
              />
            </div>
          )}
        </div>
      )}

      {/* Upload Progress */}
      {isUploading && (
        <div className="mb-4">
          <div className="flex justify-between text-xs text-muted mb-2">
            <span className="font-medium">Uploading...</span>
            <span className="font-semibold">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-emerald-400 via-sky-400 to-fuchsia-400 h-2.5 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-[11px] text-muted mt-1">
            {uploadStage || 'Preparing upload...'}
          </p>
        </div>
      )}

      {/* Upload Error */}
      {uploadError && !isUploading && (
        <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl">
          <div className="flex items-start gap-3">
            <svg className="h-4 w-4 text-red-400 mt-0.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-11.25a.75.75 0 011.5 0v4.5a.75.75 0 01-1.5 0v-4.5zm.75 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
            </svg>
            <div className="flex-1 min-w-0">
              {failedStage && (
                <p className="text-[11px] text-red-400/80 uppercase tracking-[0.14em] font-medium mb-0.5">
                  Failed at: {failedStage}
                </p>
              )}
              <p className="text-xs text-red-300 break-words">{uploadError}</p>
            </div>
            <button
              onClick={() => setUploadError(null)}
              className="text-red-400/60 hover:text-red-300 text-xs shrink-0"
              aria-label="Dismiss error"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Wallet Connection Warning */}
      {!account && (
        <div className="mb-4 p-4 bg-surface-2/80 border border-border/70 rounded-2xl">
          <p className="text-xs text-muted">
            Please connect your wallet to upload files
          </p>
        </div>
      )}

      {/* Upload Button */}
      {file && (
        <button
          onClick={handleUpload}
          disabled={isUploading || !account}
          className="w-full mt-2 px-6 py-3 bg-gradient-to-r from-emerald-400 to-sky-400 text-slate-950 rounded-xl hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-medium tracking-wide"
        >
          {isUploading ? 'Uploading...' : uploadError ? 'Retry Upload' : 'Upload Post'}
        </button>
      )}
    </div>
  )
}
