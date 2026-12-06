import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileSignature,
  FileText,
  History,
  Link2,
  Lock,
  PenLine,
  Printer,
  ShieldCheck,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ContractDocument } from '@/components/contract/ContractDocument';
import { DualProgress, Stamp } from '@/components/motion';
import { Callout, ConfirmDialog, Modal, useToast } from '@/components/ui/feedback';
import { ContractStatusBadge, CopyButton, EmptyState, PageHeader, PixelAvatar, Tabs, VerificationStatusBadge } from '@/components/ui/display';
import { Badge, Button, Card, Checkbox, Field, Input, Separator, Spinner } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import {
  createInvitation,
  getContract,
  getContractEvents,
  getContractParties,
  getContractSignatures,
  getContractVersions,
  listInvitations,
  revokeInvitation,
  signContract,
  signedUrl,
} from '@/lib/api';
import { CONTRACT_STATUS, CONSENT_VERSION, INVITATION_TTL_HOURS, PARTY_ROLE_LABELS } from '@/lib/constants';
import { buildContractDocx, downloadBlob } from '@/lib/docx';
import { BUCKETS, supabase } from '@/lib/supabase';
import type { Contract, ContractEvent, ContractInvitation, ContractParty, ContractPayload, ContractSignature, ContractVersion } from '@/lib/types';
import { daysLeft, declarationText, faDate, faDateTime, faNum, formatMoney, normalizeFaName, relativeTime } from '@/lib/utils';

type TabKey = 'overview' | 'document' | 'signatures' | 'activity';

export default function ContractDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile, verification, adminRole } = useAuth();
  const { push } = useToast();

  const [contract, setContract] = useState<Contract | null>(null);
  const [versions, setVersions] = useState<ContractVersion[]>([]);
  const [parties, setParties] = useState<ContractParty[]>([]);
  const [signatures, setSignatures] = useState<ContractSignature[]>([]);
  const [invitations, setInvitations] = useState<ContractInvitation[]>([]);
  const [events, setEvents] = useState<ContractEvent[]>([]);
  const [dispatcherStatus, setDispatcherStatus] = useState<Record<string, string>>({});
  const [signerNames, setSignerNames] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [newInvite, setNewInvite] = useState<{ token: string; expires_at: string } | null>(null);
  const [signOpen, setSignOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [declaredName, setDeclaredName] = useState('');
  const [signing, setSigning] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [c, v, p, s, inv, ev] = await Promise.all([
        getContract(id),
        getContractVersions(id),
        getContractParties(id),
        getContractSignatures(id),
        listInvitations(id),
        getContractEvents(id),
      ]);
      setContract(c);
      setVersions(v);
      setParties(p);
      setSignatures(s);
      setInvitations(inv);
      setEvents(ev);

      // Resolve display names for signers (profiles are readable only for own row + admins,
      // so we fall back to the contract party names supplied in the document payload).
      const names: Record<string, string> = {};
      p.forEach((party) => {
        if (party.user_id) names[party.user_id] = party.full_name;
      });
      setSignerNames(names);

      // Second party verification states (only visible through the safe contract RPC view)
      const partyUsers = p.map((x) => x.user_id).filter(Boolean) as string[];
      if (partyUsers.length) {
        const { data } = await supabase.rpc('contract_party_status', { p_contract_id: id });
        if (Array.isArray(data)) {
          const map: Record<string, string> = {};
          (data as { user_id: string; identity_status: string }[]).forEach((row) => {
            map[row.user_id] = row.identity_status;
          });
          setDispatcherStatus(map);
        }
      }
      setInviteEmail((prev) => prev || (p.find((x) => x.role === 'second_party')?.email ?? ''));
      setInviteName((prev) => prev || (p.find((x) => x.role === 'second_party')?.full_name ?? ''));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بارگذاری قرارداد ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const currentVersion = useMemo(
    () => versions.find((v) => v.version === (contract?.current_version ?? 1)) ?? versions[0] ?? null,
    [versions, contract],
  );
  const payload: ContractPayload = currentVersion?.payload ?? {};
  const myRole = useMemo(() => {
    const mine = parties.find((p) => p.user_id === user?.id);
    return mine?.role ?? (contract?.created_by === user?.id ? 'first_party' : null);
  }, [parties, user, contract]);
  const verifyStatus = verification?.status ?? 'not_started';
  const mySigned = signatures.some((s) => s.contract_version_id === currentVersion?.id && s.signer_id === user?.id);
  const secondJoined = parties.some((p) => p.role === 'second_party' && p.user_id);
  const bothSigned = ['first_party', 'second_party'].every((role) => signatures.some((s) => s.contract_version_id === currentVersion?.id && s.party_role === role));

  const myParty = useMemo(() => parties.find((p) => p.user_id === user?.id) ?? null, [parties, user]);
  const signerName = useMemo(() => {
    const fromParty = (myParty?.full_name ?? '').trim();
    const fromProfile = `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim();
    return fromParty || fromProfile;
  }, [myParty, profile]);
  const declaration = declarationText(signerName || '……', contract?.reference_code ?? '……');
  const nameMatches = Boolean(declaredName.trim()) && normalizeFaName(declaredName) === normalizeFaName(signerName);

  const canInvite =
    myRole === 'first_party' &&
    verifyStatus === 'approved' &&
    !secondJoined &&
    !['completed', 'cancelled'].includes(contract?.status ?? '');
  const canSign =
    Boolean(contract) &&
    ['awaiting_signature', 'awaiting_second_party', 'in_review'].includes(contract?.status ?? '') &&
    secondJoined &&
    Boolean(myRole) &&
    !mySigned &&
    Boolean(currentVersion) &&
    !currentVersion?.is_locked;

  const createLink = async () => {
    if (!id) return;
    setInviteLoading(true);
    setError(null);
    try {
      const res = await createInvitation({
        contractId: id,
        email: inviteEmail.trim(),
        fullName: inviteName.trim(),
        expiresHours: INVITATION_TTL_HOURS,
      });
      setNewInvite({ token: res.token, expires_at: res.expires_at });
      await load();
      push({ kind: 'success', title: 'لینک دعوت ساخته شد', description: 'لینک را برای طرف دوم ارسال کنید.' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ساخت لینک دعوت ناموفق بود.');
    } finally {
      setInviteLoading(false);
    }
  };

  const doSign = async () => {
    if (!id || !currentVersion || !contract) return;
    setSigning(true);
    setError(null);
    try {
      const res = await signContract(id, currentVersion.id, CONSENT_VERSION, declaredName.trim());
      await load();
      setSignOpen(false);
      setConsent(false);
      setDeclaredName('');
      push({
        kind: 'success',
        title: res.completed ? 'قرارداد نهایی شد' : 'تأیید شما ثبت شد',
        description: res.completed ? 'هر دو طرف همان نسخه را تأیید کردند.' : 'در انتظار تأیید طرف دیگر هستید.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت تأیید ناموفق بود.');
    } finally {
      setSigning(false);
    }
  };

  const downloadDocx = async () => {
    if (!contract || !currentVersion) return;
    setDownloading(true);
    try {
      const blob = await buildContractDocx(
        payload,
        {
          title: contract.title,
          reference: contract.reference_code,
          version: currentVersion.version,
          createdAt: contract.created_at,
          hash: currentVersion.sha256,
          signatures,
        },
        signerNames,
      );
      downloadBlob(blob, `${contract.reference_code}-v${currentVersion.version}.docx`);
      push({ kind: 'success', title: 'فایل DOCX آماده شد' });
    } catch (err) {
      push({ kind: 'error', title: 'تولید DOCX ناموفق بود', description: err instanceof Error ? err.message : undefined });
    } finally {
      setDownloading(false);
    }
  };

  const openIdentityDoc = async (party: ContractParty) => {
    if (!adminRole || !party.user_id) return;
    const { data } = await supabase
      .from('verification_documents')
      .select('storage_path, kind')
      .eq('user_id', party.user_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data?.storage_path) {
      const url = await signedUrl(BUCKETS.identity, data.storage_path, 90);
      window.open(url, '_blank', 'noopener');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="size-6" />
      </div>
    );
  }

  if (!contract) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          title="قرارداد پیدا نشد"
          description="ممکن است حذف شده باشد یا دسترسی به آن را نداشته باشید."
          action={
            <Link to="/contracts">
              <Button variant="secondary">بازگشت به قراردادها</Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const isEditable = contract.status === 'draft' && myRole === 'first_party';

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/contracts" className="mb-4 inline-flex items-center gap-1.5 text-2xs text-ink-muted transition hover:text-ink">
        <ArrowRight className="size-3.5" /> قراردادهای من
      </Link>

      <PageHeader
        title={contract.title}
        description={`${contract.contract_templates?.title ?? 'قرارداد سفارشی'} · شماره سند ${contract.reference_code}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ContractStatusBadge status={contract.status} />
            {isEditable && (
              <Button size="sm" variant="secondary" leftIcon={<PenLine className="size-3.5" />} onClick={() => navigate(`/contracts/new?draft=${contract.id}`)}>
                ادامه ویرایش
              </Button>
            )}
            <Button size="sm" variant="outline" leftIcon={<Printer className="size-3.5" />} onClick={() => navigate(`/contracts/${contract.id}/print`)}>
              چاپ / PDF
            </Button>
            <Button size="sm" variant="secondary" loading={downloading} leftIcon={<Download className="size-3.5" />} onClick={downloadDocx}>
              DOCX
            </Button>
          </div>
        }
      />

      <Tabs
        className="mb-4"
        tabs={[
          { key: 'overview', label: 'نمای کلی' },
          { key: 'document', label: 'سند قرارداد' },
          { key: 'signatures', label: `تأییدها (${faNum(signatures.length)})` },
          { key: 'activity', label: 'فعالیت' },
        ]}
        value={tab}
        onChange={(k) => setTab(k as TabKey)}
      />

      {error && <Callout tone="danger" className="mb-4">{error}</Callout>}

      {tab === 'overview' && (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-2xs text-ink-muted">وضعیت تأیید نسخه {faNum(currentVersion?.version ?? contract.current_version)}</p>
              <Badge tone={bothSigned ? 'success' : 'neutral'}>
                {faNum(signatures.filter((s) => s.contract_version_id === currentVersion?.id).length)} از ۲
              </Badge>
            </div>
            <DualProgress
              first={signatures.some((s) => s.contract_version_id === currentVersion?.id && s.party_role === 'first_party')}
              second={signatures.some((s) => s.contract_version_id === currentVersion?.id && s.party_role === 'second_party')}
            />
          </Card>
          {/* Status banner */}
          {contract.status === 'completed' ? (
            <div className="relative overflow-hidden rounded-3xl border border-ok/25 bg-ok/[0.06] p-5">
              <Stamp className="absolute left-4 top-4 hidden sm:block" />
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-ok" />
                <div>
                  <p className="font-display text-[15px] font-bold text-ink">این قرارداد نهایی شده است</p>
                  <p className="mt-1 text-[12px] leading-6 text-ink-secondary">
                    نسخه {faNum(contract.current_version)} توسط هر دو طرف تأیید شده و غیرقابل تغییر است. سند را
                    می‌توانید از تب «سند قرارداد» دریافت کنید.
                  </p>
                  <p className="mt-2 text-[10px] text-ink-muted">تاریخ نهایی‌سازی: {faDateTime(contract.completed_at)}</p>
                </div>
              </div>
            </div>
          ) : contract.status === 'awaiting_signature' ? (
            <div className="rounded-3xl border border-accent/25 bg-accent/[0.07] p-5">
              <div className="flex items-start gap-3">
                <FileSignature className="mt-0.5 size-5 shrink-0 text-accent-soft" />
                <div className="flex-1">
                  <p className="font-display text-[15px] font-bold text-ink">نسخه نهایی آماده تأیید شماست</p>
                  <p className="mt-1 text-[12px] leading-6 text-ink-secondary">
                    هر دو طرف احراز هویت شده‌اند. لطفاً سند را با دقت مطالعه و سپس تأیید الکترونیکی کنید.
                  </p>
                  {!mySigned ? (
                    <Button size="sm" className="mt-3" leftIcon={<PenLine className="size-3.5" />} onClick={() => setSignOpen(true)}>
                      تأیید الکترونیکی نسخه {faNum(contract.current_version)}
                    </Button>
                  ) : (
                    <Badge tone="success" className="mt-3">شما این نسخه را تأیید کرده‌اید</Badge>
                  )}
                </div>
              </div>
            </div>
          ) : contract.status === 'awaiting_second_party' ? (
            <Callout tone="warning" title="منتظر طرف دوم قرارداد">
              {canInvite
                ? 'لینک دعوت را برای طرف دوم بفرستید تا ثبت‌نام و احراز هویت را کامل کند.'
                : 'طرف دوم باید ثبت‌نام و احراز هویت خود را تکمیل کند تا مرحله تأیید نهایی باز شود.'}
            </Callout>
          ) : contract.status === 'in_review' ? (
            <Callout tone="info" title="در انتظار احراز هویت طرف اول">
              برای ادامه، احراز هویت خود را تکمیل کنید.{' '}
              <Link to="/verification" className="text-accent-soft underline-offset-4 hover:underline">
                رفتن به احراز هویت
              </Link>
            </Callout>
          ) : null}

          {/* Parties */}
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[15px] font-bold text-ink">طرفین قرارداد</h2>
              {canSign && <Badge tone="accent">آماده تأیید</Badge>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['first_party', 'second_party'] as const).map((role) => {
                const party = parties.find((p) => p.role === role);
                const status = party?.user_id ? dispatcherStatus[party.user_id] ?? (party.user_id === user?.id ? verifyStatus : 'not_started') : null;
                return (
                  <div key={role} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <div className="flex items-center gap-2.5">
                      <PixelAvatar seed={party?.user_id ?? `${role}-${contract.id}`} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-ink">
                          {payload.parties?.[role === 'first_party' ? 'first' : 'second']?.full_name || party?.full_name || 'در انتظار'}
                        </p>
                        <p className="text-[10px] text-ink-muted">
                          {PARTY_ROLE_LABELS[role]} · {payload.parties?.[role === 'first_party' ? 'first' : 'second']?.role_title || '—'}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {status ? (
                        <VerificationStatusBadge status={status as never} />
                      ) : (
                        <Badge tone="neutral">هنوز نپیوسته</Badge>
                      )}
                      {signatures.some((s) => s.party_role === role && s.contract_version_id === currentVersion?.id) && (
                        <Badge tone="success" dot>تأیید شده</Badge>
                      )}
                      {adminRole && party?.user_id && (
                        <button onClick={() => openIdentityDoc(party)} className="text-[10px] text-accent-soft hover:text-accent">
                          مشاهده مدرک (مدیر)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Invitation */}
          {myRole === 'first_party' && !secondJoined && contract.status !== 'completed' && (
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[15px] font-bold text-ink">دعوت طرف دوم</h2>
                  <p className="mt-1 text-[12px] leading-6 text-ink-secondary">
                    {verifyStatus === 'approved'
                      ? 'احراز هویت شما تأیید شده است. لینک اختصاصی بسازید و برای طرف دوم بفرستید.'
                      : 'پس از تأیید احراز هویت شما، امکان ساخت لینک دعوت فعال می‌شود.'}
                  </p>
                </div>
                <Button size="sm" disabled={!canInvite} onClick={() => setInviteOpen(true)} leftIcon={<UserPlus className="size-3.5" />}>
                  ساخت لینک دعوت
                </Button>
              </div>

              {invitations.length > 0 && (
                <div className="mt-4 space-y-2">
                  {invitations.map((inv) => {
                    const expired = new Date(inv.expires_at).getTime() < Date.now();
                    const state = inv.revoked_at ? 'لغو شده' : inv.used_at ? 'استفاده شده' : expired ? 'منقضی شده' : 'فعال';
                    return (
                      <div key={inv.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] text-ink">{inv.email || 'بدون ایمیل'}</p>
                          <p className="text-[10px] text-ink-muted">
                            انقضا: {faDateTime(inv.expires_at)} · {state}
                          </p>
                        </div>
                        {!inv.revoked_at && !inv.used_at && !expired && (
                          <button
                            onClick={() => setConfirmRevoke(inv.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[10px] text-ink-muted transition hover:border-danger/40 hover:text-danger"
                          >
                            <XCircle className="size-3" /> لغو
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

          {/* Financial + summary */}
          <Card className="p-5">
            <h2 className="mb-3 font-display text-[15px] font-bold text-ink">خلاصه قرارداد</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <SummaryRow label="مبلغ قرارداد" value={formatMoney(payload.financial?.amount, payload.financial?.currency)} />
              <SummaryRow label="پیش‌پرداخت" value={formatMoney(payload.financial?.deposit, payload.financial?.currency)} />
              <SummaryRow label="مهلت تحویل" value={payload.deadline ? faDate(payload.deadline) : '—'} />
              <SummaryRow label="بازبینی‌ها" value={payload.revisions ? faNum(payload.revisions) : '—'} />
              <SummaryRow label="نسخه فعلی" value={faNum(contract.current_version)} />
              <SummaryRow label="ایجاد" value={faDate(contract.created_at)} />
            </div>
          </Card>

          {/* Identity CTA */}
          {verifyStatus !== 'approved' && contract.status !== 'draft' && (
            <Callout tone="accent" title="احراز هویت شما تکمیل نشده است">
              برای تأیید نهایی قرارداد، باید هویت شما توسط کارشناس تأیید شود.
              <div className="mt-2">
                <Link to="/verification" className="text-accent-soft underline-offset-4 hover:underline">
                  مشاهده وضعیت احراز هویت
                </Link>
              </div>
            </Callout>
          )}
        </div>
      )}

      {tab === 'document' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-surface/60 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-2xs text-ink-secondary">
              <Lock className="size-3.5 text-ink-muted" />
              {currentVersion?.is_locked ? 'این نسخه تأیید شده و غیرقابل تغییر است.' : 'نسخه فعلی؛ پس از تأیید هر دو طرف قفل می‌شود.'}
            </div>
            {currentVersion?.sha256 && (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-ink-muted">
                اثر انگشت: <span className="num" dir="ltr">{currentVersion.sha256.slice(0, 16)}…</span>
              </span>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#efe9e3] p-3">
            <ContractDocument
              payload={payload}
              meta={{
                title: contract.title,
                reference: contract.reference_code,
                version: currentVersion?.version ?? contract.current_version,
                createdAt: contract.created_at,
                statusLabel: CONTRACT_STATUS[contract.status].label,
                hash: currentVersion?.sha256,
                signatures,
              }}
              signatureNames={signerNames}
              compact
            />
          </div>
        </div>
      )}

      {tab === 'signatures' && (
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-[15px] font-bold text-ink">تأییدهای الکترونیکی</h2>
              <Badge tone={bothSigned ? 'success' : 'neutral'}>
                {faNum(signatures.filter((s) => s.contract_version_id === currentVersion?.id).length)} از ۲
              </Badge>
            </div>
            {signatures.length > 0 && (
              <DualProgress
                className="mb-3"
                first={signatures.some((s) => s.contract_version_id === currentVersion?.id && s.party_role === 'first_party')}
                second={signatures.some((s) => s.contract_version_id === currentVersion?.id && s.party_role === 'second_party')}
              />
            )}
            {signatures.length === 0 ? (
              <EmptyState icon={FileSignature} title="هنوز تأییدی ثبت نشده" description="پس از احراز هویت هر دو طرف، امکان تأیید نسخه نهایی فعال می‌شود." compact />
            ) : (
              <div className="space-y-2">
                {signatures.map((s) => (
                  <div key={s.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-medium text-ink">
                          {signerNames[s.signer_id] ?? 'کاربر'} — {PARTY_ROLE_LABELS[s.party_role]}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-muted">زمان ثبت سرور: {faDateTime(s.signed_at)} · نسخه {faNum(s.contract_version)}</p>
                      </div>
                      <Badge tone="success" dot>معتبر</Badge>
                    </div>
                    <p className="mt-2 break-all font-mono text-[9px] leading-4 text-ink-muted" dir="ltr">
                      SHA-256: {s.document_hash}
                    </p>
                    {s.declaration_text && (
                      <p className="mt-2 rounded-lg border border-white/[0.06] bg-black/20 p-2 text-[10px] leading-6 text-ink-secondary">
                        {s.declaration_text}
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-ink-muted">
                      نسخه رضایت: {s.consent_version}
                      {s.declared_name ? ` · نام اعلام‌شده: ${s.declared_name}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {canSign && (
              <Button
                className="mt-4"
                leftIcon={<PenLine className="size-4" />}
                onClick={() => {
                  setDeclaredName('');
                  setConsent(false);
                  setSignOpen(true);
                }}
              >
                تأیید نسخه {faNum(currentVersion?.version ?? 1)}
              </Button>
            )}
          </Card>
          <Callout tone="info" title="درباره تأیید الکترونیکی">
            تأیید شما همراه با اثر انگشت SHA-256 سند و زمان ثبت‌شده توسط سرور نگهداری می‌شود. این تأیید امضای
            دیجیتال دارای گواهی رسمی نیست.
          </Callout>
        </div>
      )}

      {tab === 'activity' && (
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[15px] font-bold text-ink">
            <History className="size-4 text-ink-muted" /> تاریخچه رویدادها
          </h2>
          {events.length === 0 ? (
            <p className="text-2xs text-ink-muted">رویدادی ثبت نشده است.</p>
          ) : (
            <ul className="space-y-3">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent/70" />
                  <div>
                    <p className="text-[12px] text-ink-secondary">{e.message}</p>
                    <p className="text-[10px] text-ink-muted">{relativeTime(e.created_at)} · {faDateTime(e.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {/* Invite modal */}
      <Modal
        open={inviteOpen}
        onClose={() => {
          setInviteOpen(false);
          setNewInvite(null);
        }}
        title="دعوت طرف دوم"
        description="یک لینک امن، یک‌بارمصرف و زمان‌دار برای پیوستن طرف دوم بسازید."
        footer={
          newInvite ? (
            <Button onClick={() => setInviteOpen(false)}>بستن</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setInviteOpen(false)} disabled={inviteLoading}>
                انصراف
              </Button>
              <Button onClick={createLink} loading={inviteLoading} leftIcon={<Link2 className="size-4" />}>
                ساخت لینک
              </Button>
            </>
          )
        }
      >
        {newInvite ? (
          <div className="space-y-3">
            <Callout tone="success" title="لینک دعوت آماده است">
              این لینک فقط یک بار نمایش داده می‌شود. آن را کپی و برای طرف دوم ارسال کنید.
            </Callout>
            <div className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="break-all text-[11px] text-ink-secondary" dir="ltr">
                {`${window.location.origin}${import.meta.env.BASE_URL}invite/${newInvite.token}`}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <CopyButton value={`${window.location.origin}${import.meta.env.BASE_URL}invite/${newInvite.token}`} label="کپی لینک" size="md" />
              <span className="text-[10px] text-ink-muted">انقضا: {faDate(newInvite.expires_at)}</span>
            </div>
            <p className="text-[10px] leading-5 text-ink-muted">
              توکن دعوت به‌صورت هش ذخیره می‌شود؛ پس از بسته شدن این پنجره، فقط می‌توانید لینک جدید بسازید.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="نام طرف دوم" required>
              <Input value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder={payload.parties?.second?.full_name || 'نام طرف دوم'} />
            </Field>
            <Field label="ایمیل طرف دوم" required hint="برای پیگیری و ارتباط">
              <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} dir="ltr" className="text-left" placeholder="contractor@example.com" />
            </Field>
            <Callout tone="info">
              لینک پس از {faNum(INVITATION_TTL_HOURS)} ساعت منقضی می‌شود و فقط یک بار قابل استفاده است. طرف دوم
              باید احراز هویت خود را جداگانه انجام دهد.
            </Callout>
          </div>
        )}
      </Modal>

      {/* Sign modal */}
      <Modal
        open={signOpen}
        onClose={() => setSignOpen(false)}
        title={`تأیید الکترونیکی نسخه ${faNum(currentVersion?.version ?? 1)}`}
        description="با تأیید، اعلام می‌کنید سند را کامل خوانده‌اید و با آن موافقید."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSignOpen(false)} disabled={signing}>
              انصراف
            </Button>
            <Button
              onClick={doSign}
              loading={signing}
              disabled={!consent || !nameMatches || !signerName}
              leftIcon={<CheckCircle2 className="size-4" />}
            >
              امضا و ثبت تأیید
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-accent/25 bg-accent/[0.06] p-4">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-accent-soft">
              <FileSignature className="size-4" /> بیانیه تأیید
            </div>
            <p className="text-[13px] leading-7 text-ink">{declaration}</p>
            <p className="mt-2 text-[10px] text-ink-muted">
              نسخه بیانیه {CONSENT_VERSION} — همین متن با نام و کد قرارداد در پرونده امضا ذخیره می‌شود.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11px] leading-6 text-ink-secondary">
            <p>شماره سند: <span className="num text-ink" dir="ltr">{contract.reference_code}</span></p>
            <p>نسخه: <span className="num text-ink">{faNum(currentVersion?.version ?? 1)}</span></p>
            <p className="break-all">اثر انگشت سند: <span className="font-mono text-[9px]" dir="ltr">{currentVersion?.sha256 ?? '—'}</span></p>
          </div>

          {signerName ? (
            <Field
              label="نام و نام خانوادگی خود را برای امضا بنویسید"
              required
              error={declaredName.trim() && !nameMatches ? 'این نام با نام ثبت‌شده شما یکسان نیست.' : null}
              hint="نام باید دقیقاً با نام ثبت‌شده در قرارداد یا پروفایل شما مطابقت داشته باشد؛ سرور آن را بررسی می‌کند."
            >
              <Input
                value={declaredName}
                onChange={(e) => setDeclaredName(e.target.value)}
                placeholder={signerName}
                invalid={Boolean(declaredName.trim()) && !nameMatches}
                autoComplete="off"
              />
            </Field>
          ) : (
            <Callout tone="warning" icon={<AlertTriangle className="size-4" />} title="نام شما ثبت نشده است">
              برای امضا باید نام و نام خانوادگی شما در پروفایل یا قرارداد ثبت شده باشد.
              <div className="mt-2">
                <Link to="/profile" className="text-accent-soft underline-offset-4 hover:underline">
                  تکمیل پروفایل
                </Link>
              </div>
            </Callout>
          )}

          <Checkbox
            checked={consent}
            onChange={setConsent}
            label="بیانیه بالا را می‌پذیرم."
            description={`نسخه رضایت: ${CONSENT_VERSION} — زمان تأیید توسط سرور پیمانو ثبت می‌شود.`}
          />
          <Callout tone="warning" icon={<AlertTriangle className="size-4" />}>
            پس از تأیید هر دو طرف، این نسخه غیرقابل تغییر می‌شود. برای تغییر لازم است نسخه جدیدی ساخته شود.
          </Callout>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmRevoke)}
        onClose={() => setConfirmRevoke(null)}
        onConfirm={async () => {
          if (confirmRevoke) {
            await revokeInvitation(confirmRevoke);
            setConfirmRevoke(null);
            await load();
            push({ kind: 'success', title: 'لینک دعوت لغو شد' });
          }
        }}
        title="لغو لینک دعوت"
        description="این لینک دیگر قابل استفاده نخواهد بود. می‌توانید لینک جدید بسازید."
        confirmLabel="لغو لینک"
        destructive
      />
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
      <span className="text-[11px] text-ink-muted">{label}</span>
      <span className="text-[12px] font-medium text-ink">{value}</span>
    </div>
  );
}
