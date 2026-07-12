package com.ridesads.display

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.google.android.gms.location.LocationServices
import kotlinx.coroutines.tasks.await

class DisplaySyncWorker(context:Context,params:WorkerParameters):CoroutineWorker(context,params){
  override suspend fun doWork():Result = runCatching { val app=applicationContext as DisplayApplication; if(app.credentials.deviceToken==null)return Result.success(); val location=runCatching { LocationServices.getFusedLocationProviderClient(applicationContext).lastLocation.await() }.getOrNull(); val repo=DisplayRepository(applicationContext); repo.heartbeat(location);repo.sync(location?.latitude?:41.8781,location?.longitude?:-87.6298,location?.accuracy?.toDouble()); repo.flush(); Result.success() }.getOrElse { Result.retry() }
}
