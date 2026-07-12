package com.ridesads.driver

import android.app.Application
import com.ridesads.common.ApiFactory
import com.ridesads.common.CredentialStore

class DriverApplication : Application() {
  lateinit var credentials: CredentialStore
  val api by lazy { ApiFactory.create(BuildConfig.API_BASE_URL, credentials) }
  override fun onCreate() { super.onCreate(); credentials = CredentialStore(this) }
}
