package com.ridesads.driver

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters

const val DRIVER_NOTIFICATION_CHANNEL = "driver_updates"

fun createDriverNotificationChannel(context: Context) {
  val manager = context.getSystemService(NotificationManager::class.java)
  manager.createNotificationChannel(NotificationChannel(DRIVER_NOTIFICATION_CHANNEL,"Driver updates",NotificationManager.IMPORTANCE_DEFAULT).apply { description="Verification, session, device, and payout updates" })
}

class NotificationSyncWorker(context:Context,params:WorkerParameters):CoroutineWorker(context,params){
  override suspend fun doWork():Result{
    val app=applicationContext as DriverApplication
    if(app.credentials.accessToken==null)return Result.success()
    return runCatching{
      val known=applicationContext.getSharedPreferences("ridesads-notifications",Context.MODE_PRIVATE).getStringSet("shown",emptySet())!!.toMutableSet()
      val pending=app.api.notifications().filter{it["readAt"]==null}.filter{it["id"]?.toString() !in known}.take(20)
      if(ContextCompat.checkSelfPermission(applicationContext,Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED){
        pending.forEach{item->val id=item["id"]?.toString()?:return@forEach;val intent=PendingIntent.getActivity(applicationContext,id.hashCode(),Intent(applicationContext,MainActivity::class.java).putExtra("notification_id",id),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE);val notification=NotificationCompat.Builder(applicationContext,DRIVER_NOTIFICATION_CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(item["type"]?.toString()?.replace('_',' ')?:"RidesAds update").setContentText(item["payload"]?.toString()?.take(160)?:"Open RidesAds Driver for details").setContentIntent(intent).setAutoCancel(true).build();NotificationManagerCompat.from(applicationContext).notify(id.hashCode(),notification);known+=id}
      }
      applicationContext.getSharedPreferences("ridesads-notifications",Context.MODE_PRIVATE).edit().putStringSet("shown",known.takeLast(200).toSet()).apply();Result.success()
    }.getOrElse{Result.retry()}
  }
}
