plugins {
    id("com.android.application")
}

android {
    namespace = "com.mailwoman.direct"
    compileSdk = 37
    defaultConfig {
        applicationId = "com.mailwoman.direct"
        minSdk = 28
        targetSdk = 34
        versionCode = 1
        versionName = "26.19.0"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    // Reuse Mailwoman's existing adaptive launcher art, including themed icons.
    sourceSets["main"].res.directories.add("../../mobile/src-tauri/icons/android")
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
