'use client'

import { useState } from 'react'
import CreatePostModal from './CreatePostModal'

function IconUpload(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  )
}

export default function CreatePostBox() {
  const [isModalOpen, setIsModalOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="w-full mb-4 rounded-lg border border-dashed border-gray-300 dark:border-[#3e4042] bg-white dark:bg-[#242526] hover:bg-gray-50 dark:hover:bg-[#2d2e2f] transition-colors p-6 flex flex-col items-center gap-3 group"
      >
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 via-sky-400 to-fuchsia-400 flex items-center justify-center group-hover:scale-105 transition-transform">
          <IconUpload className="w-6 h-6 text-white" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-gray-900 dark:text-white text-[15px]">Share Exclusive Content</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Photos, videos, and more — stored on-chain</p>
        </div>
      </button>

      <CreatePostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false)
          window.location.reload()
        }}
      />
    </>
  )
}
