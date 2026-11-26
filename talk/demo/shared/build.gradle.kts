import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.kotlinMultiplatform)
    alias(libs.plugins.androidMultiplatformLibrary)
    alias(libs.plugins.composeMultiplatform)
    alias(libs.plugins.composeCompiler)
}

kotlin {
    listOf(
        iosArm64(),
        iosSimulatorArm64()
    ).forEach { iosTarget ->
        iosTarget.binaries.framework {
            baseName = "Shared"
            isStatic = true
        }
    }
    jvm()
    android {
       namespace = "com.fish.cmpdemo.shared"
       compileSdk = libs.versions.android.compileSdk.get().toInt()
       minSdk = libs.versions.android.minSdk.get().toInt()
       compilerOptions {
           jvmTarget = JvmTarget.JVM_11
       }
       withHostTest {
           isIncludeAndroidResources = true
       }
       withDeviceTestBuilder {
           sourceSetTreeName = "test"
       }.configure {
           instrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
       }
    }
    sourceSets {
        androidMain.dependencies {
            implementation(libs.compose.uiToolingPreview)
            implementation(libs.compose.uiTooling)
            implementation(libs.androidx.compose.runtime)
            implementation(libs.androidx.compose.ui)
            implementation(libs.androidx.compose.foundation)
        }
        commonMain.dependencies {
            implementation(libs.compose.runtime)
            implementation(libs.compose.foundation)
            implementation(libs.compose.ui)
            implementation(libs.compose.uiToolingPreview)
            // Plain Kotlin data layer, compiled WITHOUT the Compose compiler (like most real apps).
            implementation(project(":model"))
        }
        commonTest.dependencies {
            implementation(libs.kotlin.test)
        }
        getByName("androidDeviceTest").dependencies {
            implementation(libs.androidx.testRunner)
        }
    }
}

dependencies {
    androidRuntimeClasspath(libs.compose.uiTooling)
}
// -PstabilityConfig=true  → treat :model classes as stable via a stability configuration file
val useStabilityConfig = (findProperty("stabilityConfig") as String?)?.toBoolean() ?: false

composeCompiler {
    // Compiler reports for the talk: build/compose-reports/*-classes.txt, *-composables.txt
    reportsDestination = layout.buildDirectory.dir("compose-reports")
    metricsDestination = layout.buildDirectory.dir("compose-metrics")
    if (useStabilityConfig) {
        stabilityConfigurationFiles.add(rootProject.layout.projectDirectory.file("stability_config.conf"))
    }
}

// -PstrongSkipping=false → compile the labs with StrongSkipping OFF (pre Kotlin 2.0.20 behaviour).
// The Gradle DSL ComposeFeatureFlag.StrongSkipping is deprecated with ERROR level in Kotlin 2.4
// ("will be removed with Kotlin 2.5.0"), so use the raw compiler-plugin option.
val strongSkipping = (findProperty("strongSkipping") as String?)?.toBoolean() ?: true
if (!strongSkipping) {
    kotlin.compilerOptions.freeCompilerArgs.addAll(
        "-P", "plugin:androidx.compose.compiler.plugins.kotlin:featureFlag=-StrongSkipping",
    )
}
