import { useRef, useState } from 'react'
import { ArrowLeft, Camera, Check, LockKeyhole, Mail, Phone, Settings, Target, Trash2, UserRound } from 'lucide-react'
import type { State } from './lib/leanTypes'
import { useLeanSync } from './hooks/useLeanSync'

type Props = { state: State; patch: (value: Partial<State>) => void; sync: ReturnType<typeof useLeanSync>; onExport: () => void; onImport: () => void }
type OtpChallenge = { factorId: string; challengeId: string; email: string }

async function imageData(file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.')
  const source = await createImageBitmap(file)
  const scale = Math.min(1, 512 / Math.max(source.width, source.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(source.width * scale)
  canvas.height = Math.round(source.height * scale)
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
  source.close()
  return canvas.toDataURL('image/jpeg', 0.78)
}

export function ProfileSection({ state, patch, sync, onExport, onImport }: Props) {
  const [page, setPage] = useState<'profile' | 'edit' | 'goals' | 'settings'>('profile')
  const [message, setMessage] = useState('')
  const user = sync.session?.user
  const email = user?.email ?? ''
  const metadata = user?.user_metadata ?? {}
  const name = String(metadata.full_name ?? metadata.name ?? email.split('@')[0] ?? 'Your profile')
  const avatar = String(metadata.avatar_data ?? '')
  const [busy, setBusy] = useState(false)
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null)
  const [otp, setOtp] = useState('')
  const [emailInput, setEmailInput] = useState(email)
  const [showDelete, setShowDelete] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [edit, setEdit] = useState({ name, phone: String(metadata.phone_number ?? ''), email, avatar })
  const [goalDraft, setGoalDraft] = useState(state.goals)
  const photoRef = useRef<HTMLInputElement>(null)

  const back = () => { setPage('profile'); setMessage(''); setChallenge(null) }
  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('')
    const saved = await sync.updateProfile({ full_name: edit.name.trim(), phone_number: edit.phone.trim(), avatar_data: edit.avatar })
    if (saved.error) { setMessage(saved.error); setBusy(false); return }
    if (edit.email.trim().toLowerCase() !== email.toLowerCase()) {
      const started = await sync.startEmailChange(edit.email.trim())
      if (started.error) setMessage(started.error)
      else setChallenge({ factorId: started.factorId!, challengeId: started.challengeId!, email: edit.email.trim() })
    } else { setMessage('Profile saved.'); }
    setBusy(false)
  }
  const beginEmailChange = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('')
    const started = await sync.startEmailChange(emailInput.trim())
    if (started.error) setMessage(started.error)
    else setChallenge({ factorId: started.factorId!, challengeId: started.challengeId!, email: emailInput.trim() })
    setBusy(false)
  }
  const verifyEmail = async (event: React.FormEvent) => {
    event.preventDefault(); if (!challenge) return
    setBusy(true); setMessage('')
    const result = await sync.finishEmailChange(challenge.email, challenge.factorId, challenge.challengeId, otp.trim())
    setMessage(result.error ?? result.notice ?? '')
    if (!result.error) { setChallenge(null); setOtp('') }
    setBusy(false)
  }
  const updatePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setMessage('')
    const form = new FormData(event.currentTarget)
    const result = await sync.updatePassword(String(form.get('current')), String(form.get('new')))
    setMessage(result.error ?? result.notice ?? '')
    if (!result.error) { event.currentTarget.reset(); setShowPassword(false) }
    setBusy(false)
  }

  if (page === 'edit') return <section className="profile-page"><button className="profile-back" onClick={back}><ArrowLeft size={17}/>Profile</button><header className="profile-page-title"><span className="eyebrow">YOUR ACCOUNT</span><h1>Edit profile</h1></header><form className="profile-edit-card card" onSubmit={challenge ? verifyEmail : saveProfile}>
    <div className="profile-photo-edit"><div className="profile-photo" style={edit.avatar ? { backgroundImage: `url(${edit.avatar})` } : undefined}>{!edit.avatar && (edit.name[0]?.toUpperCase() || <UserRound size={35}/>)}</div><button type="button" className="secondary-button" onClick={() => photoRef.current?.click()}><Camera size={15}/>Change picture</button><input ref={photoRef} type="file" accept="image/*" hidden onChange={async e => { const file=e.target.files?.[0]; if (!file) return; try { const avatar=await imageData(file); setEdit(current=>({...current,avatar})); setMessage('') } catch(error) { setMessage(error instanceof Error?error.message:'Could not read that image.') } e.currentTarget.value='' }}/></div>
    {challenge ? <><p className="profile-form-hint">Enter the SMS code sent to your account phone to authorize the email change to <b>{challenge.email}</b>.</p><label className="form-field">SMS verification code<input autoComplete="one-time-code" inputMode="numeric" required value={otp} onChange={e=>setOtp(e.target.value)}/></label></> : <div className="profile-fields"><label className="form-field">Full name<input autoComplete="name" required maxLength={100} value={edit.name} onChange={e=>setEdit({...edit,name:e.target.value})}/></label><label className="form-field">Phone number<input type="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={edit.phone} onChange={e=>setEdit({...edit,phone:e.target.value})}/><small>Use your country code for SMS verification.</small></label><label className="form-field">Email address<input type="email" autoComplete="email" required value={edit.email} onChange={e=>setEdit({...edit,email:e.target.value})}/><small>Email changes require a phone verification code.</small></label></div>}
    {message&&<p className={`profile-message ${message.includes('saved')||message.includes('Check your inbox')?'':'is-error'}`}>{message}</p>}<div className="profile-form-actions"><button type="button" className="secondary-button" onClick={back}>Cancel</button><button className="primary-button" disabled={busy}>{busy?'Please wait…':challenge?'Verify and continue':'Save profile'}</button></div>
  </form></section>

  if (page === 'goals') return <section className="profile-page"><button className="profile-back" onClick={back}><ArrowLeft size={17}/>Profile</button><header className="profile-page-title"><span className="eyebrow">YOUR TARGETS</span><h1>Update goals</h1><p>Choose daily nutrition targets that work for you.</p></header><form className="card profile-goals-card" onSubmit={e=>{e.preventDefault();patch({goals:goalDraft});setMessage('Goals saved.');setPage('profile')}}><div className="goal-grid">{(['calories','protein','carbs','fat'] as const).map((key,index)=><label className="goal-field" key={key}><span>{key}</span><div><input type="number" min="0" max="100000" value={goalDraft[key]} onChange={e=>setGoalDraft(current=>({...current,[key]:Math.max(0,Number(e.target.value)||0)}))}/><small>{index===0?'kcal':'g'}</small></div></label>)}</div><p className="profile-form-hint">Your updated goals save to your LEAN account.</p><div className="profile-form-actions"><button type="button" className="secondary-button" onClick={back}>Cancel</button><button className="primary-button"><Check size={15}/>Save goals</button></div></form></section>

  if (page === 'settings') return <section className="profile-page"><button className="profile-back" onClick={back}><ArrowLeft size={17}/>Profile</button><header className="profile-page-title"><span className="eyebrow">ACCOUNT</span><h1>Settings</h1></header><section className="card account-settings-card">
    <button className="account-setting-row" onClick={()=>{setShowPassword(v=>!v);setMessage('')}}><span className="account-setting-icon"><LockKeyhole size={18}/></span><span><b>Change password</b><small>Update your sign-in password</small></span><span className="setting-chevron">›</span></button>
    {showPassword&&<form className="account-setting-form" onSubmit={updatePassword}><label className="form-field">Current password<input name="current" type="password" autoComplete="current-password" required/></label><label className="form-field">New password<input name="new" type="password" autoComplete="new-password" minLength={8} required/></label><button className="primary-button" disabled={busy}>{busy?'Updating…':'Save password'}</button></form>}
    <button className="account-setting-row" onClick={()=>{setEmailInput(email);setChallenge(null);setMessage('')}}><span className="account-setting-icon"><Mail size={18}/></span><span><b>Change email</b><small>Verify with your phone number</small></span><span className="setting-chevron">›</span></button>
    <div className="account-setting-form"><p className="profile-form-hint"><Phone size={14}/> Phone verification is required before LEAN can request an email change.</p>{challenge?<form onSubmit={verifyEmail}><p className="profile-form-hint">Enter the SMS code sent to authorize <b>{challenge.email}</b>.</p><label className="form-field">SMS verification code<input autoComplete="one-time-code" inputMode="numeric" required value={otp} onChange={e=>setOtp(e.target.value)}/></label><button className="primary-button" disabled={busy}>{busy?'Verifying…':'Verify and continue'}</button></form>:<form className="change-email-form" onSubmit={beginEmailChange}><label className="form-field">New email address<input type="email" required value={emailInput} onChange={e=>setEmailInput(e.target.value)}/></label><button className="secondary-button" disabled={busy}>{busy?'Sending code…':'Send phone verification code'}</button></form>}</div>
    <button className="account-setting-row danger-setting" onClick={()=>setShowDelete(true)}><span className="account-setting-icon"><Trash2 size={18}/></span><span><b>Delete account</b><small>Permanently delete your LEAN account and synced data</small></span><span className="setting-chevron">›</span></button>
    {message&&<p className={`profile-message ${message.includes('Check your inbox')?'':'is-error'}`}>{message}</p>}
  </section><section className="card settings-card profile-data-tools"><div className="settings-title"><span className="settings-icon"><Settings size={19}/></span><div><h2>App data</h2><p>Download or restore a copy of your LEAN data.</p></div></div><div className="backup-actions"><button className="secondary-button" onClick={onExport}>Download backup</button><button className="secondary-button" onClick={onImport}>Restore backup</button></div><p className="settings-footnote">Direct Apple Health access is unavailable to standard web apps.</p></section>
    {showDelete&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&!busy&&setShowDelete(false)}><section className="modal delete-account-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title"><span className="delete-account-icon"><Trash2 size={21}/></span><h2 id="delete-account-title">Delete your account?</h2><p>This permanently removes your LEAN account, saved plans, and synced tracking data. This cannot be undone.</p>{message&&<p className="profile-message is-error">{message}</p>}<div className="modal-actions"><button className="secondary-button" disabled={busy} onClick={()=>setShowDelete(false)}>Cancel</button><button className="danger-button" disabled={busy} onClick={async()=>{setBusy(true);setMessage('');const result=await sync.deleteAccount();if(result.error){setMessage(`Account deletion failed: ${result.error}`);setBusy(false)}else{setShowDelete(false);setBusy(false)}}}>{busy?'Deleting…':'Delete account'}</button></div></section></div>}
  </section>

  return <section className="profile-page"><header className="profile-page-title profile-home-heading"><span className="eyebrow">YOUR ACCOUNT</span><h1>Profile</h1></header><section className="card profile-home-card"><div className="profile-photo" style={avatar?{backgroundImage:`url(${avatar})`}:undefined}>{!avatar&&(name[0]?.toUpperCase()||<UserRound size={38}/>)}</div><h2>{name}</h2><button className="profile-text-button" onClick={()=>{setEdit({name,phone:String(metadata.phone_number??''),email,avatar});setMessage('');setPage('edit')}}>Edit profile</button><div className="profile-home-actions"><button className="primary-button" onClick={()=>{setMessage('');setPage('goals')}}><Target size={17}/>Update Goals</button><button className="secondary-button" onClick={()=>{setEmailInput(email);setMessage('');setPage('settings')}}><Settings size={17}/>Settings</button><button className="signout-button" onClick={async()=>{setBusy(true);const result=await sync.signOut();if(result.error)setMessage(result.error);setBusy(false)}} disabled={busy}>Sign out</button></div>{message&&<p className="profile-message is-error">{message}</p>}</section></section>
}
