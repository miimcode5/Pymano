import { Printer, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ContractDocument } from '../../components/ContractDocument'
import { Button, Spinner } from '../../components/ui'
import { useApp } from '../../lib/app'
import type { Contract, ContractSignature } from '../../lib/types'

export default function ContractPrint() {
  const { id = '' } = useParams()
  const { backend } = useApp()
  const [contract, setContract] = useState<Contract | null>(null)
  const [signatures, setSignatures] = useState<ContractSignature[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    Promise.all([backend.contract(id), backend.signatures(id)])
      .then(([c, s]) => {
        if (!alive) return
        setContract(c)
        setSignatures(s)
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [backend, id])

  if (loading) return <Spinner label="در حال آماده‌سازی نسخه چاپی…" />
  if (!contract) return <p className="p-8 text-center text-[13px]">قرارداد یافت نشد.</p>

  return (
    <div className="min-h-dvh bg-[#0e0d0c] py-6">
      <div className="no-print mx-auto mb-4 flex max-w-[820px] flex-wrap items-center justify-between gap-2 px-4">
        <p className="text-[12px] text-ink-2">نسخه چاپی — برای ذخیره PDF از Print → Save as PDF استفاده کنید.</p>
        <div className="flex gap-2">
          <Button size="sm" icon={Printer} onClick={() => window.print()}>
            چاپ / ذخیره PDF
          </Button>
          <Link to={`/contracts/${contract.id}`} className="btn-secondary btn-sm">
            <X className="size-3.5" /> بستن
          </Link>
        </div>
      </div>
      <div className="px-2 sm:px-4">
        <ContractDocument contract={contract} signatures={signatures} />
      </div>
    </div>
  )
}
