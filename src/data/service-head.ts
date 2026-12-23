import { pages, services } from './catalog'
import metadata from './page-meta.json'

const origin='https://rgesol.com'
const org={'@id':origin+'/#organization'}
const offers=services.map(s=>({
  '@type':'Offer', url:origin+s.path,
  itemOffered:{'@type':'Service','@id':origin+s.path+'#service',name:s.name,provider:org}
}))
export function serviceHead(path:string){
  const item=pages.find(p=>p.path===path)!
  const url=origin+path
  const title=item.name+' | RGE Solutions'
  const service=services.some(s=>s.path===path)
  const trail=[['Home','/'],...(service?[['Services','/services']]:[]),[item.name,path]]
  const schema={
    '@context':'https://schema.org',
    '@graph':[
      {'@type':'Organization',...org,name:'RGE Solutions',url:origin+'/'},
      {'@type':path==='/services'?'CollectionPage':'WebPage','@id':url+'#webpage',url,name:title,description:item.summary,publisher:org,
        breadcrumb:{'@id':url+'#breadcrumb'},mainEntity:service?{'@id':url+'#service'}:path==='/services'?{'@id':origin+'/#services'}:undefined},
      {'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:trail.map(([name,route],i)=>({'@type':'ListItem',position:i+1,name,item:origin+route}))},
      ...(service?[{'@type':'Service','@id':url+'#service',name:item.name,url,description:item.summary,provider:org}]:[]),
      ...(path==='/services'?[{'@type':'OfferCatalog','@id':origin+'/#services',name:'RGE Solutions services',itemListElement:offers}]:[])
    ]
  }
  const base=metadata.websites.head.split('<script type="application/ld+json">')[0]
  const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  return base.replace(/<title>[^<]*<\/title>/,'<title>'+escape(title)+'</title>')
    .replace(/((?:property="og:title"|name="twitter:title")\s+content=")[^"]*/g,'$1'+escape(title))
    .replace(/((?:name="description"|property="og:description"|name="twitter:description")\s+content=")[^"]*/g,'$1'+escape(item.summary))
    .replaceAll(origin+'/websites',url)
    +'<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>'
}
