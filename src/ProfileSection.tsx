import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Camera, Check, LockKeyhole, Settings, Target, Trash2, TrendingUp, UserRound } from 'lucide-react'
import type { State } from './lib/leanTypes'
import { useLeanSync } from './hooks/useLeanSync'

type Props = { state: State; patch: (value: Partial<State>) => void; sync: ReturnType<typeof useLeanSync>; onProgress: () => void }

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

export function ProfileSection({ state, patch, sync, onProgress }: Props) {
  const [page, setPage] = useState<'profile' | 'edit' | 'goals' | 'settings'>('profile')
  const [message, setMessage] = useState('')
  const user = sync.session?.user
  const email = user?.email ?? ''
  const metadata = user?.user_metadata ?? {}
  const previousName = String(metadata.full_name ?? metadata.name ?? email.split('@')[0] ?? '')
  const nameParts = previousName.trim().split(/\s+/)
  const firstName = String(metadata.first_name ?? nameParts[0] ?? email.split('@')[0] ?? 'User')
  const lastName = String(metadata.last_name ?? nameParts.slice(1).join(' '))
  const displayName = [firstName, lastName].filter(Boolean).join(' ')
  const avatarPath = String(metadata.avatar_path ?? '')
  const [avatar, setAvatar] = useState('')
  const [busy, setBusy] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [edit, setEdit] = useState({ firstName, lastName, phone: String(metadata.phone_number ?? ''), email, avatar })
  const [goalDraft, setGoalDraft] = useState(state.goals)
  const photoRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    if (!avatarPath) { setAvatar(''); return () => { active = false } }
    void sync.getAvatarUrl(avatarPath).then(result => { if (active) setAvatar(result.url ?? '') })
    return () => { active = false }
  }, [avatarPath, sync.getAvatarUrl])

  const back = () => { setPage('profile'); setMessage('') }
  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('')
    const fullName = [edit.firstName.trim(), edit.lastName.trim()].filter(Boolean).join(' ')
    const saved = await sync.updateProfile({ first_name: edit.firstName.trim(), last_name: edit.lastName.trim(), full_name: fullName, phone_number: edit.phone.trim(), avatar_data: edit.avatar })
    if (saved.error) { setMessage(saved.error); setBusy(false); return }
    if (edit.email.trim().toLowerCase() !== email.toLowerCase()) {
      const changed = await sync.updateEmail(edit.email.trim())
      if (changed.error) { setMessage(changed.error); setBusy(false); return }
      setPage('profile'); setMessage(`Profile saved. ${changed.notice}`)
    } else { setPage('profile'); setMessage('Profile saved.') }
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

  if (page === 'edit') return <section className="profile-page"><form className="profile-edit-card card" onSubmit={saveProfile}><button type="button" className="profile-back profile-edit-back" onClick={back}><ArrowLeft size={17}/>Profile</button>
    <div className="profile-photo-edit"><div className="profile-photo" style={edit.avatar ? { backgroundImage: `url(${edit.avatar})` } : undefined}>{!edit.avatar && (edit.firstName[0]?.toUpperCase() || <UserRound size={35}/>)}</div><button type="button" className="secondary-button" onClick={() => photoRef.current?.click()}><Camera size={15}/>Change picture</button><input ref={photoRef} type="file" accept="image/*" hidden onChange={async e => { const file=e.target.files?.[0]; if (!file) return; try { const avatar=await imageData(file); setEdit(current=>({...current,avatar})); setMessage('') } catch(error) { setMessage(error instanceof Error?error.message:'Could not read that image.') } e.currentTarget.value='' }}/></div>
    <div className="profile-fields"><label className="form-field">First name<input autoComplete="given-name" required maxLength={60} value={edit.firstName} onChange={e=>setEdit({...edit,firstName:e.target.value})}/></label><label className="form-field">Last name<input autoComplete="family-name" required maxLength={60} value={edit.lastName} onChange={e=>setEdit({...edit,lastName:e.target.value})}/></label><label className="form-field">Phone number<input type="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={edit.phone} onChange={e=>setEdit({...edit,phone:e.target.value})}/></label><label className="form-field">Email address<input type="email" autoComplete="email" required value={edit.email} onChange={e=>setEdit({...edit,email:e.target.value})}/><small>Supabase will email a confirmation link if you change this address.</small></label></div>
    {message&&<p className={`profile-message ${message.includes('saved')||message.includes('confirmation link')?'':'is-error'}`}>{message}</p>}<div className="profile-form-actions"><button type="button" className="secondary-button" onClick={back}>Cancel</button><button className="primary-button" disabled={busy}>{busy?'Saving…':'Save profile'}</button></div>
  </form></section>

  if (page === 'goals') return <section className="profile-page"><button className="profile-back" onClick={back}><ArrowLeft size={17}/>Profile</button><header className="profile-page-title"><span className="eyebrow">YOUR TARGETS</span><h1>Update goals</h1><p>Choose daily nutrition targets that work for you.</p></header><form className="card profile-goals-card" onSubmit={e=>{e.preventDefault();patch({goals:goalDraft});setMessage('Goals saved.');setPage('profile')}}><div className="goal-grid">{(['calories','protein','carbs','fat'] as const).map((key,index)=><label className="goal-field" key={key}><span>{key}</span><div><input type="number" min="0" max="100000" value={goalDraft[key]} onChange={e=>setGoalDraft(current=>({...current,[key]:Math.max(0,Number(e.target.value)||0)}))}/><small>{index===0?'kcal':'g'}</small></div></label>)}</div><p className="profile-form-hint">Your updated goals save to your LEAN account.</p><div className="profile-form-actions"><button type="button" className="secondary-button" onClick={back}>Cancel</button><button className="primary-button"><Check size={15}/>Save goals</button></div></form></section>

  if (page === 'settings') return <section className="profile-page"><button className="profile-back" onClick={back}><ArrowLeft size={17}/>Profile</button><header className="profile-page-title"><span className="eyebrow">ACCOUNT</span><h1>Settings</h1></header><section className="card account-settings-card">
    <button className="account-setting-row" onClick={()=>{setShowPassword(v=>!v);setMessage('')}}><span className="account-setting-icon"><LockKeyhole size={18}/></span><span><b>Change password</b><small>Update your sign-in password</small></span><span className="setting-chevron">›</span></button>
    {showPassword&&<form className="account-setting-form" onSubmit={updatePassword}><label className="form-field">Current password<input name="current" type="password" autoComplete="current-password" required/></label><label className="form-field">New password<input name="new" type="password" autoComplete="new-password" minLength={8} required/></label><button className="primary-button" disabled={busy}>{busy?'Updating…':'Save password'}</button></form>}
    <button className="account-setting-row danger-setting" onClick={()=>setShowDelete(true)}><span className="account-setting-icon"><Trash2 size={18}/></span><span><b>Delete account</b><small>Permanently delete your LEAN account and synced data</small></span><span className="setting-chevron">›</span></button>
    {message&&!showDelete&&<p className={`profile-message ${message.includes('updated.')?'':'is-error'}`}>{message}</p>}
  </section>
    {showDelete&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&!busy&&setShowDelete(false)}><section className="modal delete-account-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title"><span className="delete-account-icon"><Trash2 size={21}/></span><h2 id="delete-account-title">Delete your account?</h2><p>This permanently removes your LEAN account, saved plans, and synced tracking data. This cannot be undone.</p>{message&&<p className="profile-message is-error">{message}</p>}<div className="modal-actions"><button className="secondary-button" disabled={busy} onClick={()=>setShowDelete(false)}>Cancel</button><button className="danger-button" disabled={busy} onClick={async()=>{setBusy(true);setMessage('');const result=await sync.deleteAccount();if(result.error){setMessage(`Account deletion failed: ${result.error}`);setBusy(false)}else{setShowDelete(false);setBusy(false)}}}>{busy?'Deleting…':'Delete'}</button></div></section></div>}
  </section>

  return <section className="profile-page"><section className="card profile-home-card"><div className="profile-photo" style={avatar?{backgroundImage:`url(${avatar})`}:undefined}>{!avatar&&(firstName[0]?.toUpperCase()||<UserRound size={38}/>)}</div><h2>{displayName}</h2><button className="profile-text-button" onClick={()=>{setEdit({firstName,lastName,phone:String(metadata.phone_number??''),email,avatar});setMessage('');setPage('edit')}}>Edit profile</button><div className="profile-home-actions"><button className="secondary-button" onClick={onProgress}><TrendingUp size={17}/>Progress</button><button className="primary-button" onClick={()=>{setMessage('');setGoalDraft(state.goals);setPage('goals')}}><Target size={17}/>Update Goals</button><button className="secondary-button" onClick={()=>{setMessage('');setPage('settings')}}><Settings size={17}/>Settings</button><button className="signout-button" onClick={async()=>{setBusy(true);const result=await sync.signOut();if(result.error)setMessage(result.error);setBusy(false)}} disabled={busy}>Sign out</button></div>{message&&<p className={`profile-message ${message.includes('saved')||message.includes('confirmation link')?'':'is-error'}`}>{message}</p>}</section></section>
}
