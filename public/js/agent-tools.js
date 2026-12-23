import {recommend} from './guide.js';
// Shared by the browser and Worker. No network, form, mail or storage access.
export function toolsFor(catalog) {
  const {items}=catalog;
  const result=[];
  const add=(name,description,properties,run,required=Object.keys(properties))=>{
    const inputSchema={type:'object',properties,required,additionalProperties:false};
    result.push({name,description,inputSchema,execute(args={}){
      if(!args || typeof args!=='object'||Array.isArray(args)||
          required.some(key=>!Object.hasOwn(args,key))||
          Object.keys(args).some(key=>!Object.hasOwn(properties,key))) throw Error('Check required fields and remove unknown fields.');
      for(const [key,value] of Object.entries(args)){
        const rule=properties[key];
        if(rule.type==='string' ? typeof value!=='string'||!value.trim()||value.length>rule.maxLength||
          (rule.enum&&!rule.enum.includes(value)) : !Number.isSafeInteger(value)||value<0||value>rule.maximum)
          throw Error('Check the value of '+key+'.');
      }
      return run(args);
    }});
  };
  const id={type:'string',enum:items.map(s=>s.id),maxLength:120,description:'Published catalog identifier'};
  const query={type:'string',minLength:1,maxLength:500,description:'Brief public keywords. Omit names of clients and confidential details.'};
  const compact=({id,name,category,summary,url})=>({id,name,category,summary,url});
  const find=value=>items.find(s=>s.id===value);
  add('list_services','List the public offerings and links for '+catalog.name+'.',{},()=>({items:items.map(compact),priority:catalog.priority}));
  add('get_service_details','Read the selected entry, including its public source and contact link.',{id},({id})=>find(id));
  add('recommend_services','Find possible matches from the published catalog. An empty result means the visitor should browse the directory.',{query},({query})=>{
    const matches=recommend(query).map(find).filter(Boolean);
    return {matches:matches.map(compact)};
  });
  add('prepare_inquiry','Return an editable opening note and a contact link. Never sends, saves or books anything.',{id},({id})=>{
    const item=find(id);
    return {draft:'Hi Tim,\n\nI’d like to discuss '+item.name+'. '+'Could we talk about the next step?',question:item.question,url:item.url,contact:item.contact,requiresHumanReview:true};
  });
  add('compare_engagements','Compare five ways to work with RGE, from a focused review to interim leadership.',{},()=>({options:catalog.engagements}));
  const dollars={type:'integer',minimum:0,maximum:999999999,description:'Whole US dollars'};
  add('calculate_msp_costs','Compare renewal, shared support and in-house IT over three years. Use all-in annual costs and optional one-time setup costs. No inflation or financing assumed.',{
    renewalAnnual:dollars,sharedAnnual:dollars,inHouseAnnual:dollars,renewalSetup:dollars,sharedSetup:dollars,inHouseSetup:dollars
  },args=>{
    const totals=['renewal','shared','inHouse'].map(option=>({option,cost:3*args[option+'Annual']+(args[option+'Setup']||0)}));
    const lowest=Math.min(...totals.map(t=>t.cost));
    return {currency:'USD',years:3,totals,lowest:totals.filter(t=>t.cost===lowest).map(t=>t.option),url:catalog.origin+'/msp-cost-calculator'};
  },['renewalAnnual','sharedAnnual','inHouseAnnual']);

  return result;
}
