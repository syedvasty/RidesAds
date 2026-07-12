package com.ridesads.display

import android.content.Context
import com.ridesads.common.*
import kotlinx.coroutines.flow.Flow
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.io.File
import java.time.Instant
import java.util.UUID
import android.os.BatteryManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities

class DisplayRepository(private val context:Context){
  private val app=context.applicationContext as DisplayApplication; private val dao=app.db.displayDao(); private val api=app.api
  val content:Flow<List<ContentEntity>> = dao.observeContent()
  suspend fun claim(code:String,token:String){ val response=api.claim(ClaimPairingRequest(code,token)); app.credentials.deviceId=response.device.id; app.credentials.deviceToken=response.deviceToken }
  suspend fun sync(latitude:Double,longitude:Double,accuracy:Double?){
    val version=dao.state("manifest_version"); val manifest=api.manifest(latitude,longitude,accuracy,version);dao.putState(SyncStateEntity("active_ride",manifest.activeRideSessionId?:"")); if(manifest.unchanged)return
    val items=manifest.playlist.mapIndexed { index,item -> val local=item.mediaUrl?.let { download(item.id,it) }; ContentEntity(item.id,index,item.kind,item.campaignId,item.creativeId,item.title,item.body,item.durationSeconds,item.mediaUrl,local,item.destinationUrl,item.muted,manifest.version) }
    dao.replaceContent(items); dao.putState(SyncStateEntity("manifest_version",manifest.version)); buffer("CACHE_RESULT",mapOf("version" to manifest.version,"items" to items.size))
  }
  private fun download(id:String,url:String):String? = runCatching { val response=OkHttpClient().newCall(Request.Builder().url(url).build()).execute(); if(!response.isSuccessful)return null; val target=File(context.filesDir,"media/${id.replace(Regex("[^a-zA-Z0-9_-]"),"_")}"); target.parentFile?.mkdirs(); response.body?.byteStream()?.use { input -> target.outputStream().use(input::copyTo) }; target.absolutePath }.getOrNull()
  suspend fun buffer(type:String,payload:Map<String,Any?>,rideSessionId:String?=null){ val resolved=rideSessionId?:dao.state("active_ride")?.ifBlank{null};dao.buffer(TelemetryEntity(idempotencyKey=UUID.randomUUID().toString(),type=type,occurredAt=Instant.now().toString(),rideSessionId=resolved,payloadJson=JSONObject(payload).toString())) }
  suspend fun flush(){ val pending=dao.pending(); if(pending.isEmpty())return; val result=api.telemetry(TelemetryBatch(pending.map { TelemetryItem(it.idempotencyKey,it.type,it.occurredAt,it.rideSessionId,jsonMap(it.payloadJson)) })); if(result.accepted+result.duplicates==pending.size)dao.deleteEvents(pending.map { it.rowId }) }
  suspend fun heartbeat(location:android.location.Location?,foreground:Boolean=false,isPlaying:Boolean=false){val battery=context.getSystemService(BatteryManager::class.java);val connectivity=context.getSystemService(ConnectivityManager::class.java);val capabilities=connectivity.getNetworkCapabilities(connectivity.activeNetwork);val network=when{capabilities?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)==true->"WIFI";capabilities?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)==true->"CELLULAR";else->"OFFLINE"};val permission=androidx.core.content.ContextCompat.checkSelfPermission(context,android.Manifest.permission.ACCESS_FINE_LOCATION)==android.content.pm.PackageManager.PERMISSION_GRANTED;val gps=context.getSystemService(android.location.LocationManager::class.java).isProviderEnabled(android.location.LocationManager.GPS_PROVIDER);api.heartbeat(HeartbeatRequest(foreground,true,battery.isCharging,isPlaying,battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY),network,gps,permission,BuildConfig.VERSION_NAME,location?.let{LocationDto(it.latitude,it.longitude,it.accuracy.toDouble())},mapOf("emulator" to (android.os.Build.FINGERPRINT.contains("generic"))))) }
  private fun jsonMap(raw:String):Map<String,Any?> { val objectValue=JSONObject(raw); return objectValue.keys().asSequence().associateWith { objectValue.opt(it) } }
}
