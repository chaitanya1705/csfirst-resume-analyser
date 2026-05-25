import { useState, useRef } from 'react'
import { uploadResume } from '../api/client'

// ── Upload stages ──────────────────────────────────────────────────────────────
const STAGE = {
  IDLE:       'idle',
  UPLOADING:  'uploading',   // bytes in flight
  PROCESSING: 'processing',  // server-side PDF parse + AI extraction
  SUCCESS:    'success',
  ERROR:      'error',
}

function ProgressBar({ pct }) {
  return (
    <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
      <div
        className="h-full bg-indigo-500 rounded-full transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

function StageIndicator({ stage, uploadPct }) {
  if (stage === STAGE.UPLOADING) {
    return (
      <div className="flex flex-col items-center gap-4 w-full max-w-xs">
        <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
          <svg className="w-6 h-6 text-indigo-600 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
        <div className="w-full">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Uploading PDF…</span>
            <span>{uploadPct}%</span>
          </div>
          <ProgressBar pct={uploadPct} />
        </div>
      </div>
    )
  }

  if (stage === STAGE.PROCESSING) {
    return (
      <div className="flex flex-col items-center gap-4 w-full max-w-xs">
        <div className="relative w-12 h-12">
          <div className="w-12 h-12 border-4 border-indigo-200 rounded-full" />
          <div className="absolute inset-0 w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
        <div className="w-full">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span className="font-medium text-indigo-700">AI is analysing…</span>
            <span>may take ~15s</span>
          </div>
          <ProgressBar pct={100} />
        </div>
        <p className="text-xs text-gray-400 text-center">
          Extracting skills, experience &amp; education
        </p>
      </div>
    )
  }

  if (stage === STAGE.SUCCESS) {
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
          <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-emerald-700 font-semibold">Resume analysed!</p>
        <p className="text-gray-400 text-xs">Drop another file to continue</p>
      </div>
    )
  }

  // Idle default
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center">
        <svg className="w-8 h-8 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      </div>
      <div className="text-center">
        <p className="text-gray-800 font-semibold text-base">
          Drop your PDF resume here
        </p>
        <p className="text-gray-400 text-sm mt-0.5">
          or <span className="text-indigo-600 font-medium">click to browse</span> — PDF only, max 10 MB
        </p>
      </div>
    </div>
  )
}

export default function UploadZone({ onUploaded }) {
  const [stage, setStage] = useState(STAGE.IDLE)
  const [uploadPct, setUploadPct] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const inputRef = useRef()

  const busy = stage === STAGE.UPLOADING || stage === STAGE.PROCESSING

  const handleFile = async (file) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Only PDF files are accepted.')
      setStage(STAGE.ERROR)
      return
    }

    setErrorMsg(null)
    setUploadPct(0)
    setStage(STAGE.UPLOADING)

    try {
      const { data } = await uploadResume(file, (evt) => {
        if (evt.total) {
          const pct = Math.round((evt.loaded / evt.total) * 100)
          setUploadPct(pct)
          if (pct === 100) setStage(STAGE.PROCESSING)
        }
      })

      setStage(STAGE.SUCCESS)
      onUploaded(data)

      // Reset to idle after a short success flash
      setTimeout(() => setStage(STAGE.IDLE), 2500)
    } catch (err) {
      setErrorMsg(err.userMessage || 'Upload failed. Please try again.')
      setStage(STAGE.ERROR)
    }
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (!busy) handleFile(e.dataTransfer.files[0])
  }

  const onDragOver = (e) => { e.preventDefault(); if (!busy) setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const borderColor = dragging
    ? 'border-indigo-500 bg-indigo-50'
    : stage === STAGE.SUCCESS
    ? 'border-emerald-400 bg-emerald-50'
    : stage === STAGE.ERROR
    ? 'border-red-300 bg-red-50'
    : 'border-gray-300 hover:border-indigo-400 hover:bg-gray-50'

  return (
    <div>
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => !busy && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center cursor-pointer transition-all min-h-[200px] ${borderColor} ${busy ? 'cursor-default' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
        <StageIndicator stage={stage} uploadPct={uploadPct} />
      </div>

      {stage === STAGE.ERROR && errorMsg && (
        <div className="mt-3 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-red-700 text-sm flex-1">{errorMsg}</p>
          <button
            onClick={() => setStage(STAGE.IDLE)}
            className="text-red-400 hover:text-red-600 text-xs font-medium"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  )
}
