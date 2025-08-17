import React, { useEffect, useState } from 'react'
import { health, createTranscript, createSummary, updateSummary, shareSummary, uploadPdf } from './api'
import './App.css'

export default function App() {
  const [apiStatus, setApiStatus] = useState('Checking API...')
  const [title, setTitle] = useState('Weekly Sync')
  const [text, setText] = useState('')
  const [instruction, setInstruction] = useState('Summarize in bullet points for executives. Include key decisions, action items with owners and due dates, and risks.')
  const [transcriptId, setTranscriptId] = useState(null)
  const [summaryId, setSummaryId] = useState(null)
  const [summaryContent, setSummaryContent] = useState('')
  const [recipients, setRecipients] = useState('you@example.com, colleague@example.com')
  const [subject, setSubject] = useState('Meeting Summary')
  const [message, setMessage] = useState('Please find the meeting summary below.')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [pdfFile, setPdfFile] = useState(null)

  useEffect(() => {
    let mounted = true
    health()
      .then(() => mounted && setApiStatus('API OK'))
      .catch((e) => mounted && setApiStatus(`API error: ${e.message}`))
    return () => { mounted = false }
  }, [])

  function setDemo() {
    setText(
      'Attendees: Alice, Bob.\n\nWe discussed Q3 goals. Alice will lead the hiring plan. Bob to draft API spec by Friday.\nRisks: tight timeline.'
    )
  }

  async function onLoadTxt(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type && !file.name.toLowerCase().endsWith('.txt')) {
      alert('Please select a .txt file')
      return
    }
    const content = await file.text()
    setText(content)
  }

  async function onUploadPdf() {
    if (!pdfFile) {
      setNotice('Please choose a PDF file first.')
      return
    }
    if (!title.trim()) {
      setNotice('Please enter a title for this transcript.')
      return
    }
    setBusy(true)
    setNotice('Uploading PDF and extracting text...')
    try {
      const res = await uploadPdf({ title, file: pdfFile })
      setTranscriptId(res.id)
      setText(res.text || '')
      setNotice(`PDF uploaded. Transcript id ${res.id}. Extracted text loaded.`)
    } catch (e) {
      setNotice(`Failed to upload PDF: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function onSaveTranscript() {
    if (!title.trim() || !text.trim()) {
      setNotice('Title and transcript text are required.')
      return
    }
    setBusy(true)
    setNotice('')
    try {
      const res = await createTranscript({ title, text })
      setTranscriptId(res.id)
      setNotice(`Transcript saved (id ${res.id}).`)
    } catch (e) {
      setNotice(`Failed to save transcript: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function onGenerateSummary() {
    if (!transcriptId) {
      setNotice('Please save or upload a transcript first.')
      return
    }
    if (!instruction.trim()) {
      setNotice('Please enter an instruction.')
      return
    }
    setBusy(true)
    setNotice('Generating summary...')
    try {
      const res = await createSummary({ transcript_id: transcriptId, instruction })
      setSummaryId(res.id)
      setSummaryContent(res.content || '')
      setNotice(`Summary created (id ${res.id}). You can edit and save.`)
    } catch (e) {
      setNotice(`Failed to generate summary: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function onSaveEdits() {
    if (!summaryId) {
      setNotice('No summary to save.')
      return
    }
    setBusy(true)
    setNotice('Saving edits...')
    try {
      const res = await updateSummary(summaryId, summaryContent)
      setSummaryContent(res.content || '')
      setNotice('Edits saved.')
    } catch (e) {
      setNotice(`Failed to save edits: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function onShare() {
    if (!summaryId) {
      setNotice('Create a summary first.')
      return
    }
    const emails = recipients
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
    if (emails.length === 0) {
      setNotice('Please enter at least one recipient email.')
      return
    }
    setBusy(true)
    setNotice('Sending email...')
    try {
      const res = await shareSummary(summaryId, { recipients: emails, subject, message })
      setNotice(`Share status: ${res.status}.`)
    } catch (e) {
      setNotice(`Failed to send email: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container">
      <h1>Meeting Summarizer</h1>
      <div className="status">Backend: {apiStatus}</div>

      <section className="card">
        <h2>1) Transcript</h2>
        <label className="label">Title</label>
        <input
          className="input"
          placeholder="Enter a title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={busy}
        />

        <div className="row">
          <label className="label">Load .txt</label>
          <div className="right">
            <input type="file" accept=".txt" onChange={onLoadTxt} disabled={busy} />
            <button className="secondary" onClick={setDemo} disabled={busy}>Load Demo</button>
          </div>
        </div>

        <div className="row" style={{ marginTop: 8 }}>
          <label className="label">Upload PDF</label>
          <div className="right">
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              disabled={busy}
            />
            <button onClick={onUploadPdf} disabled={busy || !pdfFile} className="primary">
              Upload PDF
            </button>
          </div>
        </div>

        <label className="label" style={{ marginTop: 8 }}>Transcript Text</label>
        <textarea
          className="textarea"
          rows={10}
          placeholder="Paste meeting notes, load a .txt file, or upload a PDF..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={busy}
        />
        <button onClick={onSaveTranscript} disabled={busy} className="primary">
          Save Transcript
        </button>
        {transcriptId && <div className="hint">Saved transcript id: {transcriptId}</div>}
      </section>

      <section className="card">
        <h2>2) Instruction and Summary</h2>
        <label className="label">Instruction</label>
        <input
          className="input"
          placeholder="e.g., Summarize in bullet points for executives"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          disabled={busy}
        />
        <button onClick={onGenerateSummary} disabled={busy || !transcriptId} className="primary">
          Generate Summary
        </button>

        <label className="label" style={{ marginTop: '12px' }}>Editable Summary</label>
        <textarea
          className="textarea"
          rows={12}
          placeholder="Summary will appear here..."
          value={summaryContent}
          onChange={(e) => setSummaryContent(e.target.value)}
          disabled={busy || !summaryId}
        />
        <button onClick={onSaveEdits} disabled={busy || !summaryId}>
          Save Edits
        </button>
        {summaryId && <div className="hint">Summary id: {summaryId}</div>}
      </section>

      <section className="card">
        <h2>3) Share via Email</h2>
        <label className="label">Recipients (comma-separated)</label>
        <input
          className="input"
          placeholder="you@example.com, colleague@example.com"
          value={recipients}
          onChange={(e) => setRecipients(e.target.value)}
          disabled={busy}
        />
        <label className="label">Subject</label>
        <input
          className="input"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          disabled={busy}
        />
        <label className="label">Message</label>
        <textarea
          className="textarea"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={busy}
        />
        <button onClick={onShare} disabled={busy || !summaryId}>
          Share Summary
        </button>
      </section>

      {notice && <div className="notice">{notice}</div>}
      <footer className="footer">
        <small>API Base: {import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}</small>
      </footer>
    </div>
  )
}
