import {useEffect,useState} from 'react'
import './supplier-ad-banner.css'
import {supplierCountryMatches} from './supplierRecord'
import SponsorSlot from './SponsorSlot'
type Placement='marketplace-banner'|'find-a-supplier-banner'|'baker-dashboard-special'
type Ad={id:string;title:string;description:string;businessName:string;city:string;province:string;artworkUrl:string;countryCode?:string;placement:Placement}
const endpoint='https://us-central1-batchboss-suppliers.cloudfunctions.net/listPublicSupplierAds'
const artworkEndpoint='https://us-central1-batchboss-suppliers.cloudfunctions.net/getPublicSupplierAdArtwork'
const publicId=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
export default function SupplierAdBanner({countryCode='ZA',placement}:{countryCode?:string;placement:Placement}){
 const [ads,setAds]=useState<Ad[]>([])
 const rail=placement==='baker-dashboard-special'
 useEffect(()=>{
  let active=true;let current:AbortController|null=null
  async function refresh(){
   current?.abort();const controller=new AbortController();current=controller
   const timer=window.setTimeout(()=>controller.abort(),12000)
   try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal,body:JSON.stringify({data:{placement,countryCode}})})
    if(!response.ok)throw Error('Unavailable')
    const body=await response.json(),rows=(body.result??body.data)?.ads
    if(!Array.isArray(rows))throw Error('Invalid feed')
    const valid=rows.filter((ad:Ad)=>ad && ad.placement===placement && typeof ad.id==='string' && publicId.test(ad.id) &&
     supplierCountryMatches(ad,countryCode) && ['title','description','businessName','city','province'].every(key=>typeof ad[key as keyof Ad]==='string') &&
     ad.artworkUrl===`${artworkEndpoint}?ad=${ad.id}`
    ).filter((ad,index,array)=>array.findIndex(item=>item.id===ad.id)===index).slice(0,rail?1:5)
    if(active&&current===controller)setAds(valid)
   }catch{if(active&&current===controller)setAds([])}finally{window.clearTimeout(timer)}
  }
  function checkVisible(){if(!document.hidden)void refresh()}
  void refresh()
  const interval=window.setInterval(checkVisible,60000)
  document.addEventListener('visibilitychange',checkVisible)
  return()=>{active=false;current?.abort();window.clearInterval(interval);document.removeEventListener('visibilitychange',checkVisible)}
 },[countryCode,placement,rail])
 const localAds=ads.filter(ad=>ad.placement===placement&&supplierCountryMatches(ad,countryCode))
 return <SponsorSlot ads={localAds} placement={placement} rail={rail}
   className={rail?'supplier-ad-banner supplier-ad-rail':'supplier-ad-banner'}
   label={rail?'Sponsored supplier specials':'Sponsored supplier banner'}
   onImageError={id=>setAds(old=>old.filter(row=>row.id!==id))}/>
}
