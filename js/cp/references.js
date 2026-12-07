// Progression recommendations are independent of editable median samples.
var CP_PROGRESSION={
  updatedOn:'07/12/2026',
  bands:[
    {ilevel:700, minimum:35, ideal:45},
    {ilevel:1000, minimum:50, ideal:60},
    {ilevel:1400, minimum:70, ideal:80},
    {ilevel:1600, minimum:85, ideal:95},
    {ilevel:1900, minimum:95, ideal:110},
    {ilevel:2100, minimum:110, ideal:125},
    {ilevel:2200, minimum:120, ideal:140},
    {ilevel:2500, minimum:150, ideal:170},
    {ilevel:2600, minimum:160, ideal:180},
    {ilevel:2700, minimum:175, ideal:190},
    {ilevel:2800, minimum:185, ideal:210},
    {ilevel:3000, minimum:220, ideal:240}
  ]
};
function cpProgressionBand(ilevel){
  return CP_PROGRESSION.bands.findLast(function(b){return ilevel>=b.ilevel})||null;
}

// User-supplied planning compilation. No verified primary URL is available.
var CP_COMMUNITY_STUDY={id:'community-2026-10',collectedMonth:'2026-10',compiledOn:'2026-10-31',totalReports:62,
  bands:[[1400,1599,72,null],[1600,1799,88,4],[1800,1999,90,null],[2000,2199,92,null],[2200,2399,107,null],[2400,2599,120,null],[2600,2799,131,2],[2800,Number.MAX_SAFE_INTEGER,158,2]]};
function seedCPCommunityStudy(assessment){
  if(assessment.communityStudyVersion===2)return assessment;
  var now=new Date().toISOString();
  CP_COMMUNITY_STUDY.bands.forEach(function(b){
    var id=CP_COMMUNITY_STUDY.id+'-'+b[0];
    var existing=assessment.references.find(function(r){return r.id===id});
    if(existing){
      // Only an identifiable original seed is converted. Custom values stay intact.
      if(existing.preliminary===true&&existing.minIlevel===b[0]&&existing.maxIlevel===b[1]&&existing.medianCP===b[2]*1000){
        existing.scaleMigrationFrom=existing.medianCP;existing.medianCP=b[2];existing.updatedAt=now;
      }
      return;
    }
    if(assessment.communityStudyVersion!==undefined)return;
    assessment.references.push({id:id,className:'',role:'',minIlevel:b[0],maxIlevel:b[1],medianCP:b[2],sampleSize:b[3],
      source:'Levantamento comunitário discutido no planejamento — fonte primária pendente de documentação',collectedOn:null,
      collectedMonth:CP_COMMUNITY_STUDY.collectedMonth,compiledOn:CP_COMMUNITY_STUDY.compiledOn,totalReports:CP_COMMUNITY_STUDY.totalReports,
      preliminary:true,sourcePending:true,confidence:'limited',notes:'Mediana aproximada, sem segmentação por classe. 62 relatos no levantamento total; não correspondem à amostra desta faixa. Não é estatística oficial do Global LA.',
      createdAt:now,updatedAt:now});
  });
  assessment.communityStudyVersion=2;return assessment;
}
