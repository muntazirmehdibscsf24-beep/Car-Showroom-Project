import {Checkout} from "@/components/checkout";
import {SiteFrame} from "@/components/site-frame";
export default async function Page({params}:{params:Promise<{id:string}>}){return <SiteFrame><div className="shell page-space"><Checkout id={(await params).id}/></div></SiteFrame>;}
