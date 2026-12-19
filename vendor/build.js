// node build.js <out> : bundles entry.js, taking the Draco decoder as text
const fs=require('fs');
// FBXLoader writes a broken rotation track when only some axes are animated, or when axes have
// different key times. This fills missing axes from the model's own rotation and puts every axis on
// shared key times, in steps under 90 degrees.
const fix=`
function fillRotation(c,raw){
  const lcl=(fbxTree.Objects.Model[raw.ID]?.Lcl_Rotation?.value)||[0,0,0],ax=['x','y','z'];
  const at=(k,t,d)=>{if(!k)return d;const T=k.times,V=k.values;if(t<=T[0])return V[0];for(let i=1;i<T.length;i++)if(t<=T[i])return V[i-1]+(V[i]-V[i-1])*(t-T[i-1])/((T[i]-T[i-1])||1);return V[V.length-1]};
  const keys=[...new Set(ax.flatMap(a=>c[a]?[...c[a].times]:[]))].sort((a,b)=>a-b),row=t=>ax.map((a,i)=>at(c[a],t,lcl[i])),times=[];
  keys.forEach((t,i)=>{if(i){const p=keys[i-1],a=row(p),b=row(t),n=Math.ceil(Math.max(...a.map((v,j)=>Math.abs(b[j]-v)))/85)||1;for(let s=1;s<n;s++)times.push(p+(t-p)*s/n)}times.push(t)});
  return Object.fromEntries(ax.map((a,i)=>[a,{times,values:times.map(t=>at(c[a],t,lcl[i]))}]));
}
`;
require('esbuild').build({entryPoints:['entry.js'],bundle:true,minify:true,format:'iife',globalName:'THREE3',legalComments:'eof',outfile:process.argv[2],
plugins:[{name:'patches',setup(b){
  b.onLoad({filter:/draco_decoder\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8'),loader:'text'}));
  b.onLoad({filter:/FBXLoader\.js$/},a=>{let s=fs.readFileSync(a.path,'utf8');const x='rawTracks.modelName, rawTracks.R.curves,';if(s.split(x).length!==2)throw Error('FBXLoader changed: check the rotation patch');return{contents:s.replace(x,'rawTracks.modelName, fillRotation( rawTracks.R.curves, rawTracks ),')+fix,loader:'js'}});
}}]}).catch(()=>process.exit(1));
