import { services, groups } from '../data/catalog.ts';
import modes from '../data/working-options.json' with {type:'json'};
const origin='https://rgesol.com';
export function GET(){
  const items=services.map(s=>({
    id:s.slug, name:s.name, category:groups[s.group], summary:s.summary,
    url:origin+s.path, contact:origin+'/contact?topic='+s.slug,
    question:s.prompt || 'Who should the website reach and what should visitors be able to do?',
    deliverables:s.deliver || [], example:s.example, milestones:s.steps
  }));
  return Response.json({version:1,name:'RGE Solutions',origin,items,
    engagements:modes.map(([name,description])=>({name,description,url:origin+'/how-we-work'}))});
}
