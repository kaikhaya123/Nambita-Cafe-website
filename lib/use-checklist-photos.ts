'use client'

// The "clean cafe" photos on the Daily Checklist, for one branch on one day: loads them from
// GET /api/staff/checklist-photos, adds new ones (shrunk in the browser first) and deletes them.
// Photo links only work for an hour, so the list is re-loaded every 30 minutes while the page is open.

import { useCallback, useEffect, useState } from 'react'
import type { ChecklistPhoto, PhotoSection } from '@/lib/daily-checklist'

const RELOAD_EVERY_MS = 30 * 60 * 1000
/** Photos are resized so their longest side is at most this many pixels (plenty to see a clean counter). */
const MAX_SIDE_PX = 1600

/**
 * Shrinks a camera photo (often 5–10 MB) to a JPEG of a few hundred KB, so it uploads quickly on mobile
 * data and stays under the website's upload size limit.
 */
async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not read the photo.'))), 'image/jpeg', 0.8)
  })
}

async function readError(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as { error?: string } | null
  return body?.error ?? fallback
}

export function useChecklistPhotos(branchId: string, date: string) {
  const [photos, setPhotos] = useState<ChecklistPhoto[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  // The section currently uploading a photo, or null.
  const [uploading, setUploading] = useState<PhotoSection | null>(null)

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/staff/checklist-photos?branch=${encodeURIComponent(branchId)}&date=${date}`)
      if (!response.ok) throw new Error(await readError(response, 'Could not load photos.'))
      const body = (await response.json()) as { photos: ChecklistPhoto[] }
      setPhotos(body.photos)
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load photos.')
    } finally {
      setIsLoaded(true)
    }
  }, [branchId, date])

  useEffect(() => {
    const first = window.setTimeout(load, 0)
    const timer = window.setInterval(load, RELOAD_EVERY_MS)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [load])

  /** Shrinks and uploads one photo. Returns an error message, or '' when it worked. */
  async function addPhoto(section: PhotoSection, file: File): Promise<string> {
    setUploading(section)
    try {
      let photo: Blob
      try {
        photo = await shrinkPhoto(file)
      } catch {
        return 'That file could not be read as a photo. Please take or choose a JPEG or PNG photo.'
      }
      const form = new FormData()
      form.set('branch', branchId)
      form.set('section', section)
      form.set('photo', photo, 'photo.jpg')
      const response = await fetch('/api/staff/checklist-photos', { method: 'POST', body: form })
      if (!response.ok) return await readError(response, 'Could not save the photo.')
      const body = (await response.json()) as { photos: ChecklistPhoto[] }
      setPhotos(body.photos)
      return ''
    } catch {
      return 'Could not save the photo. Check the internet connection and try again.'
    } finally {
      setUploading(null)
    }
  }

  /** Deletes one photo. Returns an error message, or '' when it worked. */
  async function deletePhoto(id: string): Promise<string> {
    try {
      const response = await fetch(`/api/staff/checklist-photos/${id}`, { method: 'DELETE' })
      if (!response.ok) return await readError(response, 'Could not delete the photo.')
      setPhotos((current) => current.filter((photo) => photo.id !== id))
      return ''
    } catch {
      return 'Could not delete the photo. Check the internet connection and try again.'
    }
  }

  return { photos, isLoaded, loadError, uploading, addPhoto, deletePhoto }
}
