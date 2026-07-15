package com.ridesads.driver

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import com.ridesads.common.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okio.BufferedSink

class DriverRepository(context: Context) {
  private val app = context.applicationContext as DriverApplication
  private val api = app.api
  val signedIn get() = app.credentials.accessToken != null

  suspend fun login(email: String, password: String) = runCatching {
    val tokens = api.login(LoginRequest(email, password)); app.credentials.accessToken = tokens.accessToken; app.credentials.refreshToken = tokens.refreshToken
  }
  suspend fun logout() = runCatching { app.credentials.refreshToken?.let { api.logout(RefreshRequest(it)) } }.also { app.credentials.clearUserSession() }
  suspend fun refresh() = runCatching { val token=app.credentials.refreshToken ?: error("No refresh token"); val next=api.refresh(RefreshRequest(token));app.credentials.accessToken=next.accessToken;app.credentials.refreshToken=next.refreshToken }
  suspend fun profile() = api.driverProfile()
  suspend fun saveProfile(request: DriverProfileRequest) = api.updateDriver(request)
  suspend fun uploadDocument(uri: Uri, type: String = "DRIVER_LICENSE") {
    val resolver = app.contentResolver
    val mimeType = resolver.getType(uri) ?: error("The selected file type is unavailable")
    val supported = setOf("image/jpeg", "image/png", "application/pdf")
    require(mimeType in supported) { "Choose a JPEG, PNG, or PDF document" }
    var fileName = "driver-document"
    var size = -1L
    resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { cursor -> if (cursor.moveToFirst()) { fileName = cursor.getString(0) ?: fileName; size = cursor.getLong(1) } }
    require(size in 1..15_000_000) { "Document must be between 1 byte and 15 MB" }
    val registration = api.addDriverDocument(DriverDocumentRequest(type, fileName, mimeType, size.toInt()))
    val body = object : RequestBody() { override fun contentType() = mimeType.toMediaType(); override fun contentLength() = size; override fun writeTo(sink: BufferedSink) { resolver.openInputStream(uri)?.use { source -> sink.writeAll(okio.source(source)) } ?: error("Unable to read selected document") } }
    val request = Request.Builder().url(registration.upload.url).put(body).apply { registration.upload.headers.forEach { (name,value) -> header(name,value) } }.build()
    OkHttpClient().newCall(request).execute().use { response -> if (!response.isSuccessful) error("Private upload failed (${response.code})") }
    val documentId=registration.document["id"]?.toString()?:error("Document registration returned no id");api.completeDriverDocument(documentId)
  }
  suspend fun submitVerification() = api.submitDriverVerification()
  suspend fun devices() = api.driverDevices()
  suspend fun createPairing(deviceId:String) = api.createDriverPairing(PairingRequest(deviceId))
  suspend fun sessions() = api.driverSessions()
  suspend fun startWork() = api.startWork()
  suspend fun stopWork() = api.stopWork()
  suspend fun startPassenger(deviceId:String) = api.startPassenger(StartRideRequest(deviceId))
  suspend fun endPassenger(id:String) = api.endPassenger(id)
  suspend fun earnings() = api.driverEarnings()
  suspend fun notifications() = api.notifications()
  suspend fun markNotificationRead(id:String) = api.readNotification(id)
  suspend fun tickets() = api.supportTickets()
  suspend fun createTicket(subject:String,message:String) = api.createSupportTicket(SupportTicketRequest("TECHNICAL",subject,message))
}
