// Gallery harness only (never shipped): renders the approval card for one kind, e.g. approval.html?kind=pin&theme=light
import { createRoot } from 'react-dom/client'
import '../../src/design/tokens.css'
import '../../src/design/reset.css'
import { ApprovalCard } from '../../src/features/approval/ApprovalCard'

const params = new URLSearchParams(location.search)
document.documentElement.dataset.theme = params.get('theme') === 'light' ? 'light' : 'dark'
const approval = { approvalId: 'apr_1', nonce: 'n1', title: 'Delete a file', spoken: 'Delete notes/old.txt?', tool: 'fs.delete', args: '{"path":"notes/old.txt"}', kind: params.get('kind') ?? 'tap' }
createRoot(document.getElementById('root')!).render(
  <main style={{ padding: 16, maxWidth: 560, margin: '0 auto' }}>
    <ApprovalCard approval={approval} canSpeak onApprove={() => {}} onDeny={() => {}} />
  </main>,
)
