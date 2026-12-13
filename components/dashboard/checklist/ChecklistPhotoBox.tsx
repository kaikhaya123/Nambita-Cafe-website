'use client'

// "Photos of the clean cafe" at the bottom of a checklist section: take or choose a photo, see today's
// photos (tap one to open it full size) and delete one. The photos themselves come from useChecklistPhotos.

import { useRef, useState } from 'react'
import { MAX_PHOTOS_PER_SECTION, type ChecklistPhoto, type PhotoSection } from '@/lib/daily-checklist'

/** "14:32" in South African time. */
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Johannesburg' })
}

interface Props {
  section: PhotoSection
  photos: ChecklistPhoto[]
  isLoaded: boolean
  loadError: string
  isUploading: boolean
  /** Another section is uploading: wait for it to finish first. */
  isBusy: boolean
  addPhoto: (section: PhotoSection, file: File) => Promise<string>
  deletePhoto: (id: string) => Promise<string>
}

export default function ChecklistPhotoBox({
  section,
  photos,
  isLoaded,
  loadError,
  isUploading,
  isBusy,
  addPhoto,
  deletePhoto,
}: Readonly<Props>) {
  const [error, setError] = useState('')
  const cameraInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)
  const isFull = photos.length >= MAX_PHOTOS_PER_SECTION
  const isDisabled = isUploading || isBusy || isFull || !isLoaded

  async function onFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same photo can be chosen again after a failed upload
    if (!file) return
    setError(await addPhoto(section, file))
  }

  async function onDelete(photo: ChecklistPhoto) {
    if (!window.confirm(`Delete this photo taken by ${photo.takenByName} at ${formatTime(photo.createdAt)}?`)) return
    setError(await deletePhoto(photo.id))
  }

  return (
    <div className="border-t border-black-900/20 bg-white px-5 py-4 text-black-900">
      {/* The Take photo and Upload image buttons, with the title underneath. */}
      <div className="flex flex-col items-start gap-3">
        {/* Take photo: capture="environment" opens the phone's back camera straight away. The photo uploads
            as soon as it's taken (onFileChosen). On a computer this opens the file picker instead. */}
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onFileChosen}
          className="hidden"
          tabIndex={-1}
          aria-hidden
        />
        {/* Upload image: a photo already on the phone (the gallery). Also uploads as soon as it's chosen. */}
        <input ref={galleryInput} type="file" accept="image/*" onChange={onFileChosen} className="hidden" tabIndex={-1} aria-hidden />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => cameraInput.current?.click()}
            disabled={isDisabled}
            className="flex items-center gap-2 bg-black-900 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-black-700 disabled:opacity-40"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinejoin="round" d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            {isUploading ? 'Uploading…' : 'Take photo'}
          </button>
          <button
            type="button"
            onClick={() => galleryInput.current?.click()}
            disabled={isDisabled}
            className="flex items-center gap-2 border border-black-900 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-black-900 hover:bg-black-900/5 disabled:opacity-40"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M5 20h14" />
            </svg>
            Upload image
          </button>
        </div>
        <p className="text-sm font-bold uppercase tracking-[0.04em]">
          Photos of the clean cafe{' '}
          <span className="text-black-900/80">
            ({photos.length}/{MAX_PHOTOS_PER_SECTION})
          </span>
        </p>
      </div>

      {(error || loadError) && (
        <p role="alert" className="mt-3 text-sm font-bold text-red-700">
          {error || loadError}
        </p>
      )}
      {isFull && <p className="mt-2 text-xs text-black-900/80">That&apos;s the most for this section. Delete one to add another.</p>}

      {photos.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {photos.map((photo) => (
            <li key={photo.id} className="relative">
              <a href={photo.url} target="_blank" rel="noopener noreferrer" className="block">
                {/* A plain <img>: the link is a private, short-lived Supabase link, not a file in public/. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={`The cafe, taken by ${photo.takenByName} at ${formatTime(photo.createdAt)}`}
                  className="aspect-square w-full border border-black-900/20 object-cover"
                />
              </a>
              <p className="mt-1 truncate text-[11px] text-black-900/80">
                {photo.takenByName} · {formatTime(photo.createdAt)}
              </p>
              <button
                type="button"
                onClick={() => onDelete(photo)}
                aria-label={`Delete photo by ${photo.takenByName} at ${formatTime(photo.createdAt)}`}
                className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-red-700 text-white hover:bg-red-800"
              >
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
