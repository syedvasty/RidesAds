plugins { id("com.android.application"); id("org.jetbrains.kotlin.android"); id("org.jetbrains.kotlin.plugin.compose") }

val releaseStoreFile = System.getenv("RIDESADS_ANDROID_KEYSTORE_PATH")
val releaseStorePassword = System.getenv("RIDESADS_ANDROID_KEYSTORE_PASSWORD")
val releaseKeyAlias = System.getenv("RIDESADS_ANDROID_KEY_ALIAS")
val releaseKeyPassword = System.getenv("RIDESADS_ANDROID_KEY_PASSWORD")

android {
  namespace = "com.ridesads.driver"; compileSdk = 35
  defaultConfig { applicationId = "com.ridesads.driver"; minSdk = 26; targetSdk = 35; versionCode = 10000; versionName = "1.0.0"; testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner" }
  flavorDimensions += "environment"
  productFlavors {
    create("staging") { dimension = "environment"; applicationIdSuffix = ".staging"; versionNameSuffix = "-staging"; buildConfigField("String","API_BASE_URL","\"${providers.gradleProperty("RIDESADS_STAGING_API_BASE_URL").orElse("https://staging-api.ridesads.invalid/").get()}\"") }
    create("production") { dimension = "environment"; buildConfigField("String","API_BASE_URL","\"${providers.gradleProperty("RIDESADS_API_BASE_URL").orElse("https://api.ridesads.invalid/").get()}\"") }
  }
  signingConfigs { if (releaseStoreFile != null && releaseStorePassword != null && releaseKeyAlias != null && releaseKeyPassword != null) create("release") { storeFile = file(releaseStoreFile); storePassword = releaseStorePassword; keyAlias = releaseKeyAlias; keyPassword = releaseKeyPassword } }
  buildTypes { getByName("release") { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"),"proguard-rules.pro"); signingConfig = signingConfigs.findByName("release") } }
  buildFeatures { compose = true; buildConfig = true }
  compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
  kotlinOptions { jvmTarget = "17" }
}
dependencies {
  implementation(project(":common")); implementation("androidx.core:core-ktx:1.15.0"); implementation("androidx.activity:activity-compose:1.10.1")
  implementation(platform("androidx.compose:compose-bom:2025.02.00")); implementation("androidx.compose.material3:material3"); implementation("androidx.compose.ui:ui"); implementation("androidx.compose.ui:ui-tooling-preview"); debugImplementation("androidx.compose.ui:ui-tooling")
  implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7"); implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7"); implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0")
  implementation("androidx.work:work-runtime-ktx:2.10.0"); implementation("androidx.security:security-crypto:1.1.0-alpha06")
  testImplementation("junit:junit:4.13.2")
}
