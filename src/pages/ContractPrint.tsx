import { ArrowRight, Download, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ContractDocument } from '@/components/contract/ContractDocument';
import { Brand } from '@/components/brand/Brand';
import { Button, Spinner } from '@/components/ui/primitives';
import { getContract, getContractParties, getContractSignatures, getContractVersions } from '@/lib/api';
import { CONTRACT_STATUS } from '@/lib/constants';
import { buildContractDocx, downloadBlob } from '@/lib/docx';
import type { Contract, ContractParty, ContractPayload, ContractSignature } from '@/lib/types';

export default function ContractPrint() {
  const { id } = useParams();
  const [contract, setContract] = useState<Contract | null>(null);
  const [payload, setPayload] = useState<ContractPayload>({});
  const [signatures, setSignatures] = useState<ContractSignature[]>([]);
  const [parties, setParties] = useState<ContractParty[]>([]);
  const [hash, setHash] = useState<string | null>(null);
  const [version, setVersion] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const [c, versions, sigs, ps] = await Promise.all([
        getContract(id),
        getContractVersions(id),
        getContractSignatures(id),
        getContractParties(id),
      ]);
      const current = versions.find((v) => v.version === (c?.current_version ?? 1)) ?? versions[0];
      setContract(c);
      setPayload(current?.payload ?? {});
      setSignatures(sigs);
      setParties(ps);
      setHash(current?.sha256 ?? null);
      setVersion(current?.version ?? 1);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0f0d0c]">
        <Spinner />
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg text-ink">
        <p>قرارداد پیدا نشد.</p>
      </div>
    );
  }

  const names: Record<string, string> = {};
  parties.forEach((p) => {
    if (p.user_id) names[p.user_id] = p.full_name;
  });

  return (
    <div className="min-h-dvh bg-[#0d0c0b]">
      <div className="no-print sticky top-0 z-20 border-b border-white/10 bg-[#141210]/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Brand size="sm" />
            <span className="text-2xs text-ink-muted">نمای چاپ و PDF</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/contracts/${contract.id}`}>
              <Button size="sm" variant="ghost" leftIcon={<ArrowRight className="size-3.5" />}>
                بازگشت
              </Button>
            </Link>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Download className="size-3.5" />}
              onClick={async () => {
                const blob = await buildContractDocx(
                  payload,
                  { title: contract.title, reference: contract.reference_code, version, createdAt: contract.created_at, hash, signatures },
                  names,
                );
                downloadBlob(blob, `${contract.reference_code}-v${version}.docx`);
              }}
            >
              DOCX
            </Button>
            <Button size="sm" leftIcon={<Printer className="size-3.5" />} onClick={() => window.print()}>
              چاپ / ذخیره PDF
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-3 py-6 print:p-0">
        <div className="overflow-hidden rounded-lg bg-white p-2 shadow-2xl print:overflow-visible print:bg-transparent print:p-0 print:shadow-none">
          <ContractDocument
            payload={payload}
            meta={{
              title: contract.title,
              reference: contract.reference_code,
              version,
              createdAt: contract.created_at,
              statusLabel: CONTRACT_STATUS[contract.status].label,
              hash,
              signatures,
            }}
            signatureNames={names}
          />
        </div>
        <p className="no-print mx-auto mt-4 max-w-xl text-center text-[10px] leading-5 text-ink-muted">
          برای ذخیره به‌صورت PDF، در پنجره چاپ گزینه «Save as PDF» را انتخاب کنید. صفحه را در حالت A4 و با حاشیه
          پیش‌فرض چاپ کنید تا چیدمان فارسی حفظ شود.
        </p>
      </div>
    </div>
  );
}
