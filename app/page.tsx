'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { VscGitPullRequest, VscShield, VscCode, VscCheck, VscClose, VscSearch, VscChevronDown, VscChevronRight, VscGitMerge, VscWarning, VscInfo, VscSymbolFile, VscDashboard, VscChecklist, VscEye, VscTrash } from 'react-icons/vsc'
import { HiOutlineDocumentText, HiOutlineBolt, HiOutlineStar, HiOutlineBeaker, HiOutlinePaintBrush, HiOutlineClipboardDocumentCheck, HiOutlineClock, HiOutlineArrowPath, HiOutlineChartBar } from 'react-icons/hi2'
import { TbLoader2 } from 'react-icons/tb'

// ─── Constants ────────────────────────────────────────────────────────────────

const CODE_REVIEW_MANAGER_ID = '699edb8cae279cd06dac70d4'
const GITHUB_FEEDBACK_AGENT_ID = '699edb8cf5ca70d2d2ecdfc0'

const THEME_VARS = {
  '--background': '222 47% 6%',
  '--foreground': '210 40% 96%',
  '--card': '220 30% 10%',
  '--card-foreground': '210 40% 96%',
  '--primary': '210 100% 56%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '220 20% 16%',
  '--secondary-foreground': '210 40% 96%',
  '--muted': '220 15% 18%',
  '--muted-foreground': '215 20% 55%',
  '--accent': '220 20% 16%',
  '--accent-foreground': '210 40% 96%',
  '--destructive': '0 72% 51%',
  '--destructive-foreground': '0 0% 100%',
  '--border': '220 15% 18%',
  '--input': '220 15% 18%',
  '--ring': '210 100% 56%',
} as React.CSSProperties

// ─── Types ────────────────────────────────────────────────────────────────────

interface ReviewIssue {
  category: string
  severity: string
  description: string
  file: string
  fix: string
}

interface CodeReviewResult {
  pr_url: string
  overall_score: number
  merge_recommendation: string
  confidence_score: number
  total_issues: number
  critical_issues: number
  high_issues: number
  medium_issues: number
  low_issues: number
  security_summary: string
  performance_summary: string
  style_summary: string
  best_practices_summary: string
  test_coverage_summary: string
  documentation_summary: string
  executive_summary: string
  top_priority_fixes: ReviewIssue[]
}

interface GitHubFeedback {
  pr_url: string
  formatted_comment: string
  merge_recommendation: string
  overall_score: number
  status: string
  summary_table: string
}

interface ReviewHistoryItem {
  id: string
  pr_url: string
  timestamp: string
  result: CodeReviewResult
  feedback?: GitHubFeedback
}

// ─── Sample Data ──────────────────────────────────────────────────────────────

const SAMPLE_REVIEW: CodeReviewResult = {
  pr_url: 'https://github.com/acme/api-service/pull/247',
  overall_score: 72,
  merge_recommendation: 'Request Changes',
  confidence_score: 88,
  total_issues: 9,
  critical_issues: 1,
  high_issues: 3,
  medium_issues: 3,
  low_issues: 2,
  security_summary: '**1 critical vulnerability found.** An unparameterized SQL query in `src/db/queries.ts` at line 42 allows SQL injection attacks. User input is directly concatenated into the query string without sanitization. Additionally, a hardcoded API key was detected in `src/config/env.ts`.',
  performance_summary: '**2 performance issues detected.** An N+1 query pattern in `src/services/users.ts` (line 28) fetches related records inside a loop, leading to excessive database calls. A large synchronous computation in `src/utils/transform.ts` blocks the event loop.',
  style_summary: '**1 style issue found.** Variable naming in `src/utils/helpers.ts` uses snake_case instead of the project-standard camelCase. The function `get_user_data` should be renamed to `getUserData`.',
  best_practices_summary: '**2 best practices violations.** Missing error handling in async function `fetchOrders()` in `src/api/handler.ts` (line 33). Additionally, a function in `src/services/payment.ts` exceeds 200 lines and should be decomposed into smaller functions following the Single Responsibility Principle.',
  test_coverage_summary: '**1 coverage gap identified.** The `parseInput()` function in `src/utils/parser.ts` has no test for empty or null input. Edge cases for boundary values are also missing. Estimated coverage: 65%.',
  documentation_summary: '**2 documentation issues.** The public function `authenticateUser()` in `src/services/auth.ts` is missing JSDoc documentation. The README does not reflect the new `/api/v2/orders` endpoint added in this PR.',
  executive_summary: 'This PR introduces several new API endpoints and refactors the user service layer. While the overall architecture is sound, there are **1 critical security vulnerability** (SQL injection) and **3 high-severity issues** that must be resolved before merging. The code quality is generally acceptable, but test coverage gaps and missing documentation need attention. Recommend addressing the critical and high-severity items before approving.',
  top_priority_fixes: [
    { category: 'Security', severity: 'critical', description: 'SQL Injection vulnerability - user input directly concatenated into SQL query', file: 'src/db/queries.ts:42', fix: 'Use parameterized queries with prepared statements. Replace string concatenation with placeholder syntax.' },
    { category: 'Performance', severity: 'high', description: 'N+1 query pattern causes excessive database calls in a loop', file: 'src/services/users.ts:28', fix: 'Use a batch query or JOIN to fetch all related records in a single database call.' },
    { category: 'Security', severity: 'high', description: 'Hardcoded API key detected in configuration file', file: 'src/config/env.ts:15', fix: 'Move the API key to environment variables and use process.env to access it.' },
    { category: 'Best Practices', severity: 'high', description: 'Missing error handling in async function could crash the application', file: 'src/api/handler.ts:33', fix: 'Wrap the async operation in a try-catch block and handle errors gracefully.' },
    { category: 'Test Coverage', severity: 'medium', description: 'No test coverage for edge cases in input parser', file: 'src/utils/parser.ts:12', fix: 'Add unit tests for empty input, null values, and boundary conditions.' },
  ],
}

const SAMPLE_FEEDBACK: GitHubFeedback = {
  pr_url: 'https://github.com/acme/api-service/pull/247',
  formatted_comment: '## CodeGuard AI - Code Review Report\n\n**Overall Score: 72/100** | **Recommendation: Request Changes**\n\n### Critical Issues\n- **SQL Injection** in `src/db/queries.ts:42` - Use parameterized queries\n\n### High Severity\n- N+1 query in `src/services/users.ts:28`\n- Hardcoded API key in `src/config/env.ts:15`\n- Missing error handling in `src/api/handler.ts:33`',
  merge_recommendation: 'Request Changes',
  overall_score: 72,
  status: 'posted',
  summary_table: '| Category | Issues | Severity |\n|----------|--------|----------|\n| Security | 2 | Critical, High |\n| Performance | 2 | High, Medium |\n| Style | 1 | Medium |\n| Best Practices | 2 | High, Medium |\n| Test Coverage | 1 | Medium |\n| Documentation | 2 | Medium, Low |',
}

const SAMPLE_HISTORY: ReviewHistoryItem[] = [
  {
    id: 'rev-001',
    pr_url: 'https://github.com/acme/api-service/pull/247',
    timestamp: '2025-01-15T14:30:00Z',
    result: SAMPLE_REVIEW,
  },
  {
    id: 'rev-002',
    pr_url: 'https://github.com/acme/web-app/pull/89',
    timestamp: '2025-01-14T10:15:00Z',
    result: { ...SAMPLE_REVIEW, pr_url: 'https://github.com/acme/web-app/pull/89', overall_score: 91, merge_recommendation: 'Approve', critical_issues: 0, high_issues: 0, medium_issues: 2, low_issues: 1, total_issues: 3 },
  },
  {
    id: 'rev-003',
    pr_url: 'https://github.com/acme/auth-lib/pull/34',
    timestamp: '2025-01-13T16:45:00Z',
    result: { ...SAMPLE_REVIEW, pr_url: 'https://github.com/acme/auth-lib/pull/34', overall_score: 58, merge_recommendation: 'Needs Discussion', critical_issues: 2, high_issues: 4, medium_issues: 3, low_issues: 1, total_issues: 10 },
  },
  {
    id: 'rev-004',
    pr_url: 'https://github.com/acme/data-pipeline/pull/156',
    timestamp: '2025-01-12T09:20:00Z',
    result: { ...SAMPLE_REVIEW, pr_url: 'https://github.com/acme/data-pipeline/pull/156', overall_score: 85, merge_recommendation: 'Approve', critical_issues: 0, high_issues: 1, medium_issues: 2, low_issues: 0, total_issues: 3 },
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ANALYSIS_STAGES = [
  'Submitting to Code Review Manager...',
  'Analyzing security vulnerabilities...',
  'Reviewing performance patterns...',
  'Checking code style consistency...',
  'Auditing best practices compliance...',
  'Assessing test coverage gaps...',
  'Reviewing documentation quality...',
  'Generating unified report...',
]

function getSeverityColor(severity: string): string {
  const s = (severity ?? '').toLowerCase()
  if (s === 'critical') return 'bg-red-500/20 text-red-400 border-red-500/30'
  if (s === 'high') return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
  if (s === 'medium') return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
  if (s === 'low') return 'bg-green-500/20 text-green-400 border-green-500/30'
  return 'bg-slate-500/20 text-slate-400 border-slate-500/30'
}

function getRecommendationStyle(rec: string): { bg: string; text: string; border: string } {
  const r = (rec ?? '').toLowerCase()
  if (r.includes('approve')) return { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30' }
  if (r.includes('request') || r.includes('change')) return { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30' }
  if (r.includes('discussion') || r.includes('needs')) return { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30' }
  return { bg: 'bg-slate-500/15', text: 'text-slate-400', border: 'border-slate-500/30' }
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-400'
  if (score >= 60) return 'text-yellow-400'
  if (score >= 40) return 'text-orange-400'
  return 'text-red-400'
}

function getScoreRingColor(score: number): string {
  if (score >= 80) return 'stroke-emerald-400'
  if (score >= 60) return 'stroke-yellow-400'
  if (score >= 40) return 'stroke-orange-400'
  return 'stroke-red-400'
}

function formatTimestamp(ts: string): string {
  if (!ts) return ''
  try {
    const d = new Date(ts)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ts
  }
}

// ─── Markdown Renderer ───────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) {
    const codeParts = text.split(/`(.*?)`/g)
    if (codeParts.length === 1) return text
    return codeParts.map((part, i) =>
      i % 2 === 1 ? (
        <code key={i} className="px-1.5 py-0.5 bg-slate-700/60 text-cyan-300 rounded text-xs font-mono">{part}</code>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    )
  }
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-slate-200">{part}</strong>
    ) : (
      <React.Fragment key={i}>{(() => {
        const codeParts = part.split(/`(.*?)`/g)
        if (codeParts.length === 1) return part
        return codeParts.map((cp, ci) =>
          ci % 2 === 1 ? (
            <code key={`c${ci}`} className="px-1.5 py-0.5 bg-slate-700/60 text-cyan-300 rounded text-xs font-mono">{cp}</code>
          ) : (
            <React.Fragment key={`t${ci}`}>{cp}</React.Fragment>
          )
        )
      })()}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-slate-200">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-slate-200">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-slate-100">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-slate-300">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm text-slate-300">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (line.startsWith('|')) return <p key={i} className="text-xs font-mono text-slate-400">{line}</p>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-slate-300 leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── Score Circle Component ──────────────────────────────────────────────────

function ScoreCircle({ score, size = 120 }: { score: number; size?: number }) {
  const radius = (size - 12) / 2
  const circumference = 2 * Math.PI * radius
  const safeScore = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : 0
  const offset = circumference - (safeScore / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth="6" className="text-slate-700/50" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className={`${getScoreRingColor(safeScore)} transition-all duration-1000 ease-out`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold font-mono ${getScoreColor(safeScore)}`}>{safeScore}</span>
        <span className="text-[10px] text-slate-500 uppercase tracking-wider">score</span>
      </div>
    </div>
  )
}

// ─── Issue Bar Component ─────────────────────────────────────────────────────

function IssueBar({ critical, high, medium, low }: { critical: number; high: number; medium: number; low: number }) {
  const total = (critical || 0) + (high || 0) + (medium || 0) + (low || 0)
  if (total === 0) return <p className="text-sm text-slate-500">No issues found</p>

  return (
    <div className="space-y-2">
      <div className="flex h-3 w-full rounded-full overflow-hidden bg-slate-700/30">
        {(critical || 0) > 0 && <div className="bg-red-500 transition-all" style={{ width: `${((critical || 0) / total) * 100}%` }} />}
        {(high || 0) > 0 && <div className="bg-orange-500 transition-all" style={{ width: `${((high || 0) / total) * 100}%` }} />}
        {(medium || 0) > 0 && <div className="bg-yellow-500 transition-all" style={{ width: `${((medium || 0) / total) * 100}%` }} />}
        {(low || 0) > 0 && <div className="bg-green-500 transition-all" style={{ width: `${((low || 0) / total) * 100}%` }} />}
      </div>
      <div className="flex flex-wrap gap-4 text-xs">
        {(critical || 0) > 0 && (
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /><span className="text-slate-400">Critical: {critical}</span></div>
        )}
        {(high || 0) > 0 && (
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500" /><span className="text-slate-400">High: {high}</span></div>
        )}
        {(medium || 0) > 0 && (
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-yellow-500" /><span className="text-slate-400">Medium: {medium}</span></div>
        )}
        {(low || 0) > 0 && (
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500" /><span className="text-slate-400">Low: {low}</span></div>
        )}
      </div>
    </div>
  )
}

// ─── Category Section Component ──────────────────────────────────────────────

function CategorySection({ icon, label, summary, color }: { icon: React.ReactNode; label: string; summary: string; color: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-slate-700/50 rounded-lg overflow-hidden bg-slate-800/30">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left">
        <span className={`${color} flex-shrink-0`}>{icon}</span>
        <span className="text-sm font-medium text-slate-200 flex-1">{label}</span>
        {open ? <VscChevronDown className="text-slate-500 w-4 h-4 flex-shrink-0" /> : <VscChevronRight className="text-slate-500 w-4 h-4 flex-shrink-0" />}
      </button>
      {open && (
        <div className="px-4 pb-4 border-t border-slate-700/30">
          <div className="pt-3">{renderMarkdown(summary ?? '')}</div>
        </div>
      )}
    </div>
  )
}

// ─── Priority Fix Item ───────────────────────────────────────────────────────

function PriorityFixItem({ fix, index }: { fix: ReviewIssue; index: number }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="border border-slate-700/50 rounded-lg bg-slate-800/20 overflow-hidden">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left">
        <span className="text-slate-500 font-mono text-xs mt-0.5 flex-shrink-0 w-5">{index + 1}.</span>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${getSeverityColor(fix?.severity ?? '')}`}>{fix?.severity ?? 'unknown'}</span>
            <span className="inline-flex items-center rounded-full bg-slate-700/50 text-slate-400 px-2 py-0.5 text-[10px] font-medium border border-slate-600/30">{fix?.category ?? 'General'}</span>
          </div>
          <p className="text-sm text-slate-200">{fix?.description ?? ''}</p>
        </div>
        {expanded ? <VscChevronDown className="text-slate-500 w-4 h-4 mt-1 flex-shrink-0" /> : <VscChevronRight className="text-slate-500 w-4 h-4 mt-1 flex-shrink-0" />}
      </button>
      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-700/30 space-y-3">
          <div className="pt-3">
            <div className="flex items-center gap-2 mb-1">
              <VscSymbolFile className="text-slate-500 w-3.5 h-3.5" />
              <span className="text-xs text-slate-500 uppercase tracking-wider">File</span>
            </div>
            <p className="text-sm font-mono text-cyan-300 bg-slate-900/50 rounded px-3 py-1.5 border border-slate-700/30">{fix?.file ?? 'Unknown'}</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <VscCode className="text-slate-500 w-3.5 h-3.5" />
              <span className="text-xs text-slate-500 uppercase tracking-wider">Suggested Fix</span>
            </div>
            <p className="text-sm text-slate-300 bg-slate-900/50 rounded px-3 py-2 border border-slate-700/30 leading-relaxed">{fix?.fix ?? 'No suggestion available'}</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Agent Info Panel ────────────────────────────────────────────────────────

function AgentInfoPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: CODE_REVIEW_MANAGER_ID, name: 'Code Review Manager', role: 'Orchestrator' },
    { id: GITHUB_FEEDBACK_AGENT_ID, name: 'GitHub Feedback Agent', role: 'Feedback' },
    { id: '699edb6b407c0159d53fc35d', name: 'Security Analyzer', role: 'Security' },
    { id: '699edb6bc8425188a7ea0240', name: 'Performance Reviewer', role: 'Performance' },
    { id: '699edb6c35a3d934d58d9113', name: 'Style Checker', role: 'Style' },
    { id: '699edb6c407c0159d53fc35f', name: 'Best Practices Auditor', role: 'Practices' },
    { id: '699edb6cc4c98b04a17a7331', name: 'Test Coverage Assessor', role: 'Testing' },
    { id: '699edb6c3c2123c55a9f81c0', name: 'Documentation Reviewer', role: 'Docs' },
  ]

  return (
    <Card className="bg-slate-900/60 border-slate-700/50">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs font-medium text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <VscDashboard className="w-3.5 h-3.5" /> Agent Pipeline
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {agents.map((agent) => (
            <div key={agent.id} className={`flex items-center gap-2 px-2.5 py-2 rounded-md text-xs transition-all ${activeAgentId === agent.id ? 'bg-blue-500/15 border border-blue-500/30' : 'bg-slate-800/40 border border-transparent'}`}>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-blue-400 animate-pulse' : 'bg-slate-600'}`} />
              <div className="min-w-0">
                <p className={`font-medium truncate ${activeAgentId === agent.id ? 'text-blue-300' : 'text-slate-400'}`}>{agent.role}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── ErrorBoundary ───────────────────────────────────────────────────────────

class InlineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-slate-400 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-500 transition-colors">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showSampleData, setShowSampleData] = useState(false)

  const [prUrl, setPrUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [analysisStage, setAnalysisStage] = useState(0)
  const [currentReview, setCurrentReview] = useState<CodeReviewResult | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [feedbackResult, setFeedbackResult] = useState<GitHubFeedback | null>(null)
  const [feedbackError, setFeedbackError] = useState('')
  const [feedbackSuccess, setFeedbackSuccess] = useState(false)

  const [history, setHistory] = useState<ReviewHistoryItem[]>([])
  const [historySearch, setHistorySearch] = useState('')
  const [historySortBy, setHistorySortBy] = useState<'date' | 'score'>('date')
  const [viewingHistoryItem, setViewingHistoryItem] = useState<ReviewHistoryItem | null>(null)

  const stageTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const historyRef = useRef(history)
  historyRef.current = history

  useEffect(() => {
    try {
      const stored = localStorage.getItem('codeguard-history')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  const saveHistory = useCallback((items: ReviewHistoryItem[]) => {
    setHistory(items)
    try {
      localStorage.setItem('codeguard-history', JSON.stringify(items))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    return () => {
      if (stageTimerRef.current) clearInterval(stageTimerRef.current)
    }
  }, [])

  const handleAnalyze = useCallback(async (url: string) => {
    if (!url.trim()) return

    setLoading(true)
    setErrorMsg('')
    setCurrentReview(null)
    setFeedbackResult(null)
    setFeedbackError('')
    setFeedbackSuccess(false)
    setAnalysisStage(0)
    setActiveTab('analyze')
    setViewingHistoryItem(null)

    let stage = 0
    stageTimerRef.current = setInterval(() => {
      stage++
      if (stage < ANALYSIS_STAGES.length) {
        setAnalysisStage(stage)
      }
    }, 2500)

    setActiveAgentId(CODE_REVIEW_MANAGER_ID)

    try {
      const result = await callAIAgent(
        `Analyze this GitHub Pull Request: ${url.trim()}. Perform a comprehensive code review covering security, performance, style, best practices, test coverage, and documentation. Return a unified review report with merge recommendation.`,
        CODE_REVIEW_MANAGER_ID
      )

      if (stageTimerRef.current) clearInterval(stageTimerRef.current)
      setAnalysisStage(ANALYSIS_STAGES.length - 1)
      setActiveAgentId(null)

      if (result?.success) {
        const data = result?.response?.result
        if (data) {
          const review: CodeReviewResult = {
            pr_url: data?.pr_url ?? url.trim(),
            overall_score: typeof data?.overall_score === 'number' ? data.overall_score : 0,
            merge_recommendation: data?.merge_recommendation ?? 'Unknown',
            confidence_score: typeof data?.confidence_score === 'number' ? data.confidence_score : 0,
            total_issues: typeof data?.total_issues === 'number' ? data.total_issues : 0,
            critical_issues: typeof data?.critical_issues === 'number' ? data.critical_issues : 0,
            high_issues: typeof data?.high_issues === 'number' ? data.high_issues : 0,
            medium_issues: typeof data?.medium_issues === 'number' ? data.medium_issues : 0,
            low_issues: typeof data?.low_issues === 'number' ? data.low_issues : 0,
            security_summary: data?.security_summary ?? '',
            performance_summary: data?.performance_summary ?? '',
            style_summary: data?.style_summary ?? '',
            best_practices_summary: data?.best_practices_summary ?? '',
            test_coverage_summary: data?.test_coverage_summary ?? '',
            documentation_summary: data?.documentation_summary ?? '',
            executive_summary: data?.executive_summary ?? '',
            top_priority_fixes: Array.isArray(data?.top_priority_fixes) ? data.top_priority_fixes : [],
          }
          setCurrentReview(review)

          const histItem: ReviewHistoryItem = {
            id: `rev-${Date.now()}`,
            pr_url: review.pr_url,
            timestamp: new Date().toISOString(),
            result: review,
          }
          saveHistory([histItem, ...historyRef.current])
        } else {
          setErrorMsg('Agent returned an empty response. Please try again.')
        }
      } else {
        setErrorMsg(result?.error ?? result?.response?.message ?? 'Analysis failed. Please check the PR URL and try again.')
      }
    } catch (err) {
      if (stageTimerRef.current) clearInterval(stageTimerRef.current)
      setActiveAgentId(null)
      setErrorMsg(err instanceof Error ? err.message : 'An unexpected error occurred.')
    }

    setLoading(false)
  }, [saveHistory])

  const handlePostFeedback = useCallback(async () => {
    if (!currentReview) return

    setFeedbackLoading(true)
    setFeedbackError('')
    setFeedbackSuccess(false)
    setActiveAgentId(GITHUB_FEEDBACK_AGENT_ID)

    try {
      const result = await callAIAgent(
        `Format this code review report for GitHub PR ${currentReview.pr_url}: ${JSON.stringify(currentReview)}. Create a well-formatted GitHub comment with the findings, severity badges, and merge recommendation.`,
        GITHUB_FEEDBACK_AGENT_ID
      )

      setActiveAgentId(null)

      if (result?.success) {
        const data = result?.response?.result
        const feedback: GitHubFeedback = {
          pr_url: data?.pr_url ?? currentReview.pr_url,
          formatted_comment: data?.formatted_comment ?? '',
          merge_recommendation: data?.merge_recommendation ?? currentReview.merge_recommendation,
          overall_score: typeof data?.overall_score === 'number' ? data.overall_score : currentReview.overall_score,
          status: data?.status ?? 'posted',
          summary_table: data?.summary_table ?? '',
        }
        setFeedbackResult(feedback)
        setFeedbackSuccess(true)

        const updated = historyRef.current.map(h =>
          h.pr_url === currentReview.pr_url && !h.feedback ? { ...h, feedback } : h
        )
        saveHistory(updated)
      } else {
        setFeedbackError(result?.error ?? 'Failed to post feedback.')
      }
    } catch (err) {
      setActiveAgentId(null)
      setFeedbackError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    }

    setFeedbackLoading(false)
  }, [currentReview, saveHistory])

  const displayReview = viewingHistoryItem?.result ?? currentReview
  const displayFeedback = viewingHistoryItem?.feedback ?? feedbackResult

  const effectiveHistory = showSampleData && history.length === 0 ? SAMPLE_HISTORY : history
  const effectiveReview = showSampleData && !displayReview ? SAMPLE_REVIEW : displayReview
  const effectiveFeedback = showSampleData && !displayFeedback ? SAMPLE_FEEDBACK : displayFeedback

  const totalReviews = effectiveHistory.length
  const totalIssues = effectiveHistory.reduce((sum, h) => sum + (h?.result?.total_issues ?? 0), 0)
  const avgScore = totalReviews > 0 ? Math.round(effectiveHistory.reduce((sum, h) => sum + (h?.result?.overall_score ?? 0), 0) / totalReviews) : 0

  const categoryCounts: Record<string, number> = {}
  effectiveHistory.forEach(h => {
    const fixes = Array.isArray(h?.result?.top_priority_fixes) ? h.result.top_priority_fixes : []
    fixes.forEach(f => {
      const cat = f?.category ?? 'Unknown'
      categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1
    })
  })
  const sortedCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])
  const topCategory = sortedCategories.length > 0 ? sortedCategories[0][0] : 'N/A'

  const filteredHistory = effectiveHistory
    .filter(h => {
      if (!historySearch.trim()) return true
      return (h?.pr_url ?? '').toLowerCase().includes(historySearch.toLowerCase())
    })
    .sort((a, b) => {
      if (historySortBy === 'score') return (b?.result?.overall_score ?? 0) - (a?.result?.overall_score ?? 0)
      return new Date(b?.timestamp ?? 0).getTime() - new Date(a?.timestamp ?? 0).getTime()
    })

  return (
    <InlineErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-slate-950 text-slate-200">
        {/* ── Header ────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center justify-between h-14">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30">
                  <VscShield className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h1 className="text-base font-semibold text-slate-100 leading-tight">CodeGuard AI</h1>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-tight">Automated Code Review</p>
                </div>
              </div>

              <nav className="hidden sm:flex items-center gap-1">
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: <VscDashboard className="w-3.5 h-3.5" /> },
                  { id: 'analyze', label: 'Analyze PR', icon: <VscGitPullRequest className="w-3.5 h-3.5" /> },
                  { id: 'history', label: 'Review History', icon: <HiOutlineClock className="w-3.5 h-3.5" /> },
                ].map(tab => (
                  <button key={tab.id} onClick={() => { setActiveTab(tab.id); if (tab.id !== 'analyze') setViewingHistoryItem(null) }} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeTab === tab.id ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'}`}>
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 hidden sm:inline">Sample Data</span>
                <Switch checked={showSampleData} onCheckedChange={setShowSampleData} className="data-[state=checked]:bg-blue-600" />
              </div>
            </div>

            <div className="flex sm:hidden items-center gap-1 pb-2 overflow-x-auto">
              {[
                { id: 'dashboard', label: 'Dashboard' },
                { id: 'analyze', label: 'Analyze' },
                { id: 'history', label: 'History' },
              ].map(tab => (
                <button key={tab.id} onClick={() => { setActiveTab(tab.id); if (tab.id !== 'analyze') setViewingHistoryItem(null) }} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-blue-500/15 text-blue-400' : 'text-slate-400'}`}>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* ── Main Content ──────────────────────────────────────────── */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">

          {/* ── DASHBOARD TAB ────────────────────────────────────────── */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-100 mb-1">Welcome to CodeGuard AI</h2>
                <p className="text-sm text-slate-400">Comprehensive automated code review powered by specialized AI agents.</p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-slate-900/60 border-slate-700/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/15 flex items-center justify-center flex-shrink-0">
                        <VscChecklist className="w-5 h-5 text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-2xl font-bold text-slate-100 font-mono">{totalReviews}</p>
                        <p className="text-xs text-slate-500">Total Reviews</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-slate-900/60 border-slate-700/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-red-500/15 flex items-center justify-center flex-shrink-0">
                        <VscWarning className="w-5 h-5 text-red-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-2xl font-bold text-slate-100 font-mono">{totalIssues}</p>
                        <p className="text-xs text-slate-500">Issues Found</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-slate-900/60 border-slate-700/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
                        <HiOutlineChartBar className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-2xl font-bold font-mono ${totalReviews > 0 ? getScoreColor(avgScore) : 'text-slate-100'}`}>{totalReviews > 0 ? avgScore : '--'}</p>
                        <p className="text-xs text-slate-500">Avg Score</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-slate-900/60 border-slate-700/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                        <VscInfo className="w-5 h-5 text-amber-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-lg font-bold text-slate-100 truncate">{topCategory}</p>
                        <p className="text-xs text-slate-500">Top Issue Type</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-slate-900/60 border-slate-700/50 border-dashed">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-slate-200 mb-1">Quick Analyze</h3>
                      <p className="text-xs text-slate-500">Paste a GitHub PR URL to start a comprehensive code review.</p>
                    </div>
                    <Button onClick={() => setActiveTab('analyze')} className="bg-blue-600 hover:bg-blue-500 text-white gap-2">
                      <VscGitPullRequest className="w-4 h-4" />
                      Analyze PR
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <div>
                <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">Recent Reviews</h3>
                {effectiveHistory.length === 0 ? (
                  <Card className="bg-slate-900/60 border-slate-700/50">
                    <CardContent className="p-8 text-center">
                      <VscGitPullRequest className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                      <p className="text-sm text-slate-500 mb-1">No reviews yet</p>
                      <p className="text-xs text-slate-600">Analyze your first PR to see results here. Toggle &quot;Sample Data&quot; to preview.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {effectiveHistory.slice(0, 5).map((item) => {
                      const recStyle = getRecommendationStyle(item?.result?.merge_recommendation ?? '')
                      return (
                        <Card key={item.id} className="bg-slate-900/60 border-slate-700/50 hover:border-slate-600/50 transition-colors cursor-pointer" onClick={() => { setViewingHistoryItem(item); setActiveTab('analyze') }}>
                          <CardContent className="p-4">
                            <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-mono text-sm font-bold flex-shrink-0 ${getScoreColor(item?.result?.overall_score ?? 0)} bg-slate-800/60`}>
                                {item?.result?.overall_score ?? 0}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-slate-200 truncate font-mono">{item?.pr_url ?? 'Unknown'}</p>
                                <p className="text-xs text-slate-500">{formatTimestamp(item?.timestamp ?? '')}</p>
                              </div>
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold flex-shrink-0 ${recStyle.bg} ${recStyle.text} ${recStyle.border}`}>
                                {item?.result?.merge_recommendation ?? 'Unknown'}
                              </span>
                              <span className="text-xs text-slate-500 flex-shrink-0">{item?.result?.total_issues ?? 0} issues</span>
                              <VscChevronRight className="w-4 h-4 text-slate-600 flex-shrink-0 hidden sm:block" />
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                )}
              </div>

              <AgentInfoPanel activeAgentId={activeAgentId} />
            </div>
          )}

          {/* ── ANALYZE PR TAB ───────────────────────────────────────── */}
          {activeTab === 'analyze' && (
            <div className="space-y-6">
              {!effectiveReview && !loading && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-100 mb-1">Analyze Pull Request</h2>
                    <p className="text-sm text-slate-400">Enter a GitHub PR URL to run a comprehensive code review across security, performance, style, best practices, test coverage, and documentation.</p>
                  </div>

                  <Card className="bg-slate-900/60 border-slate-700/50">
                    <CardContent className="p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                          <VscGitPullRequest className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            type="url"
                            placeholder="https://github.com/owner/repo/pull/123"
                            value={prUrl}
                            onChange={(e) => setPrUrl(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') handleAnalyze(prUrl) }}
                            className="pl-10 bg-slate-800/60 border-slate-700/50 text-slate-200 placeholder:text-slate-600 font-mono text-sm h-11"
                          />
                        </div>
                        <Button onClick={() => handleAnalyze(prUrl)} disabled={!prUrl.trim()} className="bg-blue-600 hover:bg-blue-500 text-white h-11 px-6 gap-2">
                          <VscSearch className="w-4 h-4" />
                          Analyze PR
                        </Button>
                      </div>
                      {errorMsg && (
                        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                          <VscWarning className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-red-400">{errorMsg}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <div className="text-center py-16">
                    <div className="w-20 h-20 rounded-2xl bg-slate-800/40 border border-slate-700/30 flex items-center justify-center mx-auto mb-4">
                      <VscGitMerge className="w-8 h-8 text-slate-600" />
                    </div>
                    <p className="text-sm text-slate-500 mb-1">No analysis in progress</p>
                    <p className="text-xs text-slate-600 max-w-sm mx-auto">Paste a GitHub Pull Request URL above to begin. The AI will analyze your code across 6 specialized review categories.</p>
                  </div>
                </div>
              )}

              {loading && (
                <Card className="bg-slate-900/60 border-slate-700/50">
                  <CardContent className="p-8">
                    <div className="max-w-md mx-auto text-center">
                      <div className="w-14 h-14 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center mx-auto mb-5">
                        <TbLoader2 className="w-7 h-7 text-blue-400 animate-spin" />
                      </div>
                      <h3 className="text-base font-semibold text-slate-200 mb-1">Analyzing Pull Request</h3>
                      <p className="text-xs text-slate-500 font-mono mb-6 truncate">{prUrl}</p>

                      <div className="space-y-2">
                        {ANALYSIS_STAGES.map((stage, idx) => (
                          <div key={idx} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-500 ${idx < analysisStage ? 'bg-emerald-500/10 text-emerald-400' : idx === analysisStage ? 'bg-blue-500/10 text-blue-400' : 'text-slate-600'}`}>
                            {idx < analysisStage ? (
                              <VscCheck className="w-3.5 h-3.5 flex-shrink-0" />
                            ) : idx === analysisStage ? (
                              <TbLoader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
                            ) : (
                              <span className="w-3.5 h-3.5 flex-shrink-0" />
                            )}
                            {stage}
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {effectiveReview && !loading && (
                <ScrollArea className="h-[calc(100vh-100px)]">
                  <div className="space-y-5 pb-8">
                    <div className="flex items-center justify-between">
                      <Button variant="ghost" size="sm" onClick={() => { setCurrentReview(null); setViewingHistoryItem(null); setFeedbackResult(null); setFeedbackSuccess(false); setFeedbackError(''); setErrorMsg('') }} className="text-slate-400 hover:text-slate-200 gap-1.5">
                        <VscChevronRight className="w-3.5 h-3.5 rotate-180" /> Back
                      </Button>
                      {viewingHistoryItem && <Badge variant="outline" className="text-slate-500 border-slate-700">Viewing from history</Badge>}
                    </div>

                    {/* Header Section */}
                    <Card className="bg-slate-900/60 border-slate-700/50">
                      <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                          <div className="flex-shrink-0 flex justify-center lg:justify-start">
                            <ScoreCircle score={effectiveReview?.overall_score ?? 0} />
                          </div>

                          <div className="flex-1 min-w-0 space-y-3">
                            <div>
                              <a href={effectiveReview?.pr_url ?? '#'} target="_blank" rel="noopener noreferrer" className="text-sm font-mono text-blue-400 hover:text-blue-300 hover:underline break-all">
                                {effectiveReview?.pr_url ?? 'Unknown PR'}
                              </a>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {(() => {
                                const rs = getRecommendationStyle(effectiveReview?.merge_recommendation ?? '')
                                return (
                                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${rs.bg} ${rs.text} ${rs.border}`}>
                                    {(effectiveReview?.merge_recommendation ?? '').toLowerCase().includes('approve') && <VscCheck className="w-3.5 h-3.5" />}
                                    {((effectiveReview?.merge_recommendation ?? '').toLowerCase().includes('change') || (effectiveReview?.merge_recommendation ?? '').toLowerCase().includes('request')) && <VscClose className="w-3.5 h-3.5" />}
                                    {(effectiveReview?.merge_recommendation ?? '').toLowerCase().includes('discussion') && <VscInfo className="w-3.5 h-3.5" />}
                                    {effectiveReview?.merge_recommendation ?? 'Unknown'}
                                  </span>
                                )
                              })()}
                              <span className="inline-flex items-center rounded-full bg-slate-700/50 text-slate-400 px-2.5 py-1 text-xs font-medium border border-slate-600/30">
                                {effectiveReview?.total_issues ?? 0} issues
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="text-xs text-slate-500 w-20">Confidence</span>
                              <div className="flex-1 max-w-xs">
                                <Progress value={effectiveReview?.confidence_score ?? 0} className="h-2 bg-slate-700/50 [&>div]:bg-gradient-to-r [&>div]:from-cyan-500 [&>div]:to-blue-500" />
                              </div>
                              <span className="text-xs font-mono text-cyan-400">{effectiveReview?.confidence_score ?? 0}%</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Executive Summary */}
                    {(effectiveReview?.executive_summary ?? '').length > 0 && (
                      <Card className="bg-slate-900/60 border-slate-700/50 border-l-4 border-l-blue-500/50">
                        <CardContent className="p-5">
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <HiOutlineClipboardDocumentCheck className="w-4 h-4" />
                            Executive Summary
                          </h3>
                          {renderMarkdown(effectiveReview?.executive_summary ?? '')}
                        </CardContent>
                      </Card>
                    )}

                    {/* Issue Statistics Bar */}
                    <Card className="bg-slate-900/60 border-slate-700/50">
                      <CardContent className="p-5">
                        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Issue Distribution</h3>
                        <IssueBar critical={effectiveReview?.critical_issues ?? 0} high={effectiveReview?.high_issues ?? 0} medium={effectiveReview?.medium_issues ?? 0} low={effectiveReview?.low_issues ?? 0} />
                      </CardContent>
                    </Card>

                    {/* Category Breakdown */}
                    <div>
                      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Category Breakdown</h3>
                      <div className="space-y-2">
                        <CategorySection icon={<VscShield className="w-4 h-4" />} label="Security" summary={effectiveReview?.security_summary ?? 'No security issues analyzed.'} color="text-red-400" />
                        <CategorySection icon={<HiOutlineBolt className="w-4 h-4" />} label="Performance" summary={effectiveReview?.performance_summary ?? 'No performance issues analyzed.'} color="text-orange-400" />
                        <CategorySection icon={<HiOutlinePaintBrush className="w-4 h-4" />} label="Code Style" summary={effectiveReview?.style_summary ?? 'No style issues analyzed.'} color="text-purple-400" />
                        <CategorySection icon={<HiOutlineStar className="w-4 h-4" />} label="Best Practices" summary={effectiveReview?.best_practices_summary ?? 'No best practices issues analyzed.'} color="text-amber-400" />
                        <CategorySection icon={<HiOutlineBeaker className="w-4 h-4" />} label="Test Coverage" summary={effectiveReview?.test_coverage_summary ?? 'No test coverage issues analyzed.'} color="text-cyan-400" />
                        <CategorySection icon={<HiOutlineDocumentText className="w-4 h-4" />} label="Documentation" summary={effectiveReview?.documentation_summary ?? 'No documentation issues analyzed.'} color="text-green-400" />
                      </div>
                    </div>

                    {/* Top Priority Fixes */}
                    {(Array.isArray(effectiveReview?.top_priority_fixes) && effectiveReview.top_priority_fixes.length > 0) && (
                      <div>
                        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <VscWarning className="w-4 h-4 text-red-400" />
                          Top Priority Fixes ({effectiveReview.top_priority_fixes.length})
                        </h3>
                        <div className="space-y-2">
                          {effectiveReview.top_priority_fixes.map((fix, idx) => (
                            <PriorityFixItem key={idx} fix={fix} index={idx} />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Bar */}
                    {!viewingHistoryItem && currentReview && (
                      <Card className="bg-slate-900/60 border-slate-700/50">
                        <CardContent className="p-5">
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Review Actions</h3>
                          <div className="flex flex-wrap gap-3">
                            <Button onClick={handlePostFeedback} disabled={feedbackLoading || feedbackSuccess} className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2">
                              {feedbackLoading ? (
                                <><TbLoader2 className="w-4 h-4 animate-spin" /> Posting...</>
                              ) : feedbackSuccess ? (
                                <><VscCheck className="w-4 h-4" /> Posted to GitHub</>
                              ) : (
                                <><VscGitMerge className="w-4 h-4" /> Approve and Post to GitHub</>
                              )}
                            </Button>
                            <Button variant="outline" onClick={() => { setCurrentReview(null); setFeedbackResult(null); setFeedbackSuccess(false); setFeedbackError('') }} className="border-slate-700 text-slate-300 hover:bg-slate-800 gap-2">
                              <VscClose className="w-4 h-4" /> Dismiss
                            </Button>
                          </div>

                          {feedbackError && (
                            <div className="mt-3 flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                              <VscWarning className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                              <p className="text-sm text-red-400">{feedbackError}</p>
                            </div>
                          )}

                          {effectiveFeedback && feedbackSuccess && (
                            <div className="mt-4 space-y-3">
                              <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                <VscCheck className="w-4 h-4 text-emerald-400" />
                                <p className="text-sm text-emerald-400">Feedback successfully formatted. Status: {effectiveFeedback?.status ?? 'unknown'}</p>
                              </div>

                              {(effectiveFeedback?.formatted_comment ?? '').length > 0 && (
                                <div className="border border-slate-700/50 rounded-lg p-4 bg-slate-800/30">
                                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">GitHub Comment Preview</h4>
                                  <ScrollArea className="max-h-64">
                                    <div className="pr-4">
                                      {renderMarkdown(effectiveFeedback?.formatted_comment ?? '')}
                                    </div>
                                  </ScrollArea>
                                </div>
                              )}

                              {(effectiveFeedback?.summary_table ?? '').length > 0 && (
                                <div className="border border-slate-700/50 rounded-lg p-4 bg-slate-800/30">
                                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Summary Table</h4>
                                  <ScrollArea className="max-h-48">
                                    <div className="pr-4">
                                      {renderMarkdown(effectiveFeedback?.summary_table ?? '')}
                                    </div>
                                  </ScrollArea>
                                </div>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Show feedback for history items if available */}
                    {viewingHistoryItem && effectiveFeedback && (
                      <Card className="bg-slate-900/60 border-slate-700/50">
                        <CardContent className="p-5">
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">GitHub Feedback (Previously Posted)</h3>
                          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 mb-3">
                            <VscCheck className="w-4 h-4 text-emerald-400" />
                            <p className="text-sm text-emerald-400">Status: {effectiveFeedback?.status ?? 'unknown'}</p>
                          </div>
                          {(effectiveFeedback?.formatted_comment ?? '').length > 0 && (
                            <div className="border border-slate-700/50 rounded-lg p-4 bg-slate-800/30">
                              <ScrollArea className="max-h-64">
                                <div className="pr-4">
                                  {renderMarkdown(effectiveFeedback?.formatted_comment ?? '')}
                                </div>
                              </ScrollArea>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    <AgentInfoPanel activeAgentId={activeAgentId} />
                  </div>
                </ScrollArea>
              )}
            </div>
          )}

          {/* ── HISTORY TAB ──────────────────────────────────────────── */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-100 mb-1">Review History</h2>
                  <p className="text-sm text-slate-400">{effectiveHistory.length} review{effectiveHistory.length !== 1 ? 's' : ''} stored locally</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <VscSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                    <Input
                      placeholder="Search by PR URL..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="pl-9 bg-slate-800/60 border-slate-700/50 text-slate-200 placeholder:text-slate-600 text-xs h-9 w-56"
                    />
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setHistorySortBy(historySortBy === 'date' ? 'score' : 'date')} className="border-slate-700 text-slate-400 hover:bg-slate-800 text-xs h-9 gap-1.5">
                    <HiOutlineArrowPath className="w-3.5 h-3.5" />
                    Sort: {historySortBy === 'date' ? 'Date' : 'Score'}
                  </Button>
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <Card className="bg-slate-900/60 border-slate-700/50">
                  <CardContent className="p-12 text-center">
                    <HiOutlineClock className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                    <p className="text-sm text-slate-500 mb-1">{historySearch ? 'No matching reviews found' : 'No reviews yet'}</p>
                    <p className="text-xs text-slate-600">
                      {historySearch ? 'Try a different search term.' : 'Analyze a PR to start building your history. Toggle "Sample Data" to preview.'}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2">
                  <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-2 text-[10px] text-slate-500 uppercase tracking-wider font-medium">
                    <div className="col-span-5">Pull Request</div>
                    <div className="col-span-2">Date</div>
                    <div className="col-span-1 text-center">Score</div>
                    <div className="col-span-2">Recommendation</div>
                    <div className="col-span-1 text-center">Issues</div>
                    <div className="col-span-1 text-right">Action</div>
                  </div>

                  {filteredHistory.map((item) => {
                    const recStyle = getRecommendationStyle(item?.result?.merge_recommendation ?? '')
                    return (
                      <Card key={item.id} className="bg-slate-900/60 border-slate-700/50 hover:border-slate-600/50 transition-colors">
                        <CardContent className="p-4">
                          <div className="hidden md:grid grid-cols-12 gap-4 items-center">
                            <div className="col-span-5">
                              <p className="text-sm font-mono text-slate-300 truncate">{item?.pr_url ?? 'Unknown'}</p>
                            </div>
                            <div className="col-span-2">
                              <p className="text-xs text-slate-500">{formatTimestamp(item?.timestamp ?? '')}</p>
                            </div>
                            <div className="col-span-1 text-center">
                              <span className={`text-sm font-bold font-mono ${getScoreColor(item?.result?.overall_score ?? 0)}`}>{item?.result?.overall_score ?? 0}</span>
                            </div>
                            <div className="col-span-2">
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${recStyle.bg} ${recStyle.text} ${recStyle.border}`}>
                                {item?.result?.merge_recommendation ?? 'Unknown'}
                              </span>
                            </div>
                            <div className="col-span-1 text-center">
                              <span className="text-xs text-slate-400">{item?.result?.total_issues ?? 0}</span>
                            </div>
                            <div className="col-span-1 text-right">
                              <Button variant="ghost" size="sm" onClick={() => { setViewingHistoryItem(item); setActiveTab('analyze') }} className="text-slate-400 hover:text-blue-400 h-7 px-2 gap-1">
                                <VscEye className="w-3.5 h-3.5" /> View
                              </Button>
                            </div>
                          </div>

                          <div className="md:hidden space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-mono text-slate-300 truncate flex-1 mr-3">{item?.pr_url ?? 'Unknown'}</p>
                              <span className={`text-sm font-bold font-mono ${getScoreColor(item?.result?.overall_score ?? 0)}`}>{item?.result?.overall_score ?? 0}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${recStyle.bg} ${recStyle.text} ${recStyle.border}`}>
                                  {item?.result?.merge_recommendation ?? 'Unknown'}
                                </span>
                                <span className="text-xs text-slate-500">{item?.result?.total_issues ?? 0} issues</span>
                              </div>
                              <Button variant="ghost" size="sm" onClick={() => { setViewingHistoryItem(item); setActiveTab('analyze') }} className="text-slate-400 hover:text-blue-400 h-7 px-2 gap-1 text-xs">
                                <VscEye className="w-3.5 h-3.5" /> View
                              </Button>
                            </div>
                            <p className="text-[10px] text-slate-600">{formatTimestamp(item?.timestamp ?? '')}</p>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}

              {effectiveHistory.length > 0 && !showSampleData && (
                <div className="text-center pt-2">
                  <Button variant="ghost" size="sm" onClick={() => saveHistory([])} className="text-slate-600 hover:text-red-400 text-xs gap-1.5">
                    <VscTrash className="w-3.5 h-3.5" /> Clear History
                  </Button>
                </div>
              )}

              <AgentInfoPanel activeAgentId={activeAgentId} />
            </div>
          )}

        </main>
      </div>
    </InlineErrorBoundary>
  )
}
