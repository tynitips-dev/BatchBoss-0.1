import { useEffect, useId, useRef, useState } from 'react'
import { observeSponsorView } from './sponsorView'

export type SponsorCreative = {id:string;title:string;description:string;businessName:string;artworkUrl:string;city?:string;province?:string}
type Props = {ads:SponsorCreative[];placement:string;rail?:boolean;showPlaceholder?:boolean;label:string;className:string;onImageError:(id:string)=>void}
const supplierHome='https://suppliers.batchboss.co.za/'
function Advert({ad,placement,onImageError}:{ad:SponsorCreative;placement:string;onImageError:(id:string)=>void}){
 const node=useRef<HTMLElement|null>(null)
 const [ready,setReady]=useState(false)
 useEffect(()=>{
  if(ready&&node.current)return observeSponsorView(node.current,placement,ad.id)
 },[ready,placement,ad.id])
 return <article ref={node} hidden={!ready}>
  <div><span className="sponsor-byline">Sponsored · {ad.businessName}</span><h2>{ad.title}</h2>{ad.description&&<p>{ad.description}</p>}{(ad.city||ad.province)&&<small>{[ad.city,ad.province].filter(Boolean).join(', ')}</small>}</div>
  <img alt="" src={ad.artworkUrl} loading="eager" decoding="async" referrerPolicy="no-referrer" onLoad={()=>setReady(true)} onError={()=>onImageError(ad.id)}/>
 </article>
}
export default function SponsorSlot({ads,placement,rail=false,showPlaceholder=true,label,className,onImageError}:Props){
 const sectionId=useId()
 const [selectedId,setSelectedId]=useState('')
 const at=Math.max(ads.findIndex(ad=>ad.id===selectedId),0)
 const visible=rail?ads.slice(0,1):ads.slice(at,at+1)
 if(!showPlaceholder&&!visible.length)return null
 const multiple=!rail&&ads.length>1
 const Container=rail?'aside':'section'
 function go(delta:number){if(multiple)setSelectedId(ads[(at+delta+ads.length)%ads.length].id)}
 return <Container className={className+' sponsor-slot'+(rail?' sponsor-slot--rail':'')} aria-label={label} aria-roledescription={multiple?'carousel':undefined}>
  <div id={sectionId} className="sponsor-slot-content">
   {visible.map(ad=><Advert key={ad.id} ad={ad} placement={placement} onImageError={onImageError}/>)}
   {showPlaceholder&&<div className="sponsor-empty"><div><span className="sponsor-byline">Supplier advertising</span><h2>Place your ad here</h2><p>Explore BatchBoss supplier advertising.</p></div><a href={supplierHome}>Visit Supplier Portal</a></div>}
  </div>
  {multiple&&<div className="sponsor-controls">
    <button type="button" aria-label="Previous sponsored ad" onClick={()=>go(-1)} aria-controls={sectionId}>Previous</button>
    <span aria-live="polite" aria-atomic="true">{at+1} of {ads.length}</span>
    <button type="button" aria-label="Next sponsored ad" onClick={()=>go(1)} aria-controls={sectionId}>Next</button>
  </div>}
 </Container>
}
