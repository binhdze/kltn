import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Building2, Contact, Save, Wallet, Bell } from 'lucide-react';
import { Button } from '../../components/common';
import { partnerService } from '../../services/api';

const BUSINESS_FIELDS = [
  { name: 'companyName', label: 'Tên doanh nghiệp', maxLength: 200, required: true },
  { name: 'city', label: 'Tỉnh / thành phố', maxLength: 100 },
  { name: 'address', label: 'Địa chỉ', maxLength: 500 },
  { name: 'website', label: 'Website', type: 'url', pattern: 'https?://.+', maxLength: 255, placeholder: 'https://example.com' },
  { name: 'description', label: 'Giới thiệu doanh nghiệp', maxLength: 2000, multiline: true },
];

const CONTACT_FIELDS = [
  { name: 'representativeName', label: 'Tên người đại diện', maxLength: 120, required: true },
  { name: 'representativePhone', label: 'Số điện thoại người đại diện', type: 'tel', maxLength: 20, required: true },
  { name: 'representativeEmail', label: 'Email người đại diện', type: 'email', maxLength: 160 },
  { name: 'hotline', label: 'Hotline', type: 'tel', maxLength: 20 },
];

const FIELDS = [...BUSINESS_FIELDS, ...CONTACT_FIELDS];
const INPUT_STYLE = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100';

const formFrom = (profile) => Object.fromEntries(FIELDS.map(({ name }) => [name, profile[name] || '']));

function ProfileField({ field, value, onChange }) {
  const props = {
    name: field.name,
    value,
    onChange: (event) => onChange(field.name, event.target.value),
    placeholder: field.placeholder,
    className: INPUT_STYLE,
    maxLength: field.maxLength,
    required: field.required,
  };
  return (
    <label className={'grid gap-1.5 text-sm font-medium text-gray-700' + (field.multiline ? ' sm:col-span-2' : '')}>
      {field.label}
      {field.multiline ? <textarea {...props} rows={4} /> : <input {...props} type={field.type || 'text'} pattern={field.pattern} />}
    </label>
  );
}

export default function PartnerSettings() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    partnerService.getCurrentPartner().then((response) => {
      if (!active) return;
      if (!response.success || !response.data?.publicId) {
        setMessage({ error: response.error || 'Không tải được hồ sơ đối tác.' });
        return;
      }
      setProfile(response.data);
      setForm(formFrom(response.data));
    });
    return () => { active = false; };
  }, [attempt]);

  const change = (name, value) => {
    setMessage(null);
    setForm((current) => ({ ...current, [name]: value }));
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    const payload = Object.fromEntries(FIELDS.map(({ name }) => [name, form[name].trim()]));
    if (FIELDS.some(({ name, required }) => required && !payload[name])) {
      setMessage({ error: 'Vui lòng điền tên doanh nghiệp và thông tin người đại diện.' });
      return;
    }
    if (['representativePhone', 'hotline'].some((name) => payload[name] && !/^[+0-9 .()-]*[0-9][+0-9 .()-]*$/.test(payload[name]))) {
      setMessage({ error: 'Vui lòng kiểm tra số điện thoại và hotline.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const response = await partnerService.updateCurrentPartner(payload);
      if (!response.success || !response.data?.publicId) {
        setMessage({ error: response.error || 'Không lưu được hồ sơ đối tác.' });
        return;
      }
      setProfile(response.data);
      setForm(formFrom(response.data));
      setMessage({ success: 'Đã lưu thông tin đối tác.' });
    } finally {
      setSaving(false);
    }
  };

  const dirty = form && profile && FIELDS.some(({ name }) => form[name] !== (profile[name] || ''));

  return (
    <main className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Cài đặt đối tác</h1>
        <p className="mt-1 text-sm text-gray-600">Quản lý hồ sơ doanh nghiệp và thông tin liên hệ.</p>
      </header>
      {!form ? (
        <section className="rounded-2xl border bg-white p-6">
          {message?.error ? (
            <>
              <p role="alert" className="text-red-700">{message.error}</p>
              <Button variant="outline" className="mt-3" onClick={() => { setMessage(null); setAttempt((value) => value + 1); }}>Thử lại</Button>
            </>
          ) : <p role="status" className="text-gray-600">Đang tải hồ sơ đối tác…</p>}
        </section>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <fieldset disabled={saving} className="space-y-4">
            <section className="rounded-2xl border bg-white p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-semibold"><Building2 size={19} className="text-blue-700" /> Doanh nghiệp</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {BUSINESS_FIELDS.map((field) => <ProfileField key={field.name} field={field} value={form[field.name]} onChange={change} />)}
                <label className="grid gap-1.5 text-sm font-medium text-gray-700">
                  Mã số thuế
                  <input readOnly value={profile.taxCode || ''} placeholder="Chưa cung cấp" className={INPUT_STYLE + ' bg-gray-50 text-gray-500'} />
                </label>
              </div>
            </section>
            <section className="rounded-2xl border bg-white p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-semibold"><Contact size={19} className="text-blue-700" /> Thông tin liên hệ</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {CONTACT_FIELDS.map((field) => <ProfileField key={field.name} field={field} value={form[field.name]} onChange={change} />)}
              </div>
            </section>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={!dirty || saving} isLoading={saving}><Save size={16} className="mr-2" /> Lưu thay đổi</Button>
            {dirty && <Button type="button" variant="outline" disabled={saving} onClick={() => { setForm(formFrom(profile)); setMessage(null); }}>Bỏ thay đổi</Button>}
            {message?.error && <p role="alert" className="text-sm text-red-700">{message.error}</p>}
            {message?.success && <p role="status" className="text-sm text-green-700">{message.success}</p>}
          </div>
        </form>
      )}
      <nav className="grid gap-3 sm:grid-cols-2" aria-label="Quản lý đối tác">
        {[
          ['/partner/payouts', 'Rút tiền và tài khoản nhận tiền', Wallet],
          ['/partner/notifications', 'Thông báo đối tác', Bell],
        ].map(([url, title, Icon]) => (
          <Link key={url} to={url} className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-blue-700 hover:border-blue-300">
            <Icon size={18} />{title}<ArrowUpRight size={16} className="ml-auto" />
          </Link>
        ))}
      </nav>
    </main>
  );
}
