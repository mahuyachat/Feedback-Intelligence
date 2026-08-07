import { useState, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

/* ============================================================
 * Surveys Page — TypeScript port of lyra/designs.jsx
 * Manages its own internal navigation: list → detail / create / edit
 * ============================================================ */

// ── Types ──────────────────────────────────────────────────────────────────────

interface SurveyDesign {
  id: string
  name: string
  description: string
  channel: 'Digital' | 'IVR'
  surveyType?: string
  displayStyle: string
  listPickerLabel: string
  aiQuestions: boolean
  maxQuestions?: number
  freeText?: string
  welcomeMode: 'with-optout' | 'without-optout' | 'none'
  welcomeMessage: string
  buttonToStart: string
  buttonToOptOut: string
  defaultScaleQuestion: string
  defaultCommentQuestion: string
  expiryMinutes: number
  realtimeAlerts: boolean
  usedBy?: number
  updated: string
  owner: string
  status?: 'active' | 'draft'
  isDefault?: boolean
  isNew?: boolean
  questionModeDigital: 'ai' | 'standard'
  questionModeIVR: 'ai' | 'standard'
  standardQuestionsDigital: QuestionItem[]
  standardQuestionsIVR: QuestionItem[]
  aiQuestionsDigital: AiQuestionInstance[]
  aiQuestionsIVR: AiQuestionInstance[]
  sendGenericQuestion?: boolean
}

type AiMetricKey = 'csat' | 'overall_satisfaction' | 'agent_satisfaction' | 'verbatim'

interface AiQuestionInstance {
  id: string
  metric: AiMetricKey
  scale: string
}

interface QuestionItem {
  id: string
  editedText?: string
  scaleLabels: string[]
  yesnoLabels?: string[]
  displayStyle?: string
  menuLabel?: string
  fallbackText: string
}

interface QuestionDef {
  id: string
  text: string
  type: 'scale' | 'nps' | 'yesno' | 'select' | 'text'
  options?: string[]
  fallbackText?: string
}

type ViewMode = 'list' | 'detail' | 'create' | 'edit'

// ── Data ──────────────────────────────────────────────────────────────────────

const SEED_DESIGNS: SurveyDesign[] = [
  {
    id: 'csat-quick',
    name: 'Post Interaction CSAT Survey',
    description: 'Captures customer satisfaction immediately after each interaction to track quality and identify coaching opportunities.',
    channel: 'Digital',
    surveyType: 'CSAT (1–5 star)',
    displayStyle: 'Quick Reply',
    listPickerLabel: '',
    aiQuestions: true,
    maxQuestions: 2,
    freeText: 'Conditional',
    welcomeMode: 'with-optout',
    welcomeMessage: "We'd love to hear about your experience today. We have just a few quick questions, just two minutes of your time. Press 1 to start the survey, or press 2 to skip the survey.",
    buttonToStart: 'Get started',
    buttonToOptOut: 'Not today',
    defaultScaleQuestion: 'On a scale of 1 to 5, how would you rate your experience today?',
    defaultCommentQuestion: 'What could we have done better?',
    expiryMinutes: 2880,
    realtimeAlerts: true,
    usedBy: 3,
    updated: '',
    owner: 'Maria Cohen',
    status: 'active',
    isDefault: true,
    questionModeDigital: 'ai',
    questionModeIVR: 'ai',
    standardQuestionsDigital: [],
    standardQuestionsIVR: [],
    aiQuestionsDigital: defaultAiQuestions(),
    aiQuestionsIVR: defaultAiQuestions(),
  },
]

const DEFAULT_DESIGN: SurveyDesign = {
  id: '',
  name: 'Post Interaction CSAT',
  description: 'Captures customer satisfaction immediately after each interaction to track quality and identify coaching opportunities.',
  channel: 'Digital',
  surveyType: 'CSAT (1–5 Star)',
  displayStyle: 'Quick Reply',
  listPickerLabel: 'Rate your experience',
  welcomeMode: 'with-optout',
  welcomeMessage: "We'd love to hear about your experience today. We have just a few quick questions, just two minutes of your time. Press 1 to start the survey, or press 2 to skip the survey.",
  buttonToStart: 'Get started',
  buttonToOptOut: 'Not today',
  aiQuestions: true,
  sendGenericQuestion: true,
  questionModeDigital: 'ai',
  questionModeIVR: 'ai',
  standardQuestionsDigital: [],
  standardQuestionsIVR: [],
  aiQuestionsDigital: defaultAiQuestions(),
  aiQuestionsIVR: defaultAiQuestions(),
  defaultScaleQuestion: 'On a scale of 1 to 5, how would you rate your experience today?',
  defaultCommentQuestion: 'What could we have done better?',
  maxQuestions: 2,
  freeText: 'Conditional',
  expiryMinutes: 2880,
  realtimeAlerts: true,
  status: 'active',
  updated: '',
  owner: '',
}

const QUESTION_BANK: QuestionDef[] = [
  { id: 'q1',  text: 'How do you rate your overall chat experience with us today?',                                                          type: 'scale', fallbackText: 'How do you rate your overall chat experience with us today? Please answer on a 1-5 scale where 5 is excellent.' },
  { id: 'q2',  text: 'How satisfied were you with the level of effort required to resolve your question or issue?',                         type: 'scale' },
  { id: 'q3',  text: 'Did we fully resolve the reason(s) you got in touch with us?',                                                        type: 'yesno' },
  { id: 'q4',  text: 'What do you think about the speed of the responses you received?',                                                    type: 'text' },
  { id: 'q5',  text: 'How many times before have you contacted NICE CXone about this query?',                                               type: 'select', options: ['None', '1', '2', '3', '>3'], fallbackText: 'How many times before have you contacted NICE CXone about this query? Please reply by typing 1 for none, 2 for once, 3 for twice, 4 for thrice or 5 for more than thrice.' },
  { id: 'q6',  text: 'Did you get in touch with us in any other way before using live chat?',                                               type: 'yesno' },
  { id: 'q7',  text: 'How else did you contact NICE CXone with your query?',                                                                type: 'select', options: ['Live Chat', 'Telephone', 'Whats App', 'Social Media', 'More than one of these'], fallbackText: 'How else did you contact NICE CXone with your query? Please reply by typing 1 for Live Chat, 2 for Telephone, 3 for Whats App, 4 for Social Media or 5 for More than one of these.' },
  { id: 'q8',  text: "What are the key pieces of feedback you'd like us to take away about your chat experience with NICE CXone?",          type: 'text' },
  { id: 'q9',  text: 'Provide any specific suggestions you have for improving the chat experience. Enter your comments below.',             type: 'text' },
  { id: 'q10', text: "Thinking about NICE CXone's services, how likely are you to recommend us to a friend or family member?",              type: 'nps' },
  { id: 'q11', text: "Thinking about NICE CXone's services, how likely are you to recommend us to a colleague or a friend?",               type: 'nps' },
  { id: 'q12', text: 'Please describe the factors that contributed to your stated likelihood to recommend NICE CXone?',                    type: 'text' },
]

const TEMPLATE_BANK_IDS = ['q1', 'q2', 'q3', 'q4']

const Q_TYPE_META: Record<string, { label: string; color: string; bg: string }> = {
  scale:  { label: '1–5 Scale',     color: '#126bce', bg: '#eff6ff' },
  nps:    { label: '0–10 Scale',    color: '#6d28d9', bg: '#ede9fe' },
  yesno:  { label: 'Yes / No',      color: '#166534', bg: '#dcfce7' },
  select: { label: 'Single Select', color: '#92400e', bg: '#fef3c7' },
  text:   { label: 'Free Text',     color: '#64748B', bg: 'rgba(0,0,0,0.05)' },
}

// ── AI-generated question metrics ───────────────────────────────────────────────

const SCALE_OPTIONS = ['1-5', '1-7', '1-10']

const AI_METRIC_META: Record<AiMetricKey, { title: string; typeBadge: string; typeBadgeBg: string; metricBadge: string; description: string; isScale: boolean }> = {
  csat: {
    title: 'CSAT question',
    typeBadge: 'CSAT',
    typeBadgeBg: '#126bce',
    metricBadge: 'CSAT',
    description: 'Scored satisfaction question, worded from the detected topic.',
    isScale: true,
  },
  overall_satisfaction: {
    title: 'Overall satisfaction question',
    typeBadge: 'CSAT',
    typeBadgeBg: '#126bce',
    metricBadge: 'Overall Satisfaction',
    description: "Scored satisfaction question about the customer's overall experience.",
    isScale: true,
  },
  agent_satisfaction: {
    title: 'Agent satisfaction question',
    typeBadge: 'CSAT',
    typeBadgeBg: '#126bce',
    metricBadge: 'Agent Satisfaction',
    description: 'Scored satisfaction question about the agent who helped.',
    isScale: true,
  },
  verbatim: {
    title: 'Verbatim question',
    typeBadge: 'TEXT',
    typeBadgeBg: '#64748B',
    metricBadge: 'Themed verbatim',
    description: 'Open text follow-up, prompted from what the customer just contacted about.',
    isScale: false,
  },
}

const AI_ADD_MENU: { metric: AiMetricKey; label: string }[] = [
  { metric: 'overall_satisfaction', label: 'Overall Satisfaction Question' },
  { metric: 'agent_satisfaction', label: 'Agent Satisfaction Question' },
  { metric: 'verbatim', label: 'Verbatim Question' },
]

function defaultAiQuestions(): AiQuestionInstance[] {
  return [
    { id: 'ai-csat-default', metric: 'csat', scale: '1-5' },
    { id: 'ai-verbatim-default', metric: 'verbatim', scale: '1-5' },
  ]
}

// ── DesignRowActions ──────────────────────────────────────────────────────────

function DesignRowActions({
  design,
  onEdit,
  onDelete,
  deleteDisabled,
}: {
  design: SurveyDesign
  onEdit: (d: SurveyDesign) => void
  onDelete: (id: string) => void
  deleteDisabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  return (
    <div ref={ref} className="relative inline-flex" onClick={e => e.stopPropagation()}>
      <button
        className="flex items-center justify-center w-7 h-7 rounded text-[#64748B] hover:bg-[#F1F5F9] transition-colors"
        onClick={() => setOpen(o => !o)}
        title="Actions"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="none">
          <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-50 min-w-[140px] bg-white rounded-lg shadow-lg border border-[#E2E8F0] py-1 overflow-hidden">
          <button
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            onClick={() => { onEdit(design); setOpen(false) }}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
            </svg>
            Edit
          </button>
          <div className="h-px bg-[#E2E8F0] my-1"/>
          <button
            className={cn(
              'w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors',
              deleteDisabled
                ? 'opacity-40 cursor-not-allowed text-[#64748B]'
                : 'text-[#dc2626] hover:bg-[#FEF2F2]'
            )}
            disabled={deleteDisabled}
            onClick={() => { if (!deleteDisabled) { onDelete(design.id); setOpen(false) } }}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
            </svg>
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

// ── SurveyDesignsGrid ─────────────────────────────────────────────────────────

function SurveyDesignsGrid({
  onCreate,
  onOpen,
  onEdit,
  newDesigns = [],
}: {
  onCreate: (channel: string) => void
  onOpen: (d: SurveyDesign) => void
  onEdit: (d: SurveyDesign) => void
  newDesigns?: SurveyDesign[]
}) {
  const [search, setSearch] = useState('')
  const [deletedIds, setDeletedIds] = useState<string[]>([])
  const [sortKey, setSortKey] = useState('updated')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [channelTab, setChannelTab] = useState<'Digital' | 'IVR'>('Digital')

  function toggleSort(key: string) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const SortIcon = ({ k }: { k: string }) => {
    const active = sortKey === k
    return (
      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        style={{ marginLeft: 4, verticalAlign: '-1px', opacity: active ? 1 : 0.3, color: active ? '#126bce' : 'currentColor', flexShrink: 0 }}>
        {(!active || sortDir === 'asc')  && <polyline points="4 10 8 6 12 10" style={{ opacity: active && sortDir === 'asc'  ? 1 : 0.4 }}/>}
        {(!active || sortDir === 'desc') && <polyline points="4 6 8 10 12 6"  style={{ opacity: active && sortDir === 'desc' ? 1 : 0.4 }}/>}
      </svg>
    )
  }

  const allDesigns = [...newDesigns, ...SEED_DESIGNS]
  const rows = allDesigns
    .filter(d => {
      if (deletedIds.includes(d.id)) return false
      if (d.channel !== channelTab) return false
      if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
    .sort((a, b) => {
      const av = a.updated ?? ''; const bv = b.updated ?? ''
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1  : -1
      return 0
    })

  const TABS: Array<'Digital' | 'IVR'> = ['Digital', 'IVR']

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
      {/* Page header */}
      <div className="flex items-center justify-between px-8 pt-6 pb-4 flex-shrink-0">
        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Surveys</h1>
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-[#126bce] text-white text-sm font-medium px-4 py-2 hover:bg-[#0f5ab8] transition-colors"
          onClick={() => onCreate(channelTab)}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Survey
        </button>
      </div>

      {/* Channel tabs */}
      <div className="flex border-b border-[#E2E8F0] px-6 flex-shrink-0">
        {TABS.map(tab => {
          const count = allDesigns.filter(d => !deletedIds.includes(d.id) && d.channel === tab).length
          const active = channelTab === tab
          return (
            <button
              key={tab}
              onClick={() => { setChannelTab(tab); setSearch('') }}
              className={cn(
                'flex items-center gap-1.5 px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                active
                  ? 'text-[#126bce] border-[#126bce]'
                  : 'text-[#64748B] border-transparent hover:text-[#0F172A]'
              )}
            >
              {tab === 'Digital' ? (
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <rect x="1" y="3" width="14" height="9" rx="1.5"/><path d="M5 14h6M8 12v2"/>
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M5.2 2.6A6 6 0 0 1 14 8a6 6 0 0 1-2.1 4.6M3 5a5 5 0 0 0 0 6M6.5 6.2a2.5 2.5 0 0 1 0 3.6M9.5 4a6 6 0 0 1 0 8"/>
                </svg>
              )}
              {tab}
              <span className={cn(
                'text-[11px] font-medium px-1.5 py-px rounded-full',
                active ? 'bg-[#eff6ff] text-[#126bce]' : 'bg-[#F1F5F9] text-[#64748B]'
              )}>{count}</span>
            </button>
          )
        })}
      </div>

      {/* Search toolbar */}
      <div className="flex items-center gap-3 px-6 pt-4 pb-3 flex-shrink-0">
        <div className="relative flex-1 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>
          </svg>
          <input
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#126bce] focus:ring-1 focus:ring-[#126bce]"
            placeholder={`Search ${channelTab} templates`}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {search && (
          <button className="text-sm text-[#126bce] hover:underline" onClick={() => setSearch('')}>Clear</button>
        )}
      </div>

      {/* Info banner */}
      <div className="mx-6 mb-3 flex items-start gap-2.5 rounded-lg bg-[#F0F7FF] border border-[#BFDBFE] px-4 py-3 flex-shrink-0">
        <svg className="text-[#126bce] flex-shrink-0 mt-0.5" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>
        </svg>
        <span className="text-xs text-[#1e40af]">
          Reusable templates that define a survey's questions, display style, and delivery rules. Map one template to many programs — change the template once and every linked program picks it up.
        </span>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto px-6 pb-6">
        <table className="w-full text-sm border border-[#E2E8F0] rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
              <th className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase tracking-wide">Survey template</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase tracking-wide w-24">Status</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase tracking-wide">Channels</th>
              <th
                className="text-left px-4 py-3 text-xs font-medium text-[#64748B] uppercase tracking-wide cursor-pointer select-none"
                onClick={() => toggleSort('updated')}
              >
                <span className="inline-flex items-center">Last updated<SortIcon k="updated"/></span>
              </th>
              <th className="px-4 py-3 w-14">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d, i) => (
              <tr
                key={d.id}
                className={cn('border-b border-[#F0F4F8] last:border-b-0 hover:bg-[#F8FAFC] transition-colors', d.isNew && 'bg-[#F0FDF4]')}
              >
                <td className="px-4 py-4 max-w-sm">
                  <button
                    className="text-sm font-medium text-[#126bce] hover:underline text-left"
                    onClick={() => onOpen(d)}
                  >
                    {d.name}
                  </button>
                  <div className="mt-1 text-xs text-[#64748B] leading-relaxed max-w-xs">
                    {d.description}
                  </div>
                </td>
                <td className="px-4 py-4">
                  {d.status === 'draft' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] flex-shrink-0"/>
                      Draft
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] flex-shrink-0"/>
                      Active
                    </span>
                  )}
                </td>
                <td className="px-4 py-4 text-sm text-[#0F172A]">{d.channel || 'Digital'}</td>
                <td className="px-4 py-4">
                  <div className="text-sm text-[#0F172A]">{d.updated || <span className="text-[#94A3B8]">—</span>}</div>
                  {d.updated && <div className="text-xs text-[#64748B] mt-0.5">by {d.owner}</div>}
                </td>
                <td className="px-4 py-4 text-center">
                  <DesignRowActions
                    design={d}
                    onEdit={onEdit}
                    onDelete={(id) => setDeletedIds(prev => [...prev, id])}
                    deleteDisabled={!!d.isDefault}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#94A3B8]">
                  No templates match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── TemplateConfigGroup ────────────────────────────────────────────────────────

function TemplateConfigGroup({
  title,
  num,
  children,
  defaultOpen = true,
}: {
  title: string
  num: number
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className={cn('border border-[#E2E8F0] rounded-xl overflow-hidden mb-4', !open && 'mb-3')}>
      <header
        className="flex items-center gap-3 px-6 py-4 bg-[#F8FAFC] cursor-pointer select-none hover:bg-[#F1F5F9] transition-colors"
        onClick={() => setOpen(!open)}
      >
        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#126bce] text-white text-xs font-semibold flex-shrink-0">
          {num}
        </span>
        <span className="text-sm font-semibold text-[#0F172A] flex-1">{title}</span>
        <svg
          viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: '#64748B' }}
        >
          <path d="M3.5 6 8 10.5 12.5 6"/>
        </svg>
      </header>
      {open && <div className="px-6 py-5 bg-white">{children}</div>}
    </section>
  )
}

// ── DefRow ─────────────────────────────────────────────────────────────────────

function DefRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-2 border-b border-[#F0F4F8] last:border-b-0 text-sm">
      <div className="w-44 flex-shrink-0 text-[#64748B] font-medium">{label}</div>
      <div className="flex-1 text-[#0F172A]">{children}</div>
    </div>
  )
}

// ── SurveyTemplateDetail ──────────────────────────────────────────────────────

function SurveyTemplateDetail({
  design,
  onBack,
  onEdit,
}: {
  design: SurveyDesign
  onBack: () => void
  onEdit: (d: SurveyDesign) => void
}) {
  const d = design

  const welcomeLabel: Record<string, string> = {
    'with-optout':    'Invitation with Opt Out',
    'without-optout': 'Invitation without Opt Out',
    'none':           'None',
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 px-8 pt-4 text-xs text-[#64748B] flex-shrink-0">
        <button className="hover:text-[#0F172A] transition-colors" onClick={onBack}>Surveys</button>
        <span className="text-[#CBD5E1]">/</span>
        <span className="text-[#0F172A] font-medium">{d.name}</span>
      </div>

      {/* Page header */}
      <div className="flex items-center justify-between px-8 pt-3 pb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">{d.name}</h1>
          {d.status === 'draft' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] flex-shrink-0"/>Draft
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] flex-shrink-0"/>Active
            </span>
          )}
        </div>
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-[#126bce] text-white text-sm font-medium px-4 py-2 hover:bg-[#0f5ab8] transition-colors"
          onClick={() => onEdit(d)}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
          </svg>
          Edit Template
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">
        {/* Meta row */}
        <div className="flex items-center gap-2 mb-6 text-sm text-[#64748B]">
          <span><strong className="text-[#0F172A] font-medium">Owner:</strong> {d.owner}</span>
          <span className="mx-1">•</span>
          <span><strong className="text-[#0F172A] font-medium">Last Updated:</strong> {d.updated || '—'}</span>
        </div>

        {/* 1 — Identity */}
        <TemplateConfigGroup title="Identity" num={1}>
          <DefRow label="Template Name">{d.name}</DefRow>
          <DefRow label="Description">
            {d.description || <span className="text-[#94A3B8] italic">Not set</span>}
          </DefRow>
        </TemplateConfigGroup>

        {/* 2 — Survey Content */}
        <TemplateConfigGroup title="Survey Content" num={2}>
          <div className="mb-5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[#64748B] mb-2">Channel</div>
            <DefRow label="Survey Channel">{d.channel || 'Digital'}</DefRow>
          </div>

          <div className="border-t border-[#F0F4F8] pt-5 mb-5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[#64748B] mb-2">Welcome Message</div>
            <DefRow label="Message Mode">{welcomeLabel[d.welcomeMode] || d.welcomeMode}</DefRow>
            {d.welcomeMode !== 'none' && d.welcomeMessage && (
              <DefRow label="Invitation Text">{d.welcomeMessage}</DefRow>
            )}
            {d.welcomeMode !== 'none' && (
              <>
                <DefRow label="Start Button Label">{d.buttonToStart}</DefRow>
                {d.welcomeMode === 'with-optout' && (
                  <DefRow label="Opt-out Button Label">{d.buttonToOptOut}</DefRow>
                )}
              </>
            )}
          </div>

          <div className="border-t border-[#F0F4F8] pt-5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[#64748B] mb-2">Rating Format</div>
            <DefRow label="Display Style">{d.displayStyle}</DefRow>
            {d.listPickerLabel && <DefRow label="List Picker Label">{d.listPickerLabel}</DefRow>}
          </div>
        </TemplateConfigGroup>

        {/* 3 — Linked Programs */}
        <TemplateConfigGroup title="Linked Programs" num={3}>
          {d.isDefault ? (
            <div className="flex flex-col items-center justify-center py-10 text-center bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
              </svg>
              <p className="text-sm font-medium text-[#0F172A] mb-1">No programs linked yet</p>
              <p className="text-xs text-[#64748B] max-w-sm">
                Save this template first, then go to a Program and select this template to link it. Linked programs will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="text-sm text-[#64748B] italic py-2">
              No programs are linked to this template.
            </div>
          )}
        </TemplateConfigGroup>
      </div>

      {/* Footer */}
      <div className="flex items-center px-8 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex-shrink-0">
        <button
          className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] px-4 py-2 hover:bg-[#F8FAFC] transition-colors"
          onClick={onBack}
        >
          ← Back
        </button>
      </div>
    </div>
  )
}

// ── QuestionWizard ─────────────────────────────────────────────────────────────

const AI_GENERATED_DEFS: QuestionDef[] = [
  { id: 'ai-billing-scale', text: 'How satisfied were you with the support you received for your recent billing enquiry?', type: 'scale' },
  { id: 'ai-billing-text',  text: 'Please tell us what went well or what could have been better during your billing support interaction.', type: 'text' },
]

const AI_DEFAULT_PROMPT = "I would like to create a satisfaction survey with 2 questions. 1st question should be a scale question followed by an open text question. The questions should be related to last customer interaction with an agent on billing enquiry"

function QuestionWizard({
  channelLabel,
  initialSelected,
  onSave,
  onCancel,
}: {
  channelLabel: string
  initialSelected: QuestionItem[]
  onSave: (items: QuestionItem[]) => void
  onCancel: () => void
}) {
  const MAX = 5
  const dragRef = useRef<{ type: 'bank'; id: string } | { type: 'selected'; id: string; index: number } | null>(null)

  const [selected, setSelected] = useState<QuestionItem[]>(() =>
    (initialSelected || []).map(q =>
      typeof q === 'string'
        ? { id: q, scaleLabels: ['', '', '', '', ''], fallbackText: '' }
        : q
    )
  )
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const [dragOverBank, setDragOverBank] = useState(false)
  const [wizardMode, setWizardMode] = useState<'ai' | 'template'>('ai')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiGenerating, setAiGenerating] = useState(false)
  const [editingItem, setEditingItem] = useState<QuestionItem | null>(null)
  const [editingSettingsItem, setEditingSettingsItem] = useState<QuestionItem | null>(null)
  const [showSamplePrompts, setShowSamplePrompts] = useState(false)

  const addAiQuestions = () => {
    setSelected(prev => {
      const withoutAi = prev.filter(q => !AI_GENERATED_DEFS.some(def => def.id === q.id))
      const newItems: QuestionItem[] = AI_GENERATED_DEFS.map(def => ({
        id: def.id,
        editedText: def.text,
        scaleLabels: def.type === 'nps' ? Array(11).fill('') : ['', '', '', '', ''],
        yesnoLabels: def.type === 'yesno' ? ['Yes', 'No'] : undefined,
        displayStyle: 'Quick Reply',
        menuLabel: '',
        fallbackText: def.fallbackText ?? '',
      }))
      return [...withoutAi, ...newItems].slice(0, MAX)
    })
  }

  const selectedIds = selected.map(q => q.id)
  const available = QUESTION_BANK.filter(q => TEMPLATE_BANK_IDS.includes(q.id) && !selectedIds.includes(q.id))
  const atMax = selected.length >= MAX

  const addQuestion = (id: string) => {
    if (atMax) return
    const qDef = QUESTION_BANK.find(x => x.id === id)
    const emptyLabels = qDef?.type === 'nps' ? Array(11).fill('') : ['', '', '', '', '']
    const yesnoLabels = qDef?.type === 'yesno' ? ['Yes', 'No'] : undefined
    setSelected(prev => [...prev, {
      id,
      editedText: qDef?.text ?? '',
      scaleLabels: emptyLabels,
      yesnoLabels,
      displayStyle: 'Quick Reply',
      menuLabel: '',
      fallbackText: qDef?.fallbackText ?? '',
    }])
  }

  const removeQuestion = (id: string) => {
    setSelected(prev => prev.filter(q => q.id !== id))
  }

  const handleDropOnSelected = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault(); e.stopPropagation()
    const src = dragRef.current
    if (!src) return
    if (src.type === 'bank') {
      if (atMax) return
      const qDef = QUESTION_BANK.find(x => x.id === src.id)
      const newItem: QuestionItem = {
        id: src.id,
        editedText: qDef?.text ?? '',
        scaleLabels: qDef?.type === 'nps' ? Array(11).fill('') : ['', '', '', '', ''],
        yesnoLabels: qDef?.type === 'yesno' ? ['Yes', 'No'] : undefined,
        displayStyle: 'Quick Reply',
        menuLabel: '',
        fallbackText: qDef?.fallbackText ?? '',
      }
      const next = [...selected]; next.splice(targetIdx, 0, newItem); setSelected(next)
    } else if (src.type === 'selected') {
      const next = [...selected]
      const [moved] = next.splice(src.index, 1)
      const at = src.index < targetIdx ? targetIdx - 1 : targetIdx
      next.splice(at, 0, moved); setSelected(next)
    }
    setDragOverIdx(null); dragRef.current = null
  }

  const handleDropOnBank = (e: React.DragEvent) => {
    e.preventDefault()
    const src = dragRef.current
    if (src && src.type === 'selected') removeQuestion(src.id)
    dragRef.current = null; setDragOverBank(false)
  }

  return createPortal(
    <>
    {editingItem && (() => {
      const def = findQuestionDef(editingItem.id)
      if (!def) return null
      return (
        <QuestionConfigModal
          item={editingItem}
          def={def}
          onClose={() => setEditingItem(null)}
          onSave={updated => {
            setSelected(prev => prev.map(q => q.id === editingItem.id ? { ...q, ...updated } : q))
          }}
        />
      )
    })()}
    {editingSettingsItem && (() => {
      const def = findQuestionDef(editingSettingsItem.id)
      if (!def) return null
      return (
        <QuestionSettingsModal
          item={editingSettingsItem}
          def={def}
          channelLabel={channelLabel}
          onClose={() => setEditingSettingsItem(null)}
          onSave={updated => {
            setSelected(prev => prev.map(q => q.id === editingSettingsItem.id ? { ...q, ...updated } : q))
          }}
        />
      )
    })()}
    {showSamplePrompts && (
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 960, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.48)' }}
        onClick={e => { if (e.target === e.currentTarget) setShowSamplePrompts(false) }}
      >
        <div
          style={{ background: '#fff', width: '100%', maxWidth: 560, margin: 32, borderRadius: 16, boxShadow: '0 20px 48px rgba(0,0,0,0.18)', overflow: 'hidden' }}
          onClick={e => e.stopPropagation()}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
            <h2 style={{ font: '600 17px/22px Inter, sans-serif', color: '#0F172A', margin: 0 }}>Sample Prompts</h2>
            <button onClick={() => setShowSamplePrompts(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4, borderRadius: 6 }}>
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
              </svg>
            </button>
          </div>
          <div style={{ padding: 24 }}>
            <div style={{ border: '1px solid #E2E8F0', borderRadius: 10, padding: '14px 16px', background: '#F8FAFC' }}>
              <p style={{ font: '400 13px/20px Inter, sans-serif', color: '#0F172A', margin: '0 0 14px' }}>{AI_DEFAULT_PROMPT}</p>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => { setAiPrompt(AI_DEFAULT_PROMPT); setShowSamplePrompts(false) }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 8, border: 'none', background: '#126bce', color: '#fff', font: '500 13px/18px Inter, sans-serif', cursor: 'pointer' }}
                >Insert into Prompt</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 800, display: 'flex', alignItems: 'stretch', justifyContent: 'center', background: 'rgba(0,0,0,0.48)' }}
      onClick={e => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div
        style={{ position: 'relative', background: '#fff', width: '100%', maxWidth: 960, margin: '32px auto', borderRadius: 16, display: 'flex', flexDirection: 'column', boxShadow: '0 20px 48px rgba(0,0,0,0.18)', overflow: 'hidden' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '20px 28px 16px', borderBottom: '1px solid rgba(0,0,0,0.08)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexShrink: 0 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#126bce" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              <h2 style={{ font: '600 16px/22px Inter, sans-serif', color: '#0F172A', margin: 0 }}>Add Questions</h2>
            </div>
            {/* Mode toggle */}
            <div style={{ display: 'inline-flex', gap: 8 }}>
              <button
                onClick={() => setWizardMode('ai')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 999, border: wizardMode === 'ai' ? '1.5px solid #E2E8F0' : '1.5px solid #E2E8F0', background: wizardMode === 'ai' ? '#fff' : 'transparent', font: '500 13px/18px Inter, sans-serif', color: '#0F172A', cursor: 'pointer', boxShadow: wizardMode === 'ai' ? '0 1px 4px rgba(0,0,0,0.10)' : 'none', transition: 'all 0.15s' }}
              >
                {/* flame icon */}
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none">
                  <path d="M10 2C10 2 7 6 7 9c0 1.657 1.343 3 3 3s3-1.343 3-3c0-1-.5-2-1-2.5 0 0 .5 3-1.5 3S8 7.5 8 6c0-1.5 2-4 2-4z" fill="#f97316"/>
                  <path d="M10 14c-2.761 0-5 2-5 4h10c0-2-2.239-4-5-4z" fill="#fb923c" opacity=".4"/>
                </svg>
                Create with AI
              </button>
              <button
                onClick={() => setWizardMode('template')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 999, border: wizardMode === 'template' ? '1.5px solid #E2E8F0' : '1.5px solid #E2E8F0', background: wizardMode === 'template' ? '#fff' : 'transparent', font: '500 13px/18px Inter, sans-serif', color: '#0F172A', cursor: 'pointer', boxShadow: wizardMode === 'template' ? '0 1px 4px rgba(0,0,0,0.10)' : 'none', transition: 'all 0.15s' }}
              >
                {/* template icon */}
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="14" height="14" rx="2"/><line x1="3" y1="7" x2="17" y2="7"/><line x1="7" y1="7" x2="7" y2="17"/>
                </svg>
                Questions from Template
              </button>
            </div>
          </div>
          <button onClick={onCancel} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4, flexShrink: 0, borderRadius: 6 }}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        {wizardMode === 'ai' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '32px 28px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, minHeight: 320 }}>
            <div style={{ textAlign: 'center', maxWidth: 520 }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg,#fff7ed,#ffedd5)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', border: '1px solid #fed7aa' }}>
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
                  <path d="M12 2C12 2 8.5 7 8.5 11c0 1.933 1.567 3.5 3.5 3.5S15.5 12.933 15.5 11c0-1.2-.6-2.4-1.2-3C14.3 8 14.8 11 12.5 11S9.5 9.5 9.5 8c0-2 2.5-6 2.5-6z" fill="#f97316"/>
                  <path d="M12 17c-3.314 0-6 1.5-6 4h12c0-2.5-2.686-4-6-4z" fill="#fb923c" opacity=".35"/>
                </svg>
              </div>
              <h3 style={{ font: '600 16px/22px Inter, sans-serif', color: '#0F172A', margin: '0 0 8px' }}>Generate questions with AI</h3>
              <p style={{ font: '400 13px/20px Inter, sans-serif', color: '#64748B', margin: '0 0 24px' }}>
                Describe your survey goal and the AI will suggest the most relevant questions for your customers.
              </p>
            </div>
            <div style={{ width: '100%', maxWidth: 560 }}>
              <div style={{ border: '1.5px solid #E2E8F0', borderRadius: 14, background: '#fff', padding: '16px 18px 12px', display: 'flex', flexDirection: 'column' }}>
                <textarea
                  rows={7}
                  maxLength={5000}
                  style={{ width: '100%', font: '400 14px/22px Inter, sans-serif', border: 'none', outline: 'none', resize: 'none', color: '#0F172A', background: 'transparent', padding: 0 }}
                  placeholder="(Provide a detailed description of the survey, including its topic and purpose.)"
                  value={aiPrompt}
                  onChange={e => setAiPrompt(e.target.value)}
                />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, paddingTop: 10, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                  <button
                    onClick={() => setShowSamplePrompts(true)}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: '400 13px/18px Inter, sans-serif', color: '#c2410c', textDecoration: 'underline' }}
                  >Sample Prompts</button>
                  <span style={{ font: '400 12px/16px Inter, sans-serif', color: '#94A3B8' }}>{aiPrompt.length} / 5000</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                <button
                  disabled={!aiPrompt.trim() || aiGenerating}
                  onClick={() => {
                    setAiGenerating(true)
                    setTimeout(() => { setAiGenerating(false); addAiQuestions() }, 1800)
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 20px', borderRadius: 8, border: 'none', background: aiPrompt.trim() ? '#126bce' : '#E2E8F0', color: aiPrompt.trim() ? '#fff' : '#94A3B8', font: '500 13px/18px Inter, sans-serif', cursor: aiPrompt.trim() ? 'pointer' : 'not-allowed', transition: 'background 0.15s' }}
                >
                  {aiGenerating ? (
                    <>
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animation: 'spin 1s linear infinite' }}>
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                      </svg>
                      Generating…
                    </>
                  ) : (
                    <>
                      <svg viewBox="0 0 20 20" width="14" height="14" fill="none">
                        <path d="M10 2C10 2 7.5 6 7.5 9c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5c0-.8-.4-1.6-.8-2 0 0 .3 2-1.2 2S8 7.5 8 6c0-1.5 2-4 2-4z" fill="currentColor"/>
                      </svg>
                      Generate Questions
                    </>
                  )}
                </button>
              </div>
              {(() => {
                const aiSelectedItems = selected.filter(item => AI_GENERATED_DEFS.some(def => def.id === item.id))
                if (aiSelectedItems.length === 0) return null
                return (
                  <div style={{ marginTop: 20 }}>
                    <div style={{ font: '500 12px/16px Inter, sans-serif', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                      Static Questions Added
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {aiSelectedItems.map(item => {
                        const def = AI_GENERATED_DEFS.find(d => d.id === item.id)!
                        const tm = Q_TYPE_META[def.type] || Q_TYPE_META.text
                        return (
                          <div key={item.id} style={{ padding: '12px 14px', borderRadius: 10, background: '#EFF6FF', border: '1.5px solid #BFDBFE', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <svg viewBox="0 0 16 16" width="14" height="14" fill="#94A3B8" style={{ flexShrink: 0, marginTop: 4 }}>
                              <circle cx="5" cy="3.5" r="1.3"/><circle cx="5" cy="8" r="1.3"/><circle cx="5" cy="12.5" r="1.3"/>
                              <circle cx="11" cy="3.5" r="1.3"/><circle cx="11" cy="8" r="1.3"/><circle cx="11" cy="12.5" r="1.3"/>
                            </svg>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                                <span style={{ font: '400 14px/20px Inter, sans-serif', color: '#0F172A' }}>{item.editedText || def.text}</span>
                                <button
                                  onClick={() => setEditingSettingsItem(item)}
                                  title="Settings"
                                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 6, border: 'none', background: 'transparent', color: '#64748B', cursor: 'pointer', flexShrink: 0 }}
                                >
                                  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="3"/>
                                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                                  </svg>
                                </button>
                              </div>
                              <div style={{ marginTop: 8 }}>
                                <span style={{ font: '500 11px/16px Inter, sans-serif', color: tm.color, background: tm.bg, padding: '3px 9px', borderRadius: 999 }}>{tm.label}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 14, marginTop: 10 }}>
                                <button
                                  onClick={() => setEditingItem(item)}
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', font: '500 12px/16px Inter, sans-serif', color: '#0F172A', cursor: 'pointer', flexShrink: 0 }}
                                >
                                  <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                                  </svg>
                                  Edit
                                </button>
                                <button
                                  onClick={() => removeQuestion(item.id)}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', font: '400 12px/16px Inter, sans-serif', color: '#64748B', padding: 0 }}
                                >Remove</button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })()}
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
          </div>
        )}

        {wizardMode === 'template' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px', display: 'grid', gridTemplateColumns: '2fr 3fr', gap: 24 }}>

          {/* Left: Question Bank */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ font: '500 12px/16px Inter, sans-serif', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Question Bank</span>
              <span style={{ font: '400 12px/16px Inter, sans-serif', color: '#64748B' }}>{available.length} available</span>
            </div>
            <div
              onDragOver={e => { e.preventDefault(); setDragOverBank(true) }}
              onDragLeave={() => setDragOverBank(false)}
              onDrop={handleDropOnBank}
              style={{ flex: 1, border: '1px solid rgba(0,0,0,0.10)', borderRadius: 10, padding: 10, background: dragOverBank ? 'rgba(0,0,0,0.03)' : '#fafafa', overflowY: 'auto', minHeight: 400, transition: 'background 0.12s' }}
            >
              {available.length === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 200, gap: 8, color: '#64748B', font: '400 13px/18px Inter, sans-serif', textAlign: 'center' }}>
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  All questions added
                </div>
              )}
              {available.map(q => {
                const tm = Q_TYPE_META[q.type] || Q_TYPE_META.text
                return (
                  <div key={q.id}
                    draggable
                    onDragStart={() => { dragRef.current = { type: 'bank', id: q.id } }}
                    style={{ padding: '12px 14px', marginBottom: 8, borderRadius: 10, background: '#EFF6FF', border: '1.5px solid #BFDBFE', display: 'flex', alignItems: 'flex-start', gap: 10, cursor: atMax ? 'not-allowed' : 'grab', opacity: atMax ? 0.5 : 1, userSelect: 'none' }}
                  >
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="#94A3B8" style={{ flexShrink: 0, marginTop: 4 }}>
                      <circle cx="5" cy="3.5" r="1.3"/><circle cx="5" cy="8" r="1.3"/><circle cx="5" cy="12.5" r="1.3"/>
                      <circle cx="11" cy="3.5" r="1.3"/><circle cx="11" cy="8" r="1.3"/><circle cx="11" cy="12.5" r="1.3"/>
                    </svg>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                        <span style={{ font: '400 14px/20px Inter, sans-serif', color: '#0F172A' }}>{q.text}</span>
                        <button
                          onClick={() => addQuestion(q.id)}
                          disabled={atMax}
                          title={atMax ? 'Maximum 5 questions reached' : 'Add to survey'}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', font: '500 12px/16px Inter, sans-serif', color: '#0F172A', cursor: atMax ? 'not-allowed' : 'pointer', flexShrink: 0 }}
                        >
                          <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round">
                            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                          </svg>
                          Add
                        </button>
                      </div>
                      <div style={{ marginTop: 8 }}>
                        <span style={{ font: '500 11px/14px Inter, sans-serif', color: tm.color, background: tm.bg, padding: '2px 7px', borderRadius: 999 }}>{tm.label}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right: Selected Questions */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ font: '500 12px/16px Inter, sans-serif', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Survey Questions</span>
              <span style={{ font: '500 12px/16px Inter, sans-serif', color: atMax ? '#dc2626' : '#64748B', background: atMax ? '#fee2e2' : 'rgba(0,0,0,0.05)', padding: '3px 10px', borderRadius: 999 }}>{selected.length} / {MAX}</span>
            </div>
            <div
              onDragOver={e => { e.preventDefault(); setDragOverIdx(selected.length) }}
              onDragLeave={() => setDragOverIdx(null)}
              onDrop={e => handleDropOnSelected(e, selected.length)}
              style={{ flex: 1, border: `2px dashed ${dragOverIdx !== null ? '#126bce' : 'rgba(0,0,0,0.12)'}`, borderRadius: 10, padding: 10, background: selected.length === 0 ? '#fafafa' : '#fff', minHeight: 400, overflowY: 'auto', transition: 'border-color 0.15s' }}
            >
              {selected.length === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 240, gap: 10, color: '#64748B', font: '400 13px/18px Inter, sans-serif', textAlign: 'center', padding: '0 24px' }}>
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                  <div>Click a question in the bank to add it,<br/>or drag it across.</div>
                  <div style={{ font: '400 12px/16px Inter, sans-serif' }}>Up to {MAX} questions allowed.</div>
                </div>
              )}
              {selected.map((item, idx) => {
                const q = QUESTION_BANK.find(x => x.id === item.id) || AI_GENERATED_DEFS.find(x => x.id === item.id)
                if (!q) return null
                const isOver = dragOverIdx === idx
                const tm = Q_TYPE_META[q.type] || Q_TYPE_META.text
                return (
                  <div key={item.id}>
                    {isOver && <div style={{ height: 3, borderRadius: 2, background: '#126bce', margin: '0 0 6px' }}/>}
                    <div
                      draggable
                      onDragStart={() => { dragRef.current = { type: 'selected', id: item.id, index: idx } }}
                      onDragOver={e => { e.preventDefault(); e.stopPropagation(); setDragOverIdx(idx) }}
                      onDrop={e => handleDropOnSelected(e, idx)}
                      style={{ marginBottom: 8, borderRadius: 8, border: '1px solid rgba(0,0,0,0.10)', background: '#fff', padding: '10px 12px', display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'grab', userSelect: 'none' }}
                    >
                      <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" style={{ flexShrink: 0, marginTop: 3, color: 'rgba(0,0,0,0.25)' }}>
                        <circle cx="5" cy="3.5" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="5" cy="12.5" r="1.2"/>
                        <circle cx="11" cy="3.5" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="11" cy="12.5" r="1.2"/>
                      </svg>
                      <span style={{ font: '600 12px/16px Inter, sans-serif', color: '#126bce', marginTop: 2, flexShrink: 0, minWidth: 16 }}>{idx + 1}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                          <span style={{ font: '400 13px/20px Inter, sans-serif', color: '#0F172A' }}>{item.editedText || q.text}</span>
                          <button
                            onClick={() => setEditingSettingsItem(item)}
                            title="Settings"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 6, border: 'none', background: 'transparent', color: '#64748B', cursor: 'pointer', flexShrink: 0 }}
                          >
                            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="3"/>
                              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                            </svg>
                          </button>
                        </div>
                        <div style={{ marginTop: 8 }}>
                          <span style={{ font: '500 11px/14px Inter, sans-serif', color: tm.color, background: tm.bg, padding: '2px 7px', borderRadius: 999 }}>{tm.label}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 14, marginTop: 10 }}>
                          <button
                            onClick={() => setEditingItem(item)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', font: '500 12px/16px Inter, sans-serif', color: '#0F172A', cursor: 'pointer', flexShrink: 0 }}
                          >
                            <svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                            </svg>
                            Edit
                          </button>
                          <button
                            onClick={() => removeQuestion(item.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', font: '400 12px/16px Inter, sans-serif', color: '#64748B' }}
                          >Remove</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            {atMax && <div style={{ marginTop: 8, font: '400 12px/16px Inter, sans-serif', color: '#dc2626' }}>Maximum of {MAX} questions reached.</div>}
          </div>
        </div>
        )}

        {/* Footer */}
        <div style={{ padding: '16px 28px', borderTop: '1px solid rgba(0,0,0,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, background: '#fff' }}>
          <span style={{ font: '400 13px/18px Inter, sans-serif', color: '#64748B' }}>
            {selected.length === 0
              ? 'No questions selected yet.'
              : `${selected.length} question${selected.length !== 1 ? 's' : ''} selected — click Edit on a question to configure its answer format.`}
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              style={{ padding: '7px 16px', border: '1px solid #E2E8F0', background: '#fff', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}
              onClick={onCancel}
            >Cancel</button>
            <button
              style={{ padding: '7px 16px', background: '#126bce', border: 'none', borderRadius: 8, cursor: selected.length === 0 ? 'not-allowed' : 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#fff', opacity: selected.length === 0 ? 0.45 : 1 }}
              onClick={() => onSave(selected)}
              disabled={selected.length === 0}
            >Save Questions</button>
          </div>
        </div>
      </div>
    </div>
    </>,
    document.body
  )
}

// ── QuestionConfigModal ─────────────────────────────────────────────────────────

function findQuestionDef(id: string): QuestionDef | undefined {
  return QUESTION_BANK.find(x => x.id === id) || AI_GENERATED_DEFS.find(x => x.id === id)
}

function QuestionConfigModal({
  item,
  def,
  onSave,
  onClose,
}: {
  item: QuestionItem
  def: QuestionDef
  onSave: (updated: Partial<QuestionItem>) => void
  onClose: () => void
}) {
  const [editedText, setEditedText] = useState(item.editedText ?? def.text)
  const [scaleLabels, setScaleLabels] = useState<string[]>(
    item.scaleLabels && item.scaleLabels.length ? [...item.scaleLabels] : (def.type === 'nps' ? Array(11).fill('') : ['', '', '', '', ''])
  )
  const [yesnoLabels, setYesnoLabels] = useState<string[]>(item.yesnoLabels ?? ['Yes', 'No'])

  const updateScaleLabel = (idx: number, value: string) => {
    if (value.length > 20) return
    setScaleLabels(prev => { const next = [...prev]; next[idx] = value; return next })
  }

  const updateYesnoLabel = (idx: number, value: string) => {
    setYesnoLabels(prev => { const next = [...prev]; next[idx] = value; return next })
  }

  const handleSave = () => {
    onSave({
      editedText,
      scaleLabels,
      yesnoLabels: def.type === 'yesno' ? yesnoLabels : item.yesnoLabels,
    })
    onClose()
  }

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 950, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.48)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        style={{ background: '#fff', width: '100%', maxWidth: 640, margin: 32, borderRadius: 16, boxShadow: '0 20px 48px rgba(0,0,0,0.18)', maxHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
          <h2 style={{ font: '600 17px/22px Inter, sans-serif', color: '#0F172A', margin: 0 }}>Edit</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4, borderRadius: 6 }}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {/* Question text */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ font: '500 14px/20px Inter, sans-serif', color: '#0F172A' }}>Edit Question Text</span>
              <span style={{ font: '400 12px/16px Inter, sans-serif', color: editedText.length > 180 ? '#f97316' : '#94A3B8' }}>{editedText.length}/200</span>
            </div>
            <textarea
              rows={3}
              maxLength={200}
              value={editedText}
              onChange={e => setEditedText(e.target.value)}
              style={{ width: '100%', font: '400 14px/20px Inter, sans-serif', padding: '12px 14px', border: '1px solid #E2E8F0', borderRadius: 10, outline: 'none', resize: 'vertical', color: '#0F172A' }}
            />
          </div>

          {/* Scale / NPS labels */}
          {(def.type === 'scale' || def.type === 'nps') && (() => {
            const points = def.type === 'nps' ? Array.from({ length: 11 }, (_, i) => i) : [1, 2, 3, 4, 5]
            const defaultPlaceholders = def.type === 'nps'
              ? ['Not at all likely', '', '', '', '', '', '', '', '', '', 'Extremely likely']
              : ['Very Bad', 'Bad', 'Neutral', 'Good', 'Excellent']
            return (
              <div>
                <div style={{ font: '500 14px/20px Inter, sans-serif', color: '#0F172A', marginBottom: 12 }}>Edit Answer: Scale Labels</div>
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${points.length}, 1fr)`, gap: 10 }}>
                  {points.map((point, idx) => {
                    const val = scaleLabels[idx] || ''
                    return (
                      <div key={point}>
                        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ font: '500 12px/16px Inter, sans-serif', color: '#0F172A', whiteSpace: 'nowrap' }}>
                            {point}
                          </span>
                          <span style={{ font: '400 11px/14px Inter, sans-serif', color: val.length >= 18 ? '#f97316' : '#94A3B8' }}>{val.length}/20</span>
                        </div>
                        <input
                          maxLength={20}
                          value={val}
                          placeholder={defaultPlaceholders[idx] ? `eg: ${defaultPlaceholders[idx]}` : ''}
                          onChange={e => updateScaleLabel(idx, e.target.value)}
                          style={{ width: '100%', font: '400 13px/18px Inter, sans-serif', padding: '9px 10px', border: '1px solid #E2E8F0', borderRadius: 8, outline: 'none', color: '#0F172A' }}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          {/* Yes/No labels */}
          {def.type === 'yesno' && (
            <div>
              <div style={{ font: '500 14px/20px Inter, sans-serif', color: '#0F172A', marginBottom: 12 }}>Edit Answer: Yes / No Labels</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {['Yes', 'No'].map((defaultLabel, idx) => (
                  <div key={idx}>
                    <div style={{ font: '500 12px/16px Inter, sans-serif', color: '#0F172A', marginBottom: 6 }}>Option {idx + 1}</div>
                    <input
                      value={yesnoLabels[idx] ?? defaultLabel}
                      placeholder={defaultLabel}
                      onChange={e => updateYesnoLabel(idx, e.target.value)}
                      style={{ width: '100%', font: '400 13px/18px Inter, sans-serif', padding: '9px 10px', border: '1px solid #E2E8F0', borderRadius: 8, outline: 'none', color: '#0F172A' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Select options — fixed, read only */}
          {def.type === 'select' && def.options && (
            <div>
              <div style={{ font: '500 14px/20px Inter, sans-serif', color: '#0F172A', marginBottom: 12 }}>Answer Options</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {def.options.map((opt, i) => (
                  <span key={i} style={{ font: '400 13px/20px Inter, sans-serif', color: '#0F172A', background: 'rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 6, padding: '6px 14px' }}>{opt}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px', borderTop: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
          <button onClick={onClose} style={{ padding: '8px 18px', border: '1px solid #E2E8F0', background: '#fff', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}>Cancel</button>
          <button onClick={handleSave} style={{ padding: '8px 18px', background: '#126bce', border: 'none', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#fff' }}>Save Changes</button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function QuestionSettingsModal({
  item,
  def,
  channelLabel,
  onSave,
  onClose,
}: {
  item: QuestionItem
  def: QuestionDef
  channelLabel: string
  onSave: (updated: Partial<QuestionItem>) => void
  onClose: () => void
}) {
  const isIVR = channelLabel === 'IVR'
  const [displayStyle, setDisplayStyle] = useState(item.displayStyle || 'Quick Reply')
  const [menuLabel, setMenuLabel] = useState(item.menuLabel || '')
  const [fallbackText, setFallbackText] = useState(item.fallbackText || '')
  const [showPreview, setShowPreview] = useState(false)
  const [activeSection, setActiveSection] = useState<'channel'>('channel')

  const questionText = item.editedText || def.text

  const handleSave = () => {
    onSave({ displayStyle, menuLabel, fallbackText })
    onClose()
  }

  return createPortal(
    <>
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 950, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.48)' }}
        onClick={e => { if (e.target === e.currentTarget) onClose() }}
      >
        <div
          style={{ background: '#fff', width: '100%', maxWidth: 900, margin: 32, borderRadius: 16, boxShadow: '0 20px 48px rgba(0,0,0,0.18)', maxHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
            <h2 style={{ font: '600 17px/22px Inter, sans-serif', color: '#0F172A', margin: 0 }}>Question Settings</h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4, borderRadius: 6 }}>
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
              </svg>
            </button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', minHeight: 460 }}>

            {/* Left nav */}
            <div style={{ width: 190, flexShrink: 0, borderRight: '1px solid rgba(0,0,0,0.08)', padding: 12, overflowY: 'auto', background: '#F8FAFC' }}>
              {([
                {
                  key: 'channel' as const,
                  label: 'Channel Settings',
                  icon: (
                    <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="1.8" fill="none"/>
                      <line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="1.8" fill="none"/>
                      <line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="18" r="1.8" fill="none"/>
                    </svg>
                  ),
                },
              ]).map(nav => {
                const active = activeSection === nav.key
                return (
                  <button
                    key={nav.key}
                    onClick={() => setActiveSection(nav.key)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 10px', borderRadius: 8, border: 'none', background: active ? '#EFF6FF' : 'transparent', cursor: 'pointer', marginBottom: 4, textAlign: 'left' }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 7, background: active ? '#126bce' : 'transparent', color: active ? '#fff' : '#94A3B8', flexShrink: 0 }}>
                      {nav.icon}
                    </span>
                    <span style={{ font: active ? '600 13px/18px Inter, sans-serif' : '400 13px/18px Inter, sans-serif', color: active ? '#0F172A' : '#64748B' }}>{nav.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Right content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              {!isIVR ? (
                <>
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}>
                        Digital Display Style <span style={{ color: '#dc2626' }}>*</span>
                      </div>
                      <button
                        onClick={() => setShowPreview(true)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', padding: 0, whiteSpace: 'nowrap', color: '#126bce', cursor: 'pointer', font: '400 13px/18px Inter, sans-serif' }}
                      >
                        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/>
                        </svg>
                        Preview
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      {([
                        { v: 'Quick Reply', desc: 'Customer taps a button to answer' },
                        { v: 'List Picker', desc: 'Customer selects from a scrollable list' },
                      ] as { v: string; desc: string }[]).map(({ v, desc }) => {
                        const active = displayStyle === v
                        return (
                          <label key={v}
                            style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 12, borderRadius: 10, border: `1.5px solid ${active ? '#126bce' : '#E2E8F0'}`, background: active ? '#EFF6FF' : '#fff', cursor: 'pointer' }}
                            onClick={() => setDisplayStyle(v)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${active ? '#126bce' : '#CBD5E1'}`, background: active ? '#126bce' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                {active && <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff' }}/>}
                              </div>
                              <span style={{ font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}>{v}</span>
                            </div>
                            <p style={{ font: '400 12px/16px Inter, sans-serif', color: '#64748B', margin: 0, paddingLeft: 24 }}>{desc}</p>
                          </label>
                        )
                      })}
                    </div>
                    {displayStyle === 'List Picker' && (
                      <div style={{ marginTop: 12 }}>
                        <div style={{ font: '500 13px/18px Inter, sans-serif', color: '#0F172A', marginBottom: 6 }}>Menu Label</div>
                        <input
                          style={{ font: '400 13px/20px Inter, sans-serif', padding: '8px 10px', width: '100%', border: '1px solid #E2E8F0', borderRadius: 8, outline: 'none' }}
                          placeholder="Select"
                          value={menuLabel}
                          onChange={e => setMenuLabel(e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}>Fallback Text</span>
                      <span style={{ font: '400 12px/16px Inter, sans-serif', color: fallbackText.length > 900 ? '#f97316' : '#94A3B8' }}>{fallbackText.length}/1000</span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={fallbackText}
                      onChange={e => setFallbackText(e.target.value)}
                      style={{ width: '100%', font: '400 14px/20px Inter, sans-serif', padding: '12px 14px', border: '1px solid #E2E8F0', borderRadius: 10, outline: 'none', resize: 'vertical', color: '#0F172A' }}
                    />
                    <div style={{ font: '400 12px/16px Inter, sans-serif', color: '#64748B', marginTop: 6 }}>Fallback text shown when buttons can't render on the channel.</div>
                  </div>
                </>
              ) : (
                <>
                  <p style={{ font: '400 13px/20px Inter, sans-serif', color: '#64748B', margin: '0 0 20px' }}>
                    <span style={{ font: '600 13px/20px Inter, sans-serif', color: '#0F172A' }}>IVR Configuration –</span> Define fallback text for IVR survey
                  </p>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}>Fallback Text</span>
                      <span style={{ font: '400 12px/16px Inter, sans-serif', color: fallbackText.length > 900 ? '#f97316' : '#94A3B8' }}>{fallbackText.length}/1000</span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={fallbackText}
                      onChange={e => setFallbackText(e.target.value)}
                      style={{ width: '100%', font: '400 14px/20px Inter, sans-serif', padding: '12px 14px', border: '1px solid #E2E8F0', borderRadius: 10, outline: 'none', resize: 'vertical', color: '#0F172A' }}
                    />
                    <div style={{ font: '400 12px/16px Inter, sans-serif', color: '#64748B', marginTop: 6 }}>Fallback text played when this question can't be delivered as configured.</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px', borderTop: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
            <button onClick={onClose} style={{ padding: '8px 18px', border: '1px solid #E2E8F0', background: '#fff', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}>Cancel</button>
            <button onClick={handleSave} style={{ padding: '8px 18px', background: '#126bce', border: 'none', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#fff' }}>Save Changes</button>
          </div>
        </div>
      </div>

      {showPreview && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.40)' }}
          onClick={() => setShowPreview(false)}
        >
          <div
            style={{ background: '#fff', borderRadius: 16, padding: '28px 28px 24px', width: 380, boxShadow: '0px 12px 24px rgba(0,0,0,0.12)' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <div style={{ font: '600 15px/20px Inter, sans-serif', color: '#0F172A' }}>
                  {displayStyle === 'Quick Reply' ? 'Quick Reply' : 'List Picker'} Preview
                </div>
                <div style={{ font: '400 12px/16px Inter, sans-serif', color: '#64748B', marginTop: 2 }}>How customers will see this question</div>
              </div>
              <button onClick={() => setShowPreview(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4 }}>
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
                </svg>
              </button>
            </div>
            <div style={{ background: '#f5f7f9', borderRadius: 12, padding: '16px 14px', border: '1px solid rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#126bce', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="white"><circle cx="8" cy="6" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" fill="white"/></svg>
                </div>
                <div style={{ background: '#fff', borderRadius: '4px 12px 12px 12px', padding: '10px 12px', font: '400 13px/18px Inter, sans-serif', color: '#0F172A', boxShadow: '0 1px 2px rgba(0,0,0,0.06)', maxWidth: 260 }}>
                  {questionText}
                </div>
              </div>
              {displayStyle === 'Quick Reply' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingLeft: 36 }}>
                  {(def.type === 'nps' ? Array.from({ length: 11 }, (_, i) => String(i)) : def.type === 'yesno' ? ['Yes', 'No'] : ['1', '2', '3', '4', '5']).map(n => (
                    <div key={n} style={{ background: '#fff', border: '1px solid #126bce', borderRadius: 20, padding: '6px 14px', font: '500 13px/18px Inter, sans-serif', color: '#126bce', cursor: 'pointer' }}>{n}</div>
                  ))}
                </div>
              ) : (
                <div style={{ paddingLeft: 36 }}>
                  <div style={{ background: '#fff', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)' }}>
                    {menuLabel && (
                      <div style={{ padding: '8px 14px', font: '500 11px/16px Inter, sans-serif', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid rgba(0,0,0,0.06)', background: '#f5f7f9' }}>
                        {menuLabel}
                      </div>
                    )}
                    {(def.type === 'nps' ? Array.from({ length: 11 }, (_, i) => String(i)) : def.type === 'yesno' ? ['Yes', 'No'] : ['1 — Poor', '2 — Fair', '3 — Good', '4 — Very Good', '5 — Excellent']).map((r, i, arr) => (
                      <div key={r} style={{ padding: '10px 14px', font: '400 13px/18px Inter, sans-serif', color: '#0F172A', borderBottom: i < arr.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none', cursor: 'pointer' }}>{r}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div style={{ marginTop: 16, font: '400 12px/16px Inter, sans-serif', color: '#64748B', textAlign: 'center' }}>
              Click outside or press × to close
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  )
}

// ── AiQuestionSettingsModal ─────────────────────────────────────────────────────

function AiQuestionSettingsModal({
  item,
  onClose,
  onSave,
}: {
  item: AiQuestionInstance
  onClose: () => void
  onSave: (updated: Partial<AiQuestionInstance>) => void
}) {
  const meta = AI_METRIC_META[item.metric]
  const [scale, setScale] = useState(item.scale)

  const handleSave = () => {
    onSave({ scale })
    onClose()
  }

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 950, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.48)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        style={{ background: '#fff', width: '100%', maxWidth: 900, margin: 32, borderRadius: 16, boxShadow: '0 20px 48px rgba(0,0,0,0.18)', maxHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
          <h2 style={{ font: '600 17px/22px Inter, sans-serif', color: '#0F172A', margin: 0 }}>Question Settings</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4, borderRadius: 6 }}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', minHeight: 460 }}>

          {/* Left nav */}
          <div style={{ width: 190, flexShrink: 0, borderRight: '1px solid rgba(0,0,0,0.08)', padding: 12, overflowY: 'auto', background: '#F8FAFC' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 10px', borderRadius: 8, background: '#EFF6FF', marginBottom: 4 }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 7, background: '#126bce', color: '#fff', flexShrink: 0 }}>
                <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="1.8" fill="none"/>
                  <line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="1.8" fill="none"/>
                  <line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="18" r="1.8" fill="none"/>
                </svg>
              </span>
              <span style={{ font: '600 13px/18px Inter, sans-serif', color: '#0F172A' }}>Channel Settings</span>
            </div>
          </div>

          {/* Right content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
            <p className="text-sm text-[#0F172A]" style={{ marginBottom: 20 }}>
              <span className="font-medium">{meta.title} –</span>{' '}
              <span className="text-[#64748B]">Configure how this question is scored and delivered.</span>
            </p>
            <div>
              <div className="text-sm font-medium text-[#0F172A] mb-2">Scale</div>
              <select
                value={scale}
                onChange={e => setScale(e.target.value)}
                className="text-sm border border-[#E2E8F0] rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-[#126bce] cursor-pointer"
              >
                {SCALE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px', borderTop: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
          <button onClick={onClose} style={{ padding: '8px 18px', border: '1px solid #E2E8F0', background: '#fff', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#0F172A' }}>Cancel</button>
          <button onClick={handleSave} style={{ padding: '8px 18px', background: '#126bce', border: 'none', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#fff' }}>Save Changes</button>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ── ChannelQuestionMode ────────────────────────────────────────────────────────

function ChannelQuestionMode({
  label,
  mode,
  onModeChange,
  selected,
  onSelectedChange,
  aiQuestions,
  onAiQuestionsChange,
}: {
  label: string
  mode: 'ai' | 'standard'
  onModeChange: (m: 'ai' | 'standard') => void
  selected: QuestionItem[]
  onSelectedChange: (items: QuestionItem[]) => void
  aiQuestions: AiQuestionInstance[]
  onAiQuestionsChange: (items: AiQuestionInstance[]) => void
}) {
  const [wizardOpen, setWizardOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<QuestionItem | null>(null)
  const [editingSettingsItem, setEditingSettingsItem] = useState<QuestionItem | null>(null)
  const [addMenuOpen, setAddMenuOpen] = useState(false)
  const [editingAiQuestion, setEditingAiQuestion] = useState<AiQuestionInstance | null>(null)
  const addMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!addMenuOpen) return
    function onDocClick(e: MouseEvent) {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) setAddMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [addMenuOpen])

  const handleModeClick = (opt: 'ai' | 'standard') => {
    if (opt === 'standard') {
      setWizardOpen(true)
    } else {
      onModeChange('ai')
      if (aiQuestions.length === 0) onAiQuestionsChange(defaultAiQuestions())
    }
  }

  const addAiQuestion = (metric: AiMetricKey) => {
    onAiQuestionsChange([...aiQuestions, { id: `ai-${metric}-${aiQuestions.length}-${Math.random().toString(36).slice(2, 8)}`, metric, scale: '1-5' }])
    setAddMenuOpen(false)
  }

  const removeAiQuestion = (id: string) => {
    onAiQuestionsChange(aiQuestions.filter(q => q.id !== id))
  }

  const updateAiQuestionScale = (id: string, scale: string) => {
    onAiQuestionsChange(aiQuestions.map(q => q.id === id ? { ...q, scale } : q))
  }

  const handleWizardSave = (questions: QuestionItem[]) => {
    onSelectedChange(questions)
    onModeChange('standard')
    setWizardOpen(false)
  }

  const handleWizardCancel = () => {
    setWizardOpen(false)
    if (mode !== 'standard') onModeChange('ai')
  }

  return (
    <>
      {wizardOpen && (
        <QuestionWizard
          channelLabel={label}
          initialSelected={selected}
          onSave={handleWizardSave}
          onCancel={handleWizardCancel}
        />
      )}
      {editingItem && (() => {
        const def = findQuestionDef(editingItem.id)
        if (!def) return null
        return (
          <QuestionConfigModal
            item={editingItem}
            def={def}
            onClose={() => setEditingItem(null)}
            onSave={updated => {
              onSelectedChange(selected.map(q => q.id === editingItem.id ? { ...q, ...updated } : q))
            }}
          />
        )
      })()}
      {editingSettingsItem && (() => {
        const def = findQuestionDef(editingSettingsItem.id)
        if (!def) return null
        return (
          <QuestionSettingsModal
            item={editingSettingsItem}
            def={def}
            channelLabel={label}
            onClose={() => setEditingSettingsItem(null)}
            onSave={updated => {
              onSelectedChange(selected.map(q => q.id === editingSettingsItem.id ? { ...q, ...updated } : q))
            }}
          />
        )
      })()}
      {editingAiQuestion && (
        <AiQuestionSettingsModal
          item={editingAiQuestion}
          onClose={() => setEditingAiQuestion(null)}
          onSave={updated => {
            onAiQuestionsChange(aiQuestions.map(q => q.id === editingAiQuestion.id ? { ...q, ...updated } : q))
          }}
        />
      )}
      <div>
        <div className="text-sm font-medium text-[#0F172A] mb-3">
          Select Question Mode <span className="text-[#dc2626]">*</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {([
            { opt: 'ai',       title: 'AI Generated Questions', desc: 'Questions adapt to each interaction. The AI writes the most relevant questions for every customer' },
            { opt: 'standard', title: 'Static Questions',        desc: 'Every customer answers the same fixed set of questions you build below' },
          ] as { opt: 'ai' | 'standard'; title: string; desc: string }[]).map(({ opt, title, desc }) => {
            const active = mode === opt
            return (
              <label key={opt}
                className={cn('flex flex-col gap-2 p-3 rounded-lg border cursor-pointer transition-colors', active ? 'border-[#126bce] bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]')}
                onClick={() => handleModeClick(opt)}
              >
                <div className="flex items-center gap-2">
                  <div className={cn('flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center', active ? 'border-[#126bce]' : 'border-[#CBD5E1]')}>
                    {active && <div className="w-2 h-2 rounded-full bg-[#126bce]"/>}
                  </div>
                  <span className="text-sm font-medium text-[#0F172A]">{title}</span>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed pl-6">{desc}</p>
                {opt === 'standard' && active && selected.length === 0 && (
                  <p className="text-xs text-[#dc2626] pl-6">No questions configured yet — click to add.</p>
                )}
              </label>
            )
          })}
        </div>

        {mode === 'ai' && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#E2E8F0]">
              <span className="text-sm font-semibold text-[#0F172A]">Questions</span>
              <span className="text-[11px] font-medium text-[#94A3B8] uppercase tracking-wide">
                {aiQuestions.length} question{aiQuestions.length !== 1 ? 's' : ''} per survey
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {aiQuestions.map(q => {
                const meta = AI_METRIC_META[q.metric]
                return (
                  <div key={q.id} className="rounded-lg border border-[#E2E8F0] bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded" style={{ background: meta.typeBadgeBg, color: '#fff' }}>
                          {meta.typeBadge}
                        </span>
                        <span className="text-sm font-semibold text-[#0F172A]">{meta.title}</span>
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#CCFBF1] text-[#0F766E]">{meta.metricBadge}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {meta.isScale && (
                          <button
                            onClick={() => setEditingAiQuestion(q)}
                            title="Settings"
                            className="flex items-center justify-center w-8 h-8 rounded-md border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC] transition-colors"
                          >
                            <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="3"/>
                              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={() => removeAiQuestion(q.id)}
                          title="Remove"
                          className="flex items-center justify-center w-8 h-8 rounded-md border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#dc2626] transition-colors"
                        >
                          <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                            <path d="M10 11v6M14 11v6"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1.5">{meta.description}</p>
                    {meta.isScale && (
                      <div className="flex items-center gap-2 mt-3">
                        <span className="text-xs font-medium text-[#64748B]">Scale</span>
                        <select
                          value={q.scale}
                          onChange={e => updateAiQuestionScale(q.id, e.target.value)}
                          className="text-sm border border-[#E2E8F0] rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:border-[#126bce] cursor-pointer"
                        >
                          {SCALE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="relative mt-3 w-fit" ref={addMenuRef}>
              <button
                onClick={() => setAddMenuOpen(o => !o)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#126bce] hover:underline bg-transparent border-none cursor-pointer p-0"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Add question
              </button>
              {addMenuOpen && (
                <div className="absolute left-0 top-full mt-1 z-20 min-w-[220px] bg-white rounded-lg shadow-lg border border-[#E2E8F0] py-1">
                  {AI_ADD_MENU.map(item => (
                    <button
                      key={item.metric}
                      onClick={() => addAiQuestion(item.metric)}
                      className="w-full text-left px-3 py-2 text-sm text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {mode === 'standard' && selected.length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            {selected.map(item => {
              const def = QUESTION_BANK.find(x => x.id === item.id) || AI_GENERATED_DEFS.find(x => x.id === item.id)
              if (!def) return null
              const tm = Q_TYPE_META[def.type] || Q_TYPE_META.text
              return (
                <div key={item.id} className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-3">
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="#94A3B8" className="flex-shrink-0 mt-1">
                    <circle cx="5" cy="3.5" r="1.3"/><circle cx="5" cy="8" r="1.3"/><circle cx="5" cy="12.5" r="1.3"/>
                    <circle cx="11" cy="3.5" r="1.3"/><circle cx="11" cy="8" r="1.3"/><circle cx="11" cy="12.5" r="1.3"/>
                  </svg>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2.5">
                      <span className="text-sm text-[#0F172A]">{item.editedText || def.text}</span>
                      <button
                        onClick={() => setEditingSettingsItem(item)}
                        title="Settings"
                        className="flex items-center justify-center w-[26px] h-[26px] rounded-md text-[#64748B] hover:bg-[#F1F5F9] transition-colors flex-shrink-0"
                      >
                        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="3"/>
                          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                        </svg>
                      </button>
                    </div>
                    <div className="mt-2">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ color: tm.color, background: tm.bg }}>{tm.label}</span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-end gap-3.5">
                      <button
                        onClick={() => setEditingItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors flex-shrink-0"
                      >
                        <svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                        </svg>
                        Edit
                      </button>
                      <button
                        onClick={() => onSelectedChange(selected.filter(q => q.id !== item.id))}
                        className="text-xs text-[#64748B] hover:text-[#dc2626] transition-colors"
                      >Remove</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}

// ── Segmented control ─────────────────────────────────────────────────────────

function Segmented({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: 'flex', borderRadius: 8, border: '1px solid #E2E8F0', overflow: 'hidden', width: 'fit-content' }}>
      {options.map(opt => {
        const active = value === opt
        return (
          <button key={opt}
            style={{ padding: '8px 18px', border: 'none', cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', background: active ? '#126bce' : '#fff', color: active ? '#fff' : '#64748B', transition: 'background 0.15s, color 0.15s', borderRight: opt !== options[options.length - 1] ? '1px solid #E2E8F0' : 'none' }}
            onClick={() => onChange(opt)}>
            {opt}
          </button>
        )
      })}
    </div>
  )
}

// ── LinkedCampaignsTable ──────────────────────────────────────────────────────

function LinkedCampaignsTable({ linkedIds }: { linkedIds: (string | number)[] }) {
  // Since we don't have window.CAMPAIGNS in TS, render a placeholder
  if (linkedIds.length === 0) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: '#64748B', font: '400 14px/20px Inter, sans-serif', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
        No programs are linked to this template yet.
      </div>
    )
  }
  return (
    <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', padding: '8px 16px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
        <span style={{ font: '500 11px/16px Inter, sans-serif', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Program</span>
        <span style={{ font: '500 11px/16px Inter, sans-serif', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Status</span>
      </div>
      {linkedIds.map((id, i) => (
        <div key={String(id)} style={{ display: 'grid', gridTemplateColumns: '1fr 140px', alignItems: 'center', padding: '12px 16px', borderBottom: i < linkedIds.length - 1 ? '1px solid #E2E8F0' : 'none', background: '#fff' }}>
          <div style={{ font: '500 14px/20px Inter, sans-serif', color: '#0F172A' }}>Program {String(id)}</div>
          <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 10px', borderRadius: 999, background: '#DCFCE7', color: '#166534', font: '500 12px/16px Inter, sans-serif' }}>Active</span>
        </div>
      ))}
    </div>
  )
}

// ── CreateSurveyDesign ────────────────────────────────────────────────────────

function CreateSurveyDesign({
  onCancel,
  onSave,
  initial,
}: {
  onCancel: () => void
  onSave: (d: SurveyDesign) => void
  initial?: SurveyDesign
}) {
  const [d, setD] = useState<SurveyDesign>(initial ?? DEFAULT_DESIGN)
  const set = <K extends keyof SurveyDesign>(k: K, v: SurveyDesign[K]) =>
    setD(prev => ({ ...prev, [k]: v }))

  const isEdit = !!initial
  const [activeStep, setActiveStep] = useState(0)
  const [visitedSteps, setVisitedSteps] = useState<Set<number>>(new Set())
  const [saving, setSaving] = useState(false)
  const [savedAsDraft, setSavedAsDraft] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [showQuestionSettings, setShowQuestionSettings] = useState(false)
  const [settingsSection, setSettingsSection] = useState<'channel'>('channel')

  function handleSaveTemplate(asDraft = false) {
    setSavedAsDraft(asDraft)
    setSaving(true)
    setTimeout(() => { onSave({ ...d, status: asDraft ? 'draft' : 'active' }) }, 2500)
  }

  const [linkedIds] = useState<(string | number)[]>([1, 2, 7, 10, 5])

  const STEPS = [
    { n: 0, label: 'Identity',         done: !!d.name },
    { n: 1, label: 'Survey Content',   done: !!d.defaultScaleQuestion },
    { n: 2, label: 'Linked Programs', done: linkedIds.length > 0 },
    { n: 3, label: 'Summary & Review', done: false },
  ]

  function stepState(s: typeof STEPS[number]): 'active' | 'done' | 'error' | 'default' {
    if (s.n === activeStep) return 'active'
    if (visitedSteps.has(s.n) && s.done) return 'done'
    if (visitedSteps.has(s.n) && !s.done) return 'error'
    return 'default'
  }

  function goNext() {
    setVisitedSteps(prev => new Set([...prev, activeStep]))
    setActiveStep(prev => Math.min(prev + 1, 4))
  }

  function goBack() {
    setActiveStep(prev => Math.max(prev - 1, 0))
  }

  const canSave = !!d.name

  // Step node colors
  const nodeStyle = (st: string): React.CSSProperties => {
    if (st === 'active') return { background: '#126bce', color: '#fff', border: '2px solid #126bce' }
    if (st === 'done')   return { background: '#126bce', color: '#fff', border: '2px solid #126bce' }
    if (st === 'error')  return { background: '#fff', color: '#dc2626', border: '2px solid #dc2626' }
    return { background: '#fff', color: '#94A3B8', border: '2px solid #CBD5E1' }
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 px-8 pt-4 text-xs text-[#64748B] flex-shrink-0">
        <button className="hover:text-[#0F172A] transition-colors" onClick={onCancel}>Surveys</button>
        <span className="text-[#CBD5E1]">/</span>
        <span className="text-[#0F172A] font-medium">{isEdit ? d.name : 'New Survey'}</span>
      </div>

      {/* Page header */}
      <div className="flex items-center gap-3 px-8 pt-3 pb-4 flex-shrink-0">
        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
          {isEdit ? d.name : 'New Survey'}
        </h1>
        <span className={cn(
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
          d.channel === 'IVR'
            ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
            : 'bg-[#EFF6FF] text-[#126bce] border-[#BFDBFE]'
        )}>
          {d.channel === 'IVR' ? (
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M5.2 2.6A6 6 0 0 1 14 8a6 6 0 0 1-2.1 4.6M3 5a5 5 0 0 0 0 6M6.5 6.2a2.5 2.5 0 0 1 0 3.6"/>
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <rect x="1" y="3" width="14" height="9" rx="1.5"/><path d="M5 14h6M8 12v2"/>
            </svg>
          )}
          {d.channel === 'IVR' ? 'IVR' : 'Digital'}
        </span>
      </div>

      {/* Wizard step bar */}
      <div className="px-8 pb-4 flex-shrink-0 border-b border-[#E2E8F0]">
        <div className="flex items-center">
          {STEPS.map((s, i) => {
            const st = stepState(s)
            const prevDone = i > 0 && stepState(STEPS[i - 1]) === 'done'
            return (
              <div key={s.n} className="flex items-center">
                {i > 0 && (
                  <div className={cn('h-px w-8 mx-2', prevDone ? 'bg-[#126bce]' : 'bg-[#E2E8F0]')}/>
                )}
                <button
                  className="flex items-center gap-2 cursor-pointer"
                  onClick={() => setActiveStep(s.n)}
                >
                  <div
                    className="flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold flex-shrink-0 transition-all"
                    style={nodeStyle(st)}
                  >
                    {st === 'done' ? (
                      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="2 6 5 9.5 10 2.5"/>
                      </svg>
                    ) : s.n + 1}
                  </div>
                  <span className={cn('text-sm font-medium whitespace-nowrap', st === 'active' ? 'text-[#126bce]' : 'text-[#64748B]')}>
                    {s.label}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Wizard body */}
      <div className="flex-1 overflow-y-auto px-8 py-6">

        {/* Step 0: Identity */}
        {activeStep === 0 && (() => {
          const showErr = visitedSteps.has(0)
          const nameErr = showErr && !d.name
          return (
            <div className="max-w-2xl">
              <div className="mb-6">
                <h2 className="text-base font-semibold text-[#0F172A] mb-1">Identity</h2>
                <p className="text-sm text-[#64748B]">Name this template so your team knows when to use it.</p>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1">
                    Template Name<span className="text-[#dc2626] ml-0.5">*</span>
                    <span className="float-right text-xs text-[#94A3B8] font-normal">{(d.name || '').length}/50</span>
                  </label>
                  <input
                    className={cn('w-full px-3 py-2 text-sm border rounded-lg bg-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-1', nameErr ? 'border-[#dc2626] focus:ring-[#dc2626]' : 'border-[#E2E8F0] focus:border-[#126bce] focus:ring-[#126bce]')}
                    placeholder="e.g. Post-Chat CSAT"
                    maxLength={50}
                    value={d.name}
                    onChange={e => set('name', e.target.value)}
                  />
                  {nameErr && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-[#dc2626]">
                      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <circle cx="8" cy="8" r="6"/><line x1="8" y1="5" x2="8" y2="8.5"/><circle cx="8" cy="11" r=".6" fill="currentColor"/>
                      </svg>
                      Template name is required
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1">
                    Description
                    <span className="float-right text-xs text-[#94A3B8] font-normal">{(d.description || '').length}/200</span>
                  </label>
                  <textarea
                    className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#126bce] focus:ring-1 focus:ring-[#126bce] resize-none"
                    rows={3}
                    maxLength={200}
                    placeholder="What this template is for and which programs should use it."
                    value={d.description}
                    onChange={e => set('description', e.target.value)}
                  />
                  <div className="mt-1 text-xs text-[#94A3B8]">Help your team understand when to apply this template.</div>
                </div>
              </div>
            </div>
          )
        })()}

        {/* Step 1: Survey Content */}
        {activeStep === 1 && (() => {
          return (
            <div className="max-w-2xl space-y-6">

              {/* Survey Introduction card */}
              <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="px-6 py-5 bg-white space-y-5">

                  {/* Mode selection — 3 horizontal cards */}
                  <div>
                    <div className="text-sm font-medium text-[#0F172A] mb-3">
                      Select Survey Introduction Mode <span className="text-[#dc2626]">*</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {([
                        { v: 'with-optout',    label: 'Invitation with Opt Out',    desc: 'The customer sees your invitation message & can choose to start the survey or decline it.' },
                        { v: 'without-optout', label: 'Invitation without Opt Out', desc: 'The customer sees your invitation message but cannot skip it. They must tap Start to proceed.' },
                        { v: 'none',           label: 'None',                       desc: 'The survey starts immediately with the first question. No greeting is shown.' },
                      ] as { v: 'with-optout' | 'without-optout' | 'none'; label: string; desc: string }[]).map(opt => {
                        const active = d.welcomeMode === opt.v
                        return (
                          <label key={opt.v}
                            className={cn('flex flex-col gap-2 p-3 rounded-lg border cursor-pointer transition-colors', active ? 'border-[#126bce] bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]')}>
                            <input type="radio" name="welcomeMode" value={opt.v} checked={active}
                              onChange={() => set('welcomeMode', opt.v)} className="sr-only"/>
                            <div className="flex items-center gap-2">
                              <div className={cn('flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center', active ? 'border-[#126bce]' : 'border-[#CBD5E1]')}>
                                {active && <div className="w-2 h-2 rounded-full bg-[#126bce]"/>}
                              </div>
                              <span className="text-sm font-medium text-[#0F172A]">{opt.label}</span>
                            </div>
                            <p className="text-xs text-[#64748B] leading-relaxed pl-6">{opt.desc}</p>
                          </label>
                        )
                      })}
                    </div>
                  </div>

                  {/* Introduction message */}
                  {d.welcomeMode !== 'none' && (
                    <div className="border border-[#E2E8F0] rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[#0F172A]">Introduction Message</span>
                        <span className={cn('text-xs', (d.welcomeMessage || '').length > 220 ? 'text-[#f97316]' : 'text-[#94A3B8]')}>
                          {(d.welcomeMessage || '').length}/240
                        </span>
                      </div>
                      <textarea
                        className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#126bce] focus:ring-1 focus:ring-[#126bce] resize-y min-h-[72px]"
                        rows={3}
                        maxLength={240}
                        placeholder={`"{{First Name}}", we'd love to hear about your experience today. Just two minutes of your time.`}
                        value={d.welcomeMessage}
                        onChange={e => set('welcomeMessage', e.target.value)}
                      />
                      <p className="text-xs text-[#64748B]">This is the first thing the customer reads before the survey starts.</p>
                    </div>
                  )}

                </div>
              </div>

              {/* Question Configuration card */}
              <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="px-6 py-4 bg-white border-b border-[#E2E8F0]">
                  <h2 className="text-sm font-semibold text-[#0F172A]">Question Configuration</h2>
                </div>
                <div className="px-6 py-5 bg-white space-y-4">
                  {d.channel === 'Digital' && (
                    <ChannelQuestionMode
                      label="Digital Chat"
                      mode={d.questionModeDigital}
                      onModeChange={v => set('questionModeDigital', v)}
                      selected={d.standardQuestionsDigital}
                      onSelectedChange={v => set('standardQuestionsDigital', v)}
                      aiQuestions={d.aiQuestionsDigital}
                      onAiQuestionsChange={v => set('aiQuestionsDigital', v)}
                    />
                  )}
                  {d.channel === 'IVR' && (
                    <ChannelQuestionMode
                      label="IVR"
                      mode={d.questionModeIVR}
                      onModeChange={v => set('questionModeIVR', v)}
                      selected={d.standardQuestionsIVR}
                      onSelectedChange={v => set('standardQuestionsIVR', v)}
                      aiQuestions={d.aiQuestionsIVR}
                      onAiQuestionsChange={v => set('aiQuestionsIVR', v)}
                    />
                  )}
                </div>
              </div>

              {/* Rating Format — Digital + AI Generated only */}
              {d.channel === 'Digital' && d.questionModeDigital === 'ai' && (
                <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="px-6 py-5 bg-white flex items-center justify-between gap-4">
                    <p className="text-sm text-[#0F172A]">
                      <span className="font-medium">Question Settings –</span>{' '}
                      <span className="text-[#64748B]">Configure settings for AI-generated questions.</span>
                    </p>
                    <button
                      onClick={() => setShowQuestionSettings(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border-none bg-[#126bce] text-xs font-semibold text-white hover:bg-[#0f5ab8] transition-colors flex-shrink-0"
                    >
                      <svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3"/>
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                      </svg>
                      Settings
                    </button>
                  </div>

                  {/* Question Settings modal */}
                  {showQuestionSettings && createPortal(
                    <div
                      style={{ position: 'fixed', inset: 0, zIndex: 950, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.48)' }}
                      onClick={e => { if (e.target === e.currentTarget) setShowQuestionSettings(false) }}
                    >
                      <div
                        style={{ background: '#fff', width: '100%', maxWidth: 900, margin: 32, borderRadius: 16, boxShadow: '0 20px 48px rgba(0,0,0,0.18)', maxHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                        onClick={e => e.stopPropagation()}
                      >
                        {/* Header */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
                          <h2 style={{ font: '600 17px/22px Inter, sans-serif', color: '#0F172A', margin: 0 }}>Question Settings</h2>
                          <button onClick={() => setShowQuestionSettings(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4, borderRadius: 6 }}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                              <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
                            </svg>
                          </button>
                        </div>

                        {/* Body */}
                        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', minHeight: 460 }}>

                          {/* Left nav */}
                          <div style={{ width: 190, flexShrink: 0, borderRight: '1px solid rgba(0,0,0,0.08)', padding: 12, overflowY: 'auto', background: '#F8FAFC' }}>
                            {([
                              {
                                key: 'channel' as const,
                                label: 'Channel Settings',
                                icon: (
                                  <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="1.8" fill="none"/>
                                    <line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="1.8" fill="none"/>
                                    <line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="18" r="1.8" fill="none"/>
                                  </svg>
                                ),
                              },
                            ]).map(nav => {
                              const active = settingsSection === nav.key
                              return (
                                <button
                                  key={nav.key}
                                  onClick={() => setSettingsSection(nav.key)}
                                  style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 10px', borderRadius: 8, border: 'none', background: active ? '#EFF6FF' : 'transparent', cursor: 'pointer', marginBottom: 4, textAlign: 'left' }}
                                >
                                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 7, background: active ? '#126bce' : 'transparent', color: active ? '#fff' : '#94A3B8', flexShrink: 0 }}>
                                    {nav.icon}
                                  </span>
                                  <span style={{ font: active ? '600 13px/18px Inter, sans-serif' : '400 13px/18px Inter, sans-serif', color: active ? '#0F172A' : '#64748B' }}>{nav.label}</span>
                                </button>
                              )
                            })}
                          </div>

                          {/* Right content */}
                          <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
                              <div>
                                <div className="flex items-center justify-between mb-3">
                                  <label className="text-sm font-medium text-[#0F172A]">
                                    Digital Display Style <span className="text-[#dc2626]">*</span>
                                  </label>
                                  <button
                                    className="flex items-center gap-1.5 text-xs text-[#126bce] hover:underline"
                                    onClick={() => setShowPreview(true)}
                                  >
                                    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/>
                                    </svg>
                                    Preview
                                  </button>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  {([
                                    { v: 'Quick Reply', desc: 'Customer taps a button to answer' },
                                    { v: 'List Picker', desc: 'Customer selects from a scrollable list' },
                                  ] as { v: string; desc: string }[]).map(({ v, desc }) => {
                                    const active = d.displayStyle === v
                                    return (
                                      <label key={v}
                                        className={cn('flex flex-col gap-2 p-3 rounded-lg border cursor-pointer transition-colors', active ? 'border-[#126bce] bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]')}
                                        onClick={() => set('displayStyle', v)}
                                      >
                                        <div className="flex items-center gap-2">
                                          <div className={cn('flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center', active ? 'border-[#126bce]' : 'border-[#CBD5E1]')}>
                                            {active && <div className="w-2 h-2 rounded-full bg-[#126bce]"/>}
                                          </div>
                                          <span className="text-sm font-medium text-[#0F172A]">{v}</span>
                                        </div>
                                        <p className="text-xs text-[#64748B] leading-relaxed pl-6">{desc}</p>
                                      </label>
                                    )
                                  })}
                                </div>
                              </div>

                              {d.displayStyle === 'List Picker' && (
                                <div style={{ marginTop: 16 }}>
                                  <label className="block text-sm font-medium text-[#0F172A] mb-1">
                                    List Picker Label<span className="text-[#dc2626] ml-0.5">*</span>
                                  </label>
                                  <input
                                    className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#126bce] focus:ring-1 focus:ring-[#126bce]"
                                    maxLength={20}
                                    placeholder="Rate your experience"
                                    value={d.listPickerLabel}
                                    onChange={e => set('listPickerLabel', e.target.value)}
                                  />
                                  <div className="mt-1 text-xs text-[#94A3B8]">{(d.listPickerLabel || '').length}/20 characters</div>
                                </div>
                              )}
                          </div>
                        </div>

                        {/* Footer */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 24px', borderTop: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
                          <button
                            onClick={() => setShowQuestionSettings(false)}
                            style={{ padding: '8px 18px', background: '#126bce', border: 'none', borderRadius: 8, cursor: 'pointer', font: '500 13px/18px Inter, sans-serif', color: '#fff' }}
                          >Done</button>
                        </div>
                      </div>
                    </div>,
                    document.body
                  )}

                  {/* Preview modal */}
                  {showPreview && createPortal(
                      <div
                        style={{ position: 'fixed', inset: 0, zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.40)' }}
                        onClick={() => setShowPreview(false)}
                      >
                        <div
                          style={{ background: '#fff', borderRadius: 16, padding: '28px 28px 24px', width: 380, boxShadow: '0px 12px 24px rgba(0,0,0,0.12)' }}
                          onClick={e => e.stopPropagation()}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                            <div>
                              <div style={{ font: '600 15px/20px Inter, sans-serif', color: '#0F172A' }}>
                                {d.displayStyle === 'Quick Reply' ? 'Quick Reply' : 'List Picker'} Preview
                              </div>
                              <div style={{ font: '400 12px/16px Inter, sans-serif', color: '#64748B', marginTop: 2 }}>How customers will see the survey</div>
                            </div>
                            <button onClick={() => setShowPreview(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4 }}>
                              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                                <line x1="12" y1="4" x2="4" y2="12"/><line x1="4" y1="4" x2="12" y2="12"/>
                              </svg>
                            </button>
                          </div>
                          <div style={{ background: '#f5f7f9', borderRadius: 12, padding: '16px 14px', border: '1px solid rgba(0,0,0,0.08)' }}>
                            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#126bce', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <svg viewBox="0 0 16 16" width="14" height="14" fill="white"><circle cx="8" cy="6" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" fill="white"/></svg>
                              </div>
                              <div style={{ background: '#fff', borderRadius: '4px 12px 12px 12px', padding: '10px 12px', font: '400 13px/18px Inter, sans-serif', color: '#0F172A', boxShadow: '0 1px 2px rgba(0,0,0,0.06)', maxWidth: 260 }}>
                                {d.defaultScaleQuestion || 'On a scale of 1 to 5, how would you rate your experience today?'}
                              </div>
                            </div>
                            {d.displayStyle === 'Quick Reply' ? (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingLeft: 36 }}>
                                {['1', '2', '3', '4', '5'].map(n => (
                                  <div key={n} style={{ background: '#fff', border: '1px solid #126bce', borderRadius: 20, padding: '6px 14px', font: '500 13px/18px Inter, sans-serif', color: '#126bce', cursor: 'pointer' }}>{n}</div>
                                ))}
                              </div>
                            ) : (
                              <div style={{ paddingLeft: 36 }}>
                                <div style={{ background: '#fff', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)' }}>
                                  {d.listPickerLabel && (
                                    <div style={{ padding: '8px 14px', font: '500 11px/16px Inter, sans-serif', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid rgba(0,0,0,0.06)', background: '#f5f7f9' }}>
                                      {d.listPickerLabel}
                                    </div>
                                  )}
                                  {['1 — Poor', '2 — Fair', '3 — Good', '4 — Very Good', '5 — Excellent'].map((r, i, arr) => (
                                    <div key={r} style={{ padding: '10px 14px', font: '400 13px/18px Inter, sans-serif', color: '#0F172A', borderBottom: i < arr.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none', cursor: 'pointer' }}>{r}</div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          <div style={{ marginTop: 16, font: '400 12px/16px Inter, sans-serif', color: '#64748B', textAlign: 'center' }}>
                            Click outside or press × to close
                          </div>
                        </div>
                      </div>,
                      document.body
                    )}
                </div>
              )}
            </div>
          )
        })()}

        {/* Step 2: Linked Programs */}
        {activeStep === 2 && (
          <div className="max-w-2xl">
            <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <h2 className="text-sm font-semibold text-[#0F172A]">Linked Programs</h2>
                {isEdit && (
                  <p className="text-xs text-[#64748B] mt-0.5">Programs currently using this template. To link or unlink programs, edit the individual program.</p>
                )}
              </div>
              <div className="px-6 py-5 bg-white">
                {!isEdit ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
                    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                    </svg>
                    <p className="text-sm font-medium text-[#0F172A] mb-1">No programs linked yet</p>
                    <p className="text-xs text-[#64748B] max-w-sm">
                      Save this template first, then go to a Program and select this template to link it. Linked programs will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <LinkedCampaignsTable linkedIds={linkedIds} />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Summary & Review */}
        {activeStep === 3 && (() => {
          const missingRequired = !d.name

          const SRSection = ({ title, num, children, noEdit }: { title: string; num: number; children: React.ReactNode; noEdit?: boolean }) => (
            <div className="border border-[#E2E8F0] rounded-xl overflow-hidden mb-4">
              <div className="flex items-center gap-3 px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#126bce] text-white text-xs font-semibold flex-shrink-0">{num}</span>
                <span className="text-sm font-semibold text-[#0F172A] flex-1">{title}</span>
                {!noEdit && (
                  <button
                    className="flex items-center gap-1.5 text-xs text-[#126bce] hover:underline"
                    onClick={() => setActiveStep(num - 1)}
                  >
                    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="M11 2.5a2 2 0 0 1 2.8 2.8L5 14l-3.5.8.8-3.5z"/>
                    </svg>
                    Edit
                  </button>
                )}
              </div>
              <div className="px-5 py-4 bg-white">{children}</div>
            </div>
          )

          const SRRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
            <div className="flex gap-4 py-2 border-b border-[#F0F4F8] last:border-b-0 text-sm">
              <div className="w-44 flex-shrink-0 text-[#64748B] font-medium">{label}</div>
              <div className="flex-1 text-[#0F172A]">{children || <span className="text-[#94A3B8]">—</span>}</div>
            </div>
          )

          return (
            <div className="max-w-2xl">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-[#0F172A] mb-1">Summary &amp; Review</h2>
                <p className="text-sm text-[#64748B]">Review every setting before saving. Click Edit on any section to go back.</p>
              </div>

              {missingRequired && (
                <div className="flex items-center gap-3 px-4 py-3 bg-[#FFF0F0] border border-[#FECACA] rounded-lg mb-4 text-sm text-[#dc2626]">
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <circle cx="8" cy="8" r="6"/><line x1="8" y1="5" x2="8" y2="8.5"/><circle cx="8" cy="11" r=".6" fill="currentColor"/>
                  </svg>
                  Some required fields are incomplete. Return to the relevant steps to fill them in.
                </div>
              )}

              <SRSection title="Identity" num={1}>
                <SRRow label="Template Name">
                  {d.name || <span className="text-[#dc2626]">Required</span>}
                </SRRow>
                {d.description && <SRRow label="Description">{d.description}</SRRow>}
              </SRSection>

              <SRSection title="Survey Content" num={2}>
                <SRRow label="Survey Channel">{d.channel || 'Digital'}</SRRow>
                <SRRow label="Welcome Message">
                  {d.welcomeMode === 'with-optout'    ? 'Invitation with Opt Out' :
                   d.welcomeMode === 'without-optout' ? 'Invitation without Opt Out' : 'None'}
                </SRRow>
                {d.welcomeMode !== 'none' && d.welcomeMessage && (
                  <SRRow label="Invitation Text">
                    <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as React.CSSProperties}>{d.welcomeMessage}</span>
                  </SRRow>
                )}
                {d.channel === 'Digital' && d.questionModeDigital === 'ai' && (
                  <SRRow label="Display Style">{d.displayStyle || 'Quick Reply'}</SRRow>
                )}
                <SRRow label="Rating Question">
                  {d.defaultScaleQuestion || <span className="text-[#dc2626]">Required</span>}
                </SRRow>
                {d.defaultCommentQuestion && <SRRow label="Follow-up Question">{d.defaultCommentQuestion}</SRRow>}
              </SRSection>

              <SRSection title="Linked Programs" num={3} noEdit>
                <LinkedCampaignsTable linkedIds={linkedIds} />
              </SRSection>
            </div>
          )
        })()}

      </div>

      {/* Wizard footer */}
      <div className="flex items-center gap-3 px-8 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex-shrink-0">
        <button
          className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] px-4 py-2 hover:bg-[#F8FAFC] transition-colors"
          onClick={onCancel}
        >Cancel</button>
        <span className="flex-1"/>
        {activeStep < 3 ? (
          <>
            {activeStep > 0 && (
              <button
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] px-4 py-2 hover:bg-[#F8FAFC] transition-colors"
                onClick={goBack}
              >← Back</button>
            )}
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-[#126bce] text-white text-sm font-medium px-4 py-2 hover:bg-[#0f5ab8] transition-colors"
              onClick={goNext}
            >
              {activeStep === 2 ? 'Review →' : 'Next →'}
            </button>
          </>
        ) : (
          <>
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] px-4 py-2 hover:bg-[#F8FAFC] transition-colors"
              onClick={goBack}
            >← Back</button>
            {!isEdit && (
              <button
                className={cn('inline-flex items-center gap-2 rounded-lg border text-sm font-medium px-4 py-2 transition-colors', canSave ? 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]' : 'border-[#E2E8F0] bg-white text-[#94A3B8] cursor-not-allowed opacity-50')}
                disabled={!canSave}
                onClick={() => handleSaveTemplate(true)}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                </svg>
                Save as draft
              </button>
            )}
            <button
              className={cn('inline-flex items-center gap-2 rounded-lg text-sm font-medium px-4 py-2 transition-colors', canSave ? 'bg-[#126bce] text-white hover:bg-[#0f5ab8]' : 'bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed')}
              disabled={!canSave}
              onClick={() => handleSaveTemplate(false)}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 13 10 19 20 5"/>
              </svg>
              {isEdit ? 'Save changes' : 'Publish'}
            </button>
          </>
        )}
      </div>

      {/* Save success overlay */}
      {saving && createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.50)' }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '40px 48px', textAlign: 'center', boxShadow: '0 20px 48px rgba(0,0,0,0.18)', minWidth: 320 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 13 10 19 20 5"/>
              </svg>
            </div>
            <h2 style={{ font: '600 18px/24px Inter, sans-serif', color: '#0F172A', margin: '0 0 8px' }}>
              {savedAsDraft ? 'Saved as Draft' : 'Template Published!'}
            </h2>
            <p style={{ font: '400 14px/20px Inter, sans-serif', color: '#64748B', margin: 0 }}>
              {savedAsDraft
                ? `"${d.name}" was saved as a draft. Publish it when it's ready.`
                : `"${d.name}" is now active and ready to use in programs.`}
            </p>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

// ── SurveyTemplatesPage — main export ─────────────────────────────────────────

export function SurveyTemplatesPage() {
  const [view, setView] = useState<ViewMode>('list')
  const [openDesign, setOpenDesign] = useState<SurveyDesign | null>(null)
  const [editDesign, setEditDesign] = useState<SurveyDesign | null>(null)
  const [newDesigns, setNewDesigns] = useState<SurveyDesign[]>([])
  const [createChannel, setCreateChannel] = useState<'Digital' | 'IVR'>('Digital')

  const handleCreate = (channel: string) => {
    setCreateChannel(channel as 'Digital' | 'IVR')
    setEditDesign(null)
    setView('create')
  }

  const handleOpen = (d: SurveyDesign) => {
    setOpenDesign(d)
    setView('detail')
  }

  const handleEdit = (d: SurveyDesign) => {
    setEditDesign(d)
    setView('edit')
  }

  const handleSave = (d: SurveyDesign) => {
    const saved: SurveyDesign = {
      ...d,
      id: d.id || `design-${Date.now()}`,
      updated: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: d.status ?? 'active',
      isNew: true,
      channel: createChannel,
    }
    setNewDesigns(prev => {
      const existing = prev.findIndex(x => x.id === saved.id)
      if (existing >= 0) {
        const next = [...prev]
        next[existing] = saved
        return next
      }
      return [saved, ...prev]
    })
    setView('list')
  }

  const handleCancel = () => {
    setView('list')
  }

  return (
    <div className="h-full overflow-auto bg-[#F3F5F6] p-6">
      {view === 'list' && (
        <SurveyDesignsGrid
          onCreate={handleCreate}
          onOpen={handleOpen}
          onEdit={handleEdit}
          newDesigns={newDesigns}
        />
      )}
      {view === 'detail' && openDesign && (
        <SurveyTemplateDetail
          design={openDesign}
          onBack={() => setView('list')}
          onEdit={handleEdit}
        />
      )}
      {(view === 'create' || view === 'edit') && (
        <CreateSurveyDesign
          onCancel={handleCancel}
          onSave={handleSave}
          initial={view === 'edit' ? (editDesign ?? undefined) : { ...DEFAULT_DESIGN, channel: createChannel }}
        />
      )}
    </div>
  )
}
