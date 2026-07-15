package com.ridesads.driver

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class DriverUiState(val signedIn:Boolean=false,val loading:Boolean=false,val error:String?=null,val profile:Map<String,Any?>?=null,val sessions:Map<String,Any?>?=null,val earnings:Map<String,Any?>?=null,val notifications:List<Map<String,Any?>>=emptyList(),val tickets:List<Map<String,Any?>>=emptyList(),val devices:List<Map<String,Any?>>=emptyList())

class DriverViewModel(application:Application):AndroidViewModel(application){
  private val repository=DriverRepository(application);private val _state=MutableStateFlow(DriverUiState(signedIn=repository.signedIn));val state=_state.asStateFlow()
  fun login(email:String,password:String)=run { action { repository.login(email,password).getOrThrow();_state.value=_state.value.copy(signedIn=true);loadAll() } }
  fun logout()=action { repository.logout();_state.value=DriverUiState() }
  fun loadAll()=action { _state.value=_state.value.copy(profile=repository.profile(),sessions=repository.sessions(),earnings=repository.earnings(),notifications=repository.notifications(),tickets=repository.tickets(),devices=repository.devices()) }
  fun saveProfile(request:com.ridesads.common.DriverProfileRequest)=action { repository.saveProfile(request);loadAll() }
  fun uploadDocument(uri:Uri)=action { repository.uploadDocument(uri);loadAll() }
  fun submitVerification()=action { repository.submitVerification();loadAll() }
  fun startWork()=action { repository.startWork();loadAll() };fun stopWork()=action { repository.stopWork();loadAll() }
  fun startPassenger(deviceId:String)=action { repository.startPassenger(deviceId);loadAll() };fun endPassenger(id:String)=action { repository.endPassenger(id);loadAll() }
  fun pair(deviceId:String)=action { repository.createPairing(deviceId);loadAll() }
  fun ticket(subject:String,message:String)=action { repository.createTicket(subject,message);loadAll() }
  fun markNotificationRead(id:String)=action { repository.markNotificationRead(id);_state.value=_state.value.copy(notifications=_state.value.notifications.map{if(it["id"]?.toString()==id)it+mapOf("readAt" to "now") else it}) }
  private fun action(block:suspend()->Unit){viewModelScope.launch{_state.value=_state.value.copy(loading=true,error=null);runCatching{block()}.onFailure{_state.value=_state.value.copy(error=it.message?:"Request failed")};_state.value=_state.value.copy(loading=false)}}
}
