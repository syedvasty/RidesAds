export type AdRequest={deviceId:string;latitude:number;longitude:number;availableCreativeIds:string[]};export type AdSelection={provider:string;creativeId:string|null};
export interface AdNetworkProvider{select(request:AdRequest):Promise<AdSelection>}
export class HouseAdProvider implements AdNetworkProvider{async select(request:AdRequest){return{provider:'house',creativeId:request.availableCreativeIds[0]??null}}}
export class MockAdNetworkProvider implements AdNetworkProvider{async select(request:AdRequest){return{provider:'mock',creativeId:request.availableCreativeIds.at(-1)??null}}}
export class DisabledGoogleAdNetworkProvider implements AdNetworkProvider{async select():Promise<never>{throw new Error('Google ad-network inventory is disabled; no approved display integration is configured')}}
