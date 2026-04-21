import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Clock, Filter, Search, Trash2, ChevronLeft, ChevronRight,
  Link, Mail, Activity, Shield, AlertTriangle, RotateCcw, X
} from 'lucide-react'
import ThreatBadge from '../components/ThreatBadge'
import client from '../api/client'
import { useWebSocket } from '../api/WebSocketProvider'
import './ScanHistory.css'

const TYPE_ICON = { URL: Link, Email: Mail, Behavior: Activity }
const TYPES     = ['', 'URL', 'Email', 'Behavior']
const LABELS    = ['', 'Safe', 'Suspicious', 'Malicious']

/** Fetch scan history with explicit params (avoids stale-closure issues). */
async function fetchHistory({ page, perPage, scanType, label, search, dateFrom, dateTo }) {
  const params = new URLSearchParams({
    page,
    per_page: perPage,
    scan_type: scanType,
    label,
    search,
    date_from: dateFrom,
    date_to:   dateTo,
  })
  const { data } = await client.get(`/api/history?${params}`)
  return data
}

export default function ScanHistory() {
  const { latestScan } = useWebSocket()

  // Filters
  const [search,   setSearch]   = useState('')
  const [scanType, setScanType] = useState('')
  const [label,    setLabel]    = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo,   setDateTo]   = useState('')

  // Pagination
  const [page,    setPage]    = useState(1)
  const PER_PAGE = 20

  // Data
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const [deleting, setDeleting] = useState(null)

  // Keep a ref of the latest filter values so the load function can always
  // access the current values without being re-created on every state change.
  const filtersRef = useRef({ search, scanType, label, dateFrom, dateTo })
  useEffect(() => {
    filtersRef.current = { search, scanType, label, dateFrom, dateTo }
  }, [search, scanType, label, dateFrom, dateTo])

  const load = useCallback(async (p = 1, overrideFilters = null) => {
    setLoading(true)
    setError(null)
    const f = overrideFilters ?? filtersRef.current
    try {
      const d = await fetchHistory({
        page: p,
        perPage: PER_PAGE,
        scanType: f.scanType,
        label:    f.label,
        search:   f.search,
        dateFrom: f.dateFrom,
        dateTo:   f.dateTo,
      })
      setData(d)
      setPage(p)
    } catch {
      setError('Could not load history. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [])  // stable — parameters are passed explicitly

  // Initial load
  useEffect(() => { load(1) }, [load])

  // Auto-refresh when a new scan comes in via WebSocket
  useEffect(() => { if (latestScan) load(page) }, [latestScan])

  const applyFilters = (e) => {
    e?.preventDefault()
    load(1)
  }

  const resetFilters = () => {
    const cleared = { search: '', scanType: '', label: '', dateFrom: '', dateTo: '' }
    setSearch('')
    setScanType('')
    setLabel('')
    setDateFrom('')
    setDateTo('')
    setPage(1)
    // Load immediately with cleared values — don't wait for state to flush
    load(1, cleared)
  }

  const handleDelete = async (id) => {
    setDeleting(id)
    try {
      await client.delete(`/api/history/${id}`)
      load(page)
    } catch { /* ignore */ }
    finally { setDeleting(null) }
  }

  const changePage = (p) => load(p)

  const hasFilters = search || scanType || label || dateFrom || dateTo

  return (
    <div>
      <h1 className="page-title">Scan History</h1>
      <p className="page-subtitle">Browse, filter and manage all historical scan events</p>

      {/* ── Filter Panel ── */}
      <div className="card sh-filter-card">
        <div className="section-header">
          <div className="icon-wrap"><Filter size={16} /></div>
          <h2>Filters</h2>
          {hasFilters && (
            <button className="btn btn-ghost sh-reset-btn" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <form className="sh-filter-grid" onSubmit={applyFilters}>
          {/* Search */}
          <div className="input-group" style={{ margin: 0 }}>
            <label className="input-label" htmlFor="sh-search">Search Target</label>
            <div className="sh-search-wrap">
              <Search size={15} className="sh-search-icon" />
              <input
                id="sh-search"
                className="input-field sh-search-input"
                type="text"
                placeholder="https://…  or keyword"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" className="sh-clear-btn" onClick={() => setSearch('')}>
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Scan type */}
          <div className="input-group" style={{ margin: 0 }}>
            <label className="input-label" htmlFor="sh-type">Scan Type</label>
            <select id="sh-type" className="input-field sh-select" value={scanType} onChange={e => setScanType(e.target.value)}>
              {TYPES.map(t => <option key={t} value={t}>{t || 'All Types'}</option>)}
            </select>
          </div>

          {/* Label */}
          <div className="input-group" style={{ margin: 0 }}>
            <label className="input-label" htmlFor="sh-label">Verdict</label>
            <select id="sh-label" className="input-field sh-select" value={label} onChange={e => setLabel(e.target.value)}>
              {LABELS.map(l => <option key={l} value={l}>{l || 'All Verdicts'}</option>)}
            </select>
          </div>

          {/* Date from */}
          <div className="input-group" style={{ margin: 0 }}>
            <label className="input-label" htmlFor="sh-date-from">Date From</label>
            <input id="sh-date-from" className="input-field" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>

          {/* Date to */}
          <div className="input-group" style={{ margin: 0 }}>
            <label className="input-label" htmlFor="sh-date-to">Date To</label>
            <input id="sh-date-to" className="input-field" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>

          <button id="sh-apply-btn" type="submit" className="btn btn-primary sh-apply-btn">
            <Search size={15} /> Apply
          </button>
        </form>
      </div>

      {/* ── Error ── */}
      {error && <div className="error-box"><AlertTriangle size={18} />{error}</div>}

      {/* ── Table ── */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="section-header">
          <div className="icon-wrap"><Clock size={16} /></div>
          <h2>
            {data ? (
              <>{data.total.toLocaleString()} record{data.total !== 1 ? 's' : ''}</>
            ) : 'Scan Events'}
          </h2>
          {loading && <span className="sh-loading-badge">Loading…</span>}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Type</th>
                <th>Target</th>
                <th>Verdict</th>
                <th>Score</th>
                <th>Timestamp</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {!loading && data?.items?.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
                    No records found. Try adjusting your filters.
                  </td>
                </tr>
              )}
              {data?.items?.map(scan => {
                const IconC = TYPE_ICON[scan.scan_type] || Shield
                const scoreColor = scan.score >= 70 ? 'var(--accent-red)'
                                 : scan.score >= 40 ? 'var(--accent-amber)'
                                 : 'var(--accent-green)'
                return (
                  <tr key={scan.id} className="sh-row">
                    <td className="sh-id">#{scan.id}</td>
                    <td>
                      <span className="sh-type-cell">
                        <IconC size={14} color="var(--accent-cyan)" />
                        {scan.scan_type}
                      </span>
                    </td>
                    <td className="sh-target">{scan.target}</td>
                    <td><ThreatBadge label={scan.label} /></td>
                    <td>
                      <span className="sh-score" style={{ color: scoreColor }}>
                        {scan.score}
                      </span>
                    </td>
                    <td className="sh-time">{scan.timestamp}</td>
                    <td>
                      <button
                        className="sh-delete-btn"
                        onClick={() => handleDelete(scan.id)}
                        disabled={deleting === scan.id}
                        aria-label={`Delete scan ${scan.id}`}
                        title="Delete"
                      >
                        {deleting === scan.id
                          ? <span className="sh-del-spinner" />
                          : <Trash2 size={14} />}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ── */}
        {data && data.pages > 1 && (
          <div className="sh-pagination">
            <button
              className="btn btn-ghost sh-pg-btn"
              onClick={() => changePage(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft size={16} />
            </button>

            <div className="sh-pg-info">
              Page <strong>{page}</strong> of <strong>{data.pages}</strong>
              <span className="sh-pg-count"> — {data.total} total</span>
            </div>

            <button
              className="btn btn-ghost sh-pg-btn"
              onClick={() => changePage(page + 1)}
              disabled={page >= data.pages}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
