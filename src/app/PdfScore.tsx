import { useEffect, useRef, useState } from 'react'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?raw'

// Keep the worker available when the network drops after a download.
GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([worker], { type: 'text/javascript' }))

export default function PdfScore({ blob }: { blob: Blob }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [number, setNumber] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState(false)
  const [rendered, setRendered] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let live = true
    let task: ReturnType<typeof getDocument> | undefined
    blob.arrayBuffer().then(data => {
      if (!live) return
      task = getDocument({ data, useWorkerFetch: false, maxImageSize: 16000000 })
      return task.promise.then(doc => { if (live) setPdf(doc) })
    }).catch(() => { if (live) setError(true) })
    return () => { live = false; void task?.destroy() }
  }, [blob])

  useEffect(() => {
    const target = canvas.current
    if (!pdf || !target) return
    let live = true
    let cancel: (() => void) | undefined
    pdf.getPage(number).then(async page => {
      if (!live) return
      const { width, height } = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(1600 / width, 2300 / height) })
      target.width = viewport.width
      target.height = viewport.height
      const render = page.render({ canvas: target, viewport })
      cancel = () => render.cancel()
      await render.promise
      if (live) setRendered(number)
    }).catch(() => { if (live) setError(true) })
    return () => { live = false; cancel?.() }
  }, [pdf, number])

  if (error) return <p role="alert">This PDF could not be displayed.</p>
  return <>
    {pdf && <div className="pdf-actions">
      <button disabled={number === 1} onClick={() => setNumber(number - 1)}>Previous</button>
      <span role="status">Page {number} of {pdf.numPages}</span>
      <button disabled={number === pdf.numPages} onClick={() => setNumber(number + 1)}>Next</button>
      <button onClick={() => setZoom(zoom === 1 ? 2 : 1)}>{zoom === 1 ? 'Zoom in' : 'Fit width'}</button>
    </div>}
    {rendered !== number && <p role="status">Rendering score…</p>}
    <div className="score-paper" tabIndex={0} role="region" aria-label="PDF score">
      <canvas ref={canvas} hidden={rendered !== number} role="img" aria-label={'Score page ' + number}
        style={{ width: zoom * 100 + '%' }} />
    </div>
  </>
}
