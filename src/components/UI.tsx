import type {ReactNode} from 'react';
import {AlertCircle,ArrowRight,LoaderCircle} from 'lucide-react';
export function Button({children,onClick,variant='primary',type='button',disabled=false,className=''}:{children:ReactNode;onClick?:()=>void;variant?:'primary'|'secondary'|'ghost';type?:'button'|'submit';disabled?:boolean;className?:string}){return <button className={`button ${variant} ${className}`} onClick={onClick} type={type} disabled={disabled}>{children}</button>}
export function Badge({children,tone='neutral'}:{children:ReactNode;tone?:'green'|'yellow'|'neutral'|'red'}){return <span className={`badge ${tone}`}><span className="badge-dot"/>{children}</span>}
export function Status({value}:{value:string}){const tone=value==='completada'||value==='publicada'||value==='activo'?'green':value==='pendiente'||value==='borrador'?'yellow':value==='error'?'red':'neutral';return <Badge tone={tone}>{value}</Badge>}
export function SectionTitle({eyebrow,title,copy,action}:{eyebrow?:string;title:string;copy?:string;action?:ReactNode}){return <div className="section-head"><div>{eyebrow&&<div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{copy&&<p>{copy}</p>}</div>{action}</div>}
export function Empty({title,description}:{title:string;description:string}){return <div className="empty"><div className="empty-icon">↗</div><strong>{title}</strong><p>{description}</p></div>}
export function Loading(){return <div className="loading" role="status"><LoaderCircle size={17} className="spin"/> Cargando información…</div>}
export function ErrorBox({message,onRetry}:{message:string;onRetry?:()=>void}){return <div role="alert" className="error-box"><AlertCircle size={18}/><span>{message}</span>{onRetry&&<button onClick={onRetry}>Volver a intentar</button>}</div>}
export function ArrowLink({children,onClick}:{children:ReactNode;onClick:()=>void}){return <button className="arrow-link" onClick={onClick}>{children}<ArrowRight size={15}/></button>}
export function DateText({date}:{date:string}){const d=new Date(date);return <>{Number.isNaN(d.valueOf())?'Fecha no disponible':d.toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'})}</>}
