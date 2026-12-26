import { useRef, useState } from 'react';
import { ProfileView } from './ProfileView';
import { ChevronLeft, ChevronRight, Eye, X } from 'lucide-react';
import {handles} from '../story/model';
import templates from '../data/templates.json';
import {applyLook,type Look} from '../data/gallery';
import type { Language, ProfileDoc } from '../types';
import { ArrowUpRight, WandSparkles } from 'lucide-react';
import { AmbientCanvas } from './AmbientCanvas';

export function Templates({lang, apply, navigate, draft}: {
  draft: ProfileDoc;
  lang: Language;
  apply: (style: Look) => void;
  navigate?: (url: string) => void;
}) {
  const ms = lang === 'ms';
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [original, setOriginal] = useState(false);
  const selected = index === null ? null : templates[index];
  function select(next: number) {
    setOriginal(false);
    setIndex((next + templates.length) % templates.length);
    dialog.current?.querySelector('.rip-preview-body')?.scrollTo(0, 0);
  }
  return <section className="rip-templates" id="templates">
    {navigate && <button className="btn btn-sm" style={{float:'right'}} onClick={()=>navigate('/dashboard/templates')}>
      {ms?'Semua templat':'All templates'} <ArrowUpRight size={15}/></button>}
    <h2 className="section-title">{ms ? 'Templat profil' : 'Profile templates'}</h2>
    <p className="section-sub">{ms ? 'Tukar gaya tanpa mengubah identiti atau pautan anda.' : 'Change the look while keeping your identity and links.'}</p>
    <div className="rip-grid">{templates.map(({id,name,color,avatar,image,style},i) =>
      <article key={id} style={{'--tint': color} as React.CSSProperties}>
        <button type="button" className="rip-scene" data-look={id} onClick={() => navigate ? navigate('/'+id) : apply({...style,sceneId:'none',skin:handles[id]} as Look)}
          style={{backgroundImage:'linear-gradient(0deg,#05060bee,transparent),url(/assets/banner-'+image+'.jpg)'}}>
          <AmbientCanvas effect={style.bgEffect as ProfileDoc['bgEffect']} cursorEffect="none" accentHex={color}/>
          <img loading="lazy" src={'/assets/avatar-'+avatar+'.jpg'} alt=""/>
          <b>/{id}</b>
          <small>{style.bgEffect} · {style.usernameEffect}</small>
          {navigate && <ArrowUpRight size={17}/>}
        </button>
        <button className="rip-try" type="button" aria-haspopup="dialog"
          aria-label={(ms ? 'Cuba ' : 'Try ') + name}
          onClick={() => { select(i); dialog.current?.showModal(); }}>
          <Eye size={14}/> {ms ? 'Cuba pada profil saya' : 'Try on my profile'}
        </button>
        <button type="button" className="rip-use" onClick={() => apply({...style,sceneId:'none',skin:handles[id]} as Look)}>
          <strong>{name}</strong><span><WandSparkles size={13}/> {ms ? 'Guna' : 'Apply'}</span>
        </button>
      </article>
    )}</div>
    <dialog className="rip-preview" ref={dialog} onClose={() => setIndex(null)}
      aria-label={ms ? 'Pratonton templat' : 'Template preview'}>
      {selected && index !== null && <>
        <div className="rip-preview-bar">
          <button type="button" aria-label={ms ? 'Sebelumnya' : 'Previous'} onClick={() => select(index-1)}><ChevronLeft/></button>
          <strong aria-live="polite">{selected.name} <small>{index+1} / {templates.length}</small></strong>
          <button type="button" aria-label={ms ? 'Seterusnya' : 'Next'} onClick={() => select(index+1)}><ChevronRight/></button>
          <button type="button" aria-label={ms ? 'Tutup' : 'Close'} onClick={() => dialog.current?.close()}><X/></button>
        </div>
        <div className="rip-preview-body">
          <ProfileView profile={original ? draft : applyLook(draft,{...selected.style as Look,sceneId:'none',skin:handles[selected.id]})}
            lang={lang} currentUser={null} previewMode onNavigate={() => {}}
            onRequireSignIn={async () => null} onToast={() => {}}/>
        </div>
        <div className="rip-preview-bar">
          <button type="button" aria-pressed={original} onClick={() => setOriginal(!original)}>
            {original ? (ms ? 'Lihat templat' : 'View template') : (ms ? 'Lihat asal' : 'View original')}
          </button>
          <button type="button" className="rip-confirm" onClick={() => {
            dialog.current?.close();
            apply({...selected.style,sceneId:'none',skin:handles[selected.id]} as Look);
          }}><WandSparkles size={15}/> {ms ? 'Guna templat' : 'Apply template'}</button>
        </div>
      </>}
    </dialog>
  </section>;
}
