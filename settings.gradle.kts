pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS); repositories { google(); mavenCentral() } }
rootProject.name = "RidesAdsAndroid"
include(":common", ":driver", ":display")
project(":common").projectDir = file("apps/android-common")
project(":driver").projectDir = file("apps/driver-android")
project(":display").projectDir = file("apps/display-android")
