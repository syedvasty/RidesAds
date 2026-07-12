package com.ridesads.driver
import org.junit.Assert.assertTrue
import org.junit.Test
class CredentialPolicyTest { @Test fun productionBaseUrlUsesTls(){ assertTrue(BuildConfig.API_BASE_URL.startsWith("https://")) } }
