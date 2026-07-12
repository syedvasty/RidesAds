package com.ridesads.display

import android.app.Application
import androidx.room.Room
import androidx.work.*
import com.ridesads.common.*
import java.util.concurrent.TimeUnit

class DisplayApplication:Application(){
  lateinit var db:RidesAdsDatabase; lateinit var credentials:CredentialStore; lateinit var api:RidesAdsApi
  override fun onCreate(){ super.onCreate(); db=Room.databaseBuilder(this,RidesAdsDatabase::class.java,"ridesads-display.db").build(); credentials=CredentialStore(this); api=ApiFactory.create(BuildConfig.API_BASE_URL,credentials)
    WorkManager.getInstance(this).enqueueUniquePeriodicWork("display-sync",ExistingPeriodicWorkPolicy.UPDATE,PeriodicWorkRequestBuilder<DisplaySyncWorker>(15,TimeUnit.MINUTES).setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build())
  }
}
