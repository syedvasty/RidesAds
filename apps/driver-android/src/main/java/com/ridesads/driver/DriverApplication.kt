package com.ridesads.driver

import android.app.Application
import com.ridesads.common.ApiFactory
import com.ridesads.common.CredentialStore
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

class DriverApplication : Application() {
  lateinit var credentials: CredentialStore
  val api by lazy { ApiFactory.create(BuildConfig.API_BASE_URL, credentials) }
  override fun onCreate() { super.onCreate(); credentials = CredentialStore(this);createDriverNotificationChannel(this);val work=PeriodicWorkRequestBuilder<NotificationSyncWorker>(15,TimeUnit.MINUTES).setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build();WorkManager.getInstance(this).enqueueUniquePeriodicWork("driver-notification-sync",ExistingPeriodicWorkPolicy.UPDATE,work) }
}
