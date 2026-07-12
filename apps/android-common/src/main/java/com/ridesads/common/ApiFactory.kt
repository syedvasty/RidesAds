package com.ridesads.common

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory

class CredentialStore(context:Context) {
  private val prefs=EncryptedSharedPreferences.create(context,"ridesads-device",MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
  var deviceToken:String? get()=prefs.getString("device_token",null); set(value)=prefs.edit().putString("device_token",value).apply()
  var deviceId:String? get()=prefs.getString("device_id",null); set(value)=prefs.edit().putString("device_id",value).apply()
  var accessToken:String? get()=prefs.getString("access_token",null); set(value)=prefs.edit().putString("access_token",value).apply()
  var refreshToken:String? get()=prefs.getString("refresh_token",null); set(value)=prefs.edit().putString("refresh_token",value).apply()
  fun clearUserSession(){prefs.edit().remove("access_token").remove("refresh_token").apply()}
}
object ApiFactory {
  fun create(baseUrl:String,credentials:CredentialStore):RidesAdsApi {
    val client=OkHttpClient.Builder().addInterceptor { chain -> chain.proceed(chain.request().newBuilder().apply { credentials.accessToken?.let { header("Authorization","Bearer $it") } ?: credentials.deviceToken?.let { header("Authorization","Device $it") } }.build()) }.build()
    val moshi=Moshi.Builder().add(KotlinJsonAdapterFactory()).build()
    return Retrofit.Builder().baseUrl(baseUrl).client(client).addConverterFactory(MoshiConverterFactory.create(moshi)).build().create(RidesAdsApi::class.java)
  }
}
