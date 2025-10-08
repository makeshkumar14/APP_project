import React, { useRef, useState } from 'react'

type Props = {
  accept?: string[]
  onFilesSelected: (files: File[]) => void
}

export function FileUpload({ accept, onFilesSelected }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragOver, setDragOver] = useState(false)

  function handlePick() {
    inputRef.current?.click()
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : []
    if (files.length) onFilesSelected(files)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length) onFilesSelected(files)
  }

  return (
    <div className="anim-fade-up" style={{ ['--delay' as any]: '0ms' }}>
      <input
        ref={inputRef}
        type="file"
        accept={accept?.join(',')}
        multiple
        style={{ display: 'none' }}
        onChange={handleChange}
      />
      <div
        className={`dropzone ${dragOver ? 'over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={handlePick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter') handlePick() }}
        aria-label="Upload files"
        style={{ transitionDelay: dragOver ? '0ms' : '0ms' }}
      >
        <span className="anim-fade-in" style={{ ['--delay' as any]: '60ms' }}>Drag and drop files here, or click to choose</span>
        <small className="anim-fade-in" style={{ ['--delay' as any]: '120ms' }}>(PDF, DOCX, TXT)</small>
      </div>
    </div>
  )
}



