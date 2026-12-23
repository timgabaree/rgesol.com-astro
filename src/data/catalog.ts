import entries from './services.json' with {type:'json'}
export const groups = ['Business strategy and operations','Technology and innovation','Growth and investment','Executive support and digital presence']
export const services = entries.map(item => ({...item, path:item.slug === 'websites' ? '/websites' : '/services/'+item.slug}))
export const pages = [
  {path:'/services',name:'Services',summary:'Explore twelve ways RGE Solutions helps businesses improve operations, make technology decisions and grow.'},
  {path:'/how-we-work',name:'How We Work',summary:'Work directly with Tim Gabaree on a focused review, a project, implementation, ongoing advice or interim leadership.'},
  ...services
]
export const resources = [
  ['/about#program-recovery','How Tim helped recover a $115 million federal program'],
  ['/about#spending','How Tim identified $25 million in projected savings over three years'],
  ['/about','Meet Tim and explore his technology leadership experience'],
  ['/msp-cost-calculator','Compare your IT support options with our free calculator'],
  ['/website-demo','Try a sample booking and pricing experience'],
  ['https://timgabaree.com/executive-engagements','Explore Tim’s approach to CIO, COO and CTO leadership']
]
