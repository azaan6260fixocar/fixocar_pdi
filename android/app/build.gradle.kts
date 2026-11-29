import com.android.build.api.dsl.ApplicationExtension
import java.io.FileInputStream
import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Safely load Android release signing properties from android/key.properties when present.
val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("key.properties")
val hasKeystoreProperties = keystorePropertiesFile.exists()

if (hasKeystoreProperties) {
    FileInputStream(keystorePropertiesFile).use { stream ->
        keystoreProperties.load(stream)
    }
}

fun requireSigningProperty(key: String): String? {
    val value = keystoreProperties.getProperty(key)?.trim()
    return if (value.isNullOrEmpty()) null else value
}

val releaseStoreFilePath = requireSigningProperty("storeFile")
val releaseStoreFile = releaseStoreFilePath?.let { file(it) }
val releaseStorePassword = requireSigningProperty("storePassword")
val releaseKeyAlias = requireSigningProperty("keyAlias")
val releaseKeyPassword = requireSigningProperty("keyPassword")

val isReleaseSigningConfigured = hasKeystoreProperties &&
    releaseStoreFile != null &&
    releaseStoreFile.exists() &&
    releaseStoreFile.length() > 0L &&
    releaseStorePassword != null &&
    releaseKeyAlias != null &&
    releaseKeyPassword != null

val allowCiDebugSigning = System.getenv("ALLOW_CI_DEBUG_SIGNING") == "true"

configure<ApplicationExtension> {
    namespace = "com.baycheck.pdi"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "com.baycheck.pdi"
        minSdk = 24
        targetSdk = flutter.targetSdkVersion
        // Driven by pubspec.yaml `version: 1.0.0+1` and overridable via
        // `--build-name` and `--build-number` in Flutter CLI / CI builds.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (isReleaseSigningConfigured) {
            create("release") {
                storeFile = releaseStoreFile
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
            }
        }
    }

    buildTypes {
        getByName("debug") {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }

        getByName("release") {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = if (isReleaseSigningConfigured) {
                signingConfigs.getByName("release")
            } else {
                // Guard against accidentally shipping an unsigned or debug-signed release in CI
                if (System.getenv("CI") == "true" && !allowCiDebugSigning) {
                    throw GradleException(
                        "Missing android/key.properties or valid keystore for CI release build. " +
                            "Provide signing secrets before building release artifacts."
                    )
                }
                signingConfigs.getByName("debug")
            }
        }
    }

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

flutter {
    source = "../.."
}
