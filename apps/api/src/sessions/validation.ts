export type ValidationConfig = { minimumDurationSeconds:number; minimumDistanceMeters:number; minimumForegroundRatio:number; verifiedThreshold:number; flaggedThreshold:number; minimumImpressionMillis:number };
export type ValidationInput = { durationSeconds:number; distanceMeters:number; heartbeatCount:number; foregroundRatio:number; completedPlaybacks:number; maximumGapSeconds:number; overlapping:boolean };
export const DEFAULT_VALIDATION_CONFIG:ValidationConfig={minimumDurationSeconds:60,minimumDistanceMeters:200,minimumForegroundRatio:.8,verifiedThreshold:70,flaggedThreshold:40,minimumImpressionMillis:5000};
export function scoreSession(input:ValidationInput,config=DEFAULT_VALIDATION_CONFIG){
  const components={duration:input.durationSeconds>=config.minimumDurationSeconds?20:Math.round(20*input.durationSeconds/config.minimumDurationSeconds),movement:input.distanceMeters>=config.minimumDistanceMeters?20:Math.round(20*input.distanceMeters/config.minimumDistanceMeters),heartbeat:input.heartbeatCount>=2?15:input.heartbeatCount*5,foreground:input.foregroundRatio>=config.minimumForegroundRatio?15:Math.round(15*input.foregroundRatio/config.minimumForegroundRatio),playback:Math.min(20,input.completedPlaybacks*10),continuity:input.maximumGapSeconds<=120?10:0,overlap:input.overlapping?-30:0};
  const score=Math.max(0,Math.min(100,Object.values(components).reduce((sum,value)=>sum+value,0)));
  const outcome=score>=config.verifiedThreshold?'VERIFIED':score>=config.flaggedThreshold?'FLAGGED':'REJECTED';
  return {score,outcome,components};
}
export function haversineMeters(a:{latitude:number;longitude:number},b:{latitude:number;longitude:number}){const r=6371000;const p1=a.latitude*Math.PI/180,p2=b.latitude*Math.PI/180;const dp=(b.latitude-a.latitude)*Math.PI/180,dl=(b.longitude-a.longitude)*Math.PI/180;const h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return 2*r*Math.asin(Math.sqrt(h));}
