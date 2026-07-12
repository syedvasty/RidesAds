pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS); repositories { google(); mavenCentral() } }
rootProject.name = "RidesAdsAndroid"
include(":common", ":display", ":driver")
project(":common").projectDir = file("../apps/android-common")
project(":display").projectDir = file("../apps/display-android")
project(":driver").projectDir = file("../apps/driver-android")
