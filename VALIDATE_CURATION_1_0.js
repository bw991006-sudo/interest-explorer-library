// Interest Explorer business-policy audit 1.0.0. Pure local logic; no network, credentials, filesystem or private fixtures.
// Run IN ADDITION to the matched production validateBundle on complete before/after bundles.
// Read and authorize Private separately, pass archive in memory; never publish its contents or private match IDs.
// Output is preflight evidence, not proof of actual research, cross-platform semantic identity, true device protection or publication.
const IECuration100=(()=>{
'use strict';
const RATING=['很喜欢','还不错','一般','不喜欢','很喜欢 / 很有收获（旧版评价）','不适合我（旧版评价）'];
const DIM={topic:['感兴趣','想深入了解','一般','对主题不感兴趣'],creator:['喜欢，想看更多作品','还不错','一般','不太喜欢其内容风格'],expression:['表达吸引人','讲解清楚','一般','内容拖沓','表达不清楚','表达风格不适合我'],depth:['太浅','恰到好处','希望进一步深入','有深度且值得'],difficulty:['容易理解','有挑战但有收获','难以进入'],format:['喜欢这种形式','可以接受','形式不适合我']};
const HIGHLIGHTS=['有收获','有启发','有趣','实用','审美享受','发现新视角','想实际尝试'];
const CL=x=>JSON.parse(JSON.stringify(x));
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,119}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const ts=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x));
const rev=x=>Number.isSafeInteger(x)&&x>=0;
const string=(x,n)=>typeof x==='string'&&x.length<=n;
const keys=(x,a)=>obj(x)&&Object.keys(x).every(k=>a.includes(k));
class SyncError extends Error { constructor(code){super(code);this.code=code;} }
const need=(ok,code)=>{if(!ok)throw new SyncError(code)};
const canon=x=>JSON.stringify(sort(x));function sort(x){if(Array.isArray(x))return x.map(sort);if(obj(x)){const y=Object.create(null);for(const k of Object.keys(x).sort())y[k]=sort(x[k]);return y;}return x;}
const equal=(a,b)=>canon(a)===canon(b);
function safeURL(u){if(u===null)return true;if(!string(u,3000)||!/^https?:\/\/[^/\s?#@]+(?:[/?#][^\s]*)?$/i.test(u)||/[\x00-\x20<>"'\\]/.test(u))return false;let x=u;try{x=decodeURIComponent(x);}catch(_){return false;}return !/(?:[?&#])[^=&#]*(?:token|password|passwd|credential|authorization|auth|signature|session|cookie|secret|api[_-]?key|access[_-]?key|openid|email|ticket|sign|code)\s*=/i.test(x);}
const timeOrNull=x=>x===null||ts(x);
function normalizedRow(r,{includeText=false}={}){
 need(obj(r)&&id(r.id)&&r.origin==='public'&&['source','content'].includes(r.kind)&&string(r.title,300)&&r.title.trim()&&safeURL(r.url)&&['unconfirmed','visited','marked-explored','course-completed'].includes(r.completion)&&timeOrNull(r.markedAt)&&typeof r.favorite==='boolean','row-invalid');
 need((r.completion==='unconfirmed')===(r.markedAt===null)&&(r.kind!=='source'||r.completion!=='course-completed'),'row-invalid');
 need((r.publisher===null||string(r.publisher,300))&&(r.format===null||string(r.format,40))&&(r.sourceId===null||id(r.sourceId))&&Array.isArray(r.categoryIds)&&r.categoryIds.length<=100&&r.categoryIds.every(id),'row-invalid');
 const f=r.feedback;let feedback=null;
 if(f!==null){need(obj(f)&&obj(f.dimensions)&&(f.rating===null||RATING.includes(f.rating))&&timeOrNull(f.ratingAt)&&timeOrNull(f.reasonAt)&&timeOrNull(f.detailsAt),'feedback-invalid');const d={};for(const k of Object.keys(DIM))if(f.dimensions[k]!=null){need(DIM[k].includes(f.dimensions[k]),'feedback-invalid');d[k]=f.dimensions[k];}if(f.dimensions.highlights!=null){need(Array.isArray(f.dimensions.highlights)&&f.dimensions.highlights.every(x=>HIGHLIGHTS.includes(x)),'feedback-invalid');d.highlights=[...new Set(f.dimensions.highlights)].sort();if(!d.highlights.length)delete d.highlights;}
 // Free text (including creator names) is never auto-shared without a separate opt-in. Personal tags are excluded in both modes.
 if(includeText&&f.dimensions.creatorName!=null){need(string(f.dimensions.creatorName,300)&&!/(?:github_pat_|ghp_|gho_|ghu_|ghs_|ghr_)[A-Za-z0-9_]{20,}/.test(f.dimensions.creatorName),'feedback-invalid');d.creatorName=f.dimensions.creatorName;}
 let reason=null;if(includeText&&f.reason!==null){need(string(f.reason,500)&&!/(?:github_pat_|ghp_|gho_|ghu_|ghs_|ghr_)[A-Za-z0-9_]{20,}/.test(f.reason),'feedback-invalid');reason=f.reason||null;}
 if(f.rating||reason||Object.keys(d).length)feedback={rating:f.rating,ratingAt:f.rating?f.ratingAt:null,reason,reasonAt:reason?f.reasonAt:null,dimensions:d,detailsAt:Object.keys(d).length?f.detailsAt:null};
 }
 if(r.completion==='unconfirmed'&&!r.favorite&&!feedback)return null;
 return {id:r.id,title:r.title,kind:r.kind,origin:'public',url:r.url,publisher:r.publisher,format:r.format,sourceId:r.sourceId,categoryIds:[...new Set(r.categoryIds)].sort(),completion:r.completion,markedAt:r.markedAt,favorite:r.favorite,feedback};
}

const VERSION='1.0.0',DAY=86400000;
const paths=['manifest.json','resources.json','contents.json','discoveries.json'];
function linkKey(u){if(u===null)return null;if(typeof u!=='string')return null;const m=u.match(/^(https?):\/\/([^/?#@]+)([^?#]*)(\?[^#]*)?(#.*)?$/i);if(!m)return null;
 let host=m[2].toLowerCase().replace(/:443$/,''),p=m[3]||'/';if(p.length>1)p=p.replace(/\/$/,'');
 const q=(m[4]||'').slice(1).split('&').filter(Boolean).filter(k=>!/^utm_[a-z_]+=|^(spm_id_from|from_spmid|vd_source|fbclid|gclid|dclid|msclkid|igshid|mc_cid|mc_eid)=/i.test(k)).join('&');
 return host+p+(q?'?'+q:'')+(m[5]||'');
}
function bytes(s){let n=0;for(const c of s){const p=c.codePointAt(0);n+=p<128?1:p<2048?2:p<65536?3:4;if(n>8*1024*1024)return n;}return n;}
function privateData(raw){if(typeof raw==='string'){need(bytes(raw)<=8*1024*1024,'private-size');try{raw=JSON.parse(raw)}catch(_){throw new SyncError('private-json')}}else need(bytes(JSON.stringify(raw)||'')<=8*1024*1024,'private-size');
 need(keys(raw,['schema','scope','includeText','items','updatedAt'])&&Object.keys(raw).length===5&&raw.schema==='interest-explorer-sync/1'&&raw.scope==='public-only'&&typeof raw.includeText==='boolean'&&ts(raw.updatedAt)&&Array.isArray(raw.items)&&raw.items.length<=50000,'private-schema');
 const seen=new Set(),links=new Set(),rows=new Map();for(const x of raw.items){need(obj(x)&&!seen.has(x.id),'private-id');const v=normalizedRow(x,{includeText:raw.includeText});need(v&&equal(v,x),'private-row');seen.add(x.id);rows.set(x.id,x);if(x.url)links.add(linkKey(x.url));}
 need(equal([...raw.items].sort((a,b)=>a.id.localeCompare(b.id)),raw.items),'private-order');
 return {ids:seen,links,rows};
}
function version(v){return typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):null}
function cmp(a,b){const x=version(a),y=version(b);if(!x||!y)return null;for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;}
function complete(r,x){return !!r&&r.kind==='content'&&((x.format==='course'&&r.completion==='course-completed')||(x.format!=='course'&&(r.completion==='marked-explored'||r.completion==='course-completed')));}
function qualified(x,date,ret){const q=x.quality;return x.status==='active'&&!ret.has(x.id)&&x.review==='verified'&&obj(q)&&['content','comparison','evidence'].includes(q.depth)&&typeof q.reviewedAt==='string'&&q.reviewedAt<=date&&(!q.recheckAfter||q.recheckAfter>=date)&&(!x.expiresAt||x.expiresAt>=date);}
function inspect(b,date,priv,issue){
 need(obj(b)&&paths.every(p=>obj(b[p])),'bundle-shape');const m=b[paths[0]],R=b[paths[1]],C=b[paths[2]],D=b[paths[3]];
 need(Array.isArray(R.categories)&&Array.isArray(R.items)&&Array.isArray(C.items)&&Array.isArray(D.items)&&version(m.release),'bundle-shape');
 const cats=R.categories.filter(x=>x.id!=='reading-camp'&&(!x.role||x.role==='public')), catIds=new Set(cats.map(x=>x.id));
 need(cats.length>0&&catIds.size===cats.length,'category-shape');const rows=new Map(),urls=new Map(),counts=Object.create(null),ret=new Set(m.syncPolicy?.retiredIds||[]),alias=new Map((m.syncPolicy?.aliases||[]).map(x=>[x.from,x.to]));
 for(const c of cats)counts[c.id]={primary:0,associated:0,unexplored:0,new:0,reentry:0};
 for(const [arr,kind] of [[R.items,'source'],[C.items,'content']])for(const x of arr){if(rows.has(x.id))issue('duplicate-id');rows.set(x.id,{...x,kind});const k=linkKey(x.url);if(!k)issue('invalid-resource-link');else if(urls.has(k))issue('normalized-public-duplicate');else urls.set(k,x.id);
 if(x.status==='active'&&ret.has(x.id))issue('active-retired-marker');
 if(kind!=='content')continue;if(!catIds.has(x.primaryCategoryId)||!x.categoryIds?.includes(x.primaryCategoryId))issue('primary-category-invalid');
 if(x.status==='active'){if(counts[x.primaryCategoryId])counts[x.primaryCategoryId].primary++;for(const k of new Set(x.categoryIds||[])){if(!counts[k])continue;counts[k].associated++;if(qualified(x,date,ret)&&!complete(priv?.rows.get(x.id),x))counts[k].unexplored++;}}
 }
 const expected={categories:R.categories.length,resources:R.items.length,activeResources:R.items.filter(x=>x.status==='active').length,contents:C.items.length,activeContents:C.items.filter(x=>x.status==='active').length,discoveries:D.items.length,readyDiscoveries:D.items.filter(x=>x.ready).length,directDiscoveries:D.items.filter(x=>x.status==='active'&&x.ready&&x.contentIds?.length).length,featured:[...R.items,...C.items].filter(x=>x.quality?.featured===true).length};
 for(const [k,n] of Object.entries(expected))if(m.counts?.[k]!==n)issue('manifest-count-'+k);
 return {m,rows,urls,ret,alias,cats,catIds,counts,expected,target:cats.length*60};
}
function audit(input){
 const errors=Object.create(null),warnings=Object.create(null),inc=(x,k)=>x[k]=(x[k]||0)+1,issue=k=>inc(errors,k),warn=k=>inc(warnings,k);
 let B,A,P=null,privateValid=false,newCount=0,reentries=0,retired=0,objectivePaused=0;
 const mode=input?.mode||'weekly';if(!['inspect','weekly','maintenance'].includes(mode))issue('invalid-mode');
 const asOf=input?.asOf;if(!ts(asOf)){issue('asof-invalid');return {version:VERSION,safeToPublish:false,weeklyPreflightEligible:false,errors};}
 const date=new Date(Date.parse(asOf)+8*3600000).toISOString().slice(0,10);
 try{P=privateData(input.privateArchive);privateValid=true;}catch(_){warn('private-unavailable-or-invalid');}
 try{B=inspect(input.before,date,P,issue);A=inspect(input.after,date,P,issue);}catch(_){issue('bundle-invalid');return {version:VERSION,safeToPublish:false,weeklyPreflightEligible:false,errors,warnings,privateValid};}
 const readOnly=mode==='inspect',changed=canon(input.before)!==canon(input.after);
 if(changed&&!readOnly&&cmp(A.m.release,B.m.release)<=0)issue('release-not-advanced');
 if(!readOnly&&B.m.minClientVersion&&(!A.m.minClientVersion||cmp(A.m.minClientVersion,B.m.minClientVersion)<0))issue('minimum-client-regressed');
 const matureBefore=B.m.lifecycleStage==='mature'||B.expected.activeContents>=B.target;
 if(B.m.lifecycleStage==='mature'&&A.m.lifecycleStage!=='mature')issue('mature-stage-regressed');
 if(!readOnly&&(matureBefore||A.expected.activeContents>=A.target)&&A.m.lifecycleStage!=='mature')issue('mature-stage-marker-required');
 const reMap=new Map(),declared=new Map(),identityChanges=new Map(),evidence=new Set(input?.workIdentityReviewedIds||[]);
 for(const r of input?.reentries||[]){if(!obj(r)||!id(r.id)||!sha(r.commit)||!linkKey(r.url)||reMap.has(r.id))issue('reentry-proof-invalid');else reMap.set(r.id,r);}
 for(const r of input?.retirements||[]){if(!obj(r)||!id(r.id)||!['completed','quality','duplicate','invalid-link','outdated','replacement','balance'].includes(r.reason)||typeof r.evidence!=='string'||!r.evidence.trim()||declared.has(r.id))issue('retirement-plan-invalid');else declared.set(r.id,r);}
 for(const r of input?.identityChanges||[]){if(!obj(r)||!id(r.id)||!linkKey(r.oldUrl)||!linkKey(r.newUrl)||typeof r.evidence!=='string'||!r.evidence.trim()||identityChanges.has(r.id))issue('identity-change-proof-invalid');else identityChanges.set(r.id,r);}
 const introduced=new Set(),newIDs=new Set(),usedReentries=new Set(),usedPlans=new Set(),usedIdentity=new Set();
 for(const [k,x] of A.rows){const old=B.rows.get(k);if(old){if(old.kind!==x.kind)issue('stable-id-kind-changed');if(linkKey(old.url)!==linkKey(x.url)){const p=identityChanges.get(k);if(!p||linkKey(p.oldUrl)!==linkKey(old.url)||linkKey(p.newUrl)!==linkKey(x.url))issue('stable-id-link-changed-without-proof');else usedIdentity.add(k);}}
  const fresh=!old,activated=old&&old.status!=='active'&&x.status==='active';
  if(fresh&&x.status!=='active')issue('new-nonactive-candidate');
  if(!fresh&&!activated)continue;if(x.status!=='active')continue;introduced.add(k);
  if(!privateValid)issue('dual-dedup-required');
  if(P&&(P.ids.has(k)||P.links.has(linkKey(x.url))))issue('private-duplicate');
  if(!evidence.has(k))issue('work-identity-review-missing');
  if(B.urls.has(linkKey(x.url))&&B.urls.get(linkKey(x.url))!==k)issue('previous-work-new-id');
  if(B.alias.has(k))issue('previous-alias-reused');
  if(x.kind==='content'&&!qualified(x,date,A.ret))issue('new-content-not-eligible');
  if(x.kind==='source'){const q=x.quality;if(x.review!=='verified'||!q||!['entry','content','comparison','evidence'].includes(q.depth)||!Array.isArray(q.entrySamples)||!q.entrySamples.length||!q.reviewedAt||q.reviewedAt>date||q.recheckAfter&&q.recheckAfter<date||x.expiresAt&&x.expiresAt<date)issue('new-source-not-verified');}
  if(!fresh)continue; // Old pending promotion is not a truly new work.
  const re=reMap.get(k);
  if(re){usedReentries.add(k);if(linkKey(re.url)!==linkKey(x.url))issue('reentry-link-mismatch');reentries++;if(x.kind==='content'&&A.counts[x.primaryCategoryId])A.counts[x.primaryCategoryId].reentry++;}
  else{if(B.ret.has(k))issue('known-retired-reentry-proof-required');if(x.kind==='content'){newCount++;newIDs.add(k);if(A.counts[x.primaryCategoryId])A.counts[x.primaryCategoryId].new++;}}
 }
 for(const k of reMap.keys())if(!usedReentries.has(k))issue('unused-reentry-proof');
 for(const k of identityChanges.keys())if(!usedIdentity.has(k))issue('unused-identity-change-proof');
 const gates=input?.releaseGates||{};
 const gateOK=['clientInstalled','dataGovernanceVerified','actualChangeSyncVerified','scheduledReadAndDedupVerified','privacyAccepted','historyProtectionVerified','productionPrechecked'].every(k=>gates[k]===true);
 const minOK=cmp(A.m.minClientVersion,'2.10.1')!==null&&cmp(A.m.minClientVersion,'2.10.1')>=0;
 for(const [k,x] of B.rows){const y=A.rows.get(k),removed=!y,paused=!!y&&x.status==='active'&&y.status!=='active';if(!removed&&!paused)continue;
  const r=declared.get(k);if(!r){issue('retirement-plan-required');continue;}usedPlans.add(k);retired++;
  const personalOrCapacity=['completed','replacement','balance'].includes(r.reason);
  if(x.kind==='source'&&r.reason==='balance')issue('source-not-l2-capacity');
  if(removed||personalOrCapacity){if(!gateOK||!minOK||r.historyProtected!==true)issue('retirement-release-gate');if(!privateValid)issue('retirement-private-required');}
  else if(['quality','invalid-link','outdated','duplicate'].includes(r.reason))objectivePaused++;
  if(r.reason==='completed'){const ar=P?.rows.get(k);if(x.kind!=='content'||!privateValid||!complete(ar,x)||!ar.url||linkKey(ar.url)!==linkKey(x.url)||!ts(ar.markedAt)||Date.parse(asOf)-Date.parse(ar.markedAt)<7*DAY)issue('completion-retirement-ineligible');}
  if(r.reason==='replacement'){const replacement=A.rows.get(r.replacementId);if(!replacement||!introduced.has(replacement.id)||replacement.kind!==x.kind||!replacement.categoryIds?.some(c=>x.categoryIds?.includes(c)))issue('replacement-not-established');}
  if(personalOrCapacity&&x.kind==='content')for(const c of new Set(x.categoryIds||[])){if((A.counts[c]?.unexplored??0)<10)issue('retirement-inventory-floor');}
 }
 for(const k of declared.keys())if(!usedPlans.has(k))issue('unused-retirement-plan');
 if(matureBefore&&!readOnly){for(const c of A.cats){const before=B.counts[c.id]?.primary??0,after=A.counts[c.id].primary;if(before>=60&&after>before&&A.counts[c.id].new+A.counts[c.id].reentry>0){if(typeof input?.overCapacityReasons?.[c.id]!=='string'||!input.overCapacityReasons[c.id].trim())issue('mature-overcapacity-reason-required');}}}
 const minimum=Math.max(20,A.cats.length),unmet=A.cats.filter(c=>A.counts[c.id].new<1).map(c=>c.id),quotaMet=unmet.length===0&&newCount>=minimum;
 const research=input?.research||{},missingResearch=[];
 for(const c of A.cats){const x=research[c.id],p=Array.isArray(x?.paths)?new Set(x.paths.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim())):new Set(),needed=A.counts[c.id].new<1?3:1;if(p.size<needed||!Number.isSafeInteger(x?.reviewed)||x.reviewed<1)missingResearch.push(c.id);}
 const safe=Object.keys(errors).length===0;
 return {version:VERSION,mode,changed,privateValid,safeToPublish:safe&&!readOnly,weeklyPreflightEligible:mode==='weekly'&&safe&&quotaMet&&missingResearch.length===0,quotaMet,minimum,actualNew:newCount,reentries,retired,objectivePaused,capacityTarget:A.target,activeBefore:B.expected.activeContents,activeAfter:A.expected.activeContents,stage:matureBefore||A.expected.activeContents>=A.target?'mature':'construction',unmetDirections:unmet,missingResearchDirections:missingResearch,inventory:A.cats.map(c=>({id:c.id,before:B.counts[c.id]||null,after:A.counts[c.id]})),inventoryUsesPrivate:privateValid,errors,warnings};
}
return {VERSION,linkKey,privateData,audit};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=IECuration100;
