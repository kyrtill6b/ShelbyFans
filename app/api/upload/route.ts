import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/features/auth'
import { supabase } from '@/lib/core/supabase'
import { normalizeText } from '@/lib/core/utils'

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parse form data
    const formData = await request.formData()
    const caption = formData.get('caption') as string | null
    const shelbyFileId = formData.get('shelbyFileId') as string
    const shelbyFileUrl = formData.get('shelbyFileUrl') as string
    const fileType = formData.get('fileType') as 'image' | 'video'
    const isPremium = formData.get('isPremium') === 'true'
    const unlockPriceRaw = formData.get('unlockPriceApt') as string | null
    const unlockPriceApt = unlockPriceRaw ? parseFloat(unlockPriceRaw) : null

    if (!shelbyFileId || !shelbyFileUrl || !fileType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Save post metadata to Supabase
    const { data: post, error } = await supabase
      .from('posts')
      .insert({
        user_id: user.id,
        shelby_file_id: shelbyFileId,
        shelby_file_url: shelbyFileUrl,
        file_type: fileType,
        caption: caption ? normalizeText(caption) : null,
        is_premium: isPremium,
        unlock_price_apt: unlockPriceApt,
      })
      .select()
      .single()

    if (error) {
      console.error('Error saving post:', error)
      return NextResponse.json(
        { error: 'Failed to save post' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      post,
    })
  } catch (error: unknown) {
    console.error('Upload error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Upload failed'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
