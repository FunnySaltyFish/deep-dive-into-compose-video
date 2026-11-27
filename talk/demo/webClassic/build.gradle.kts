import org.jetbrains.kotlin.gradle.ExperimentalWasmDsl

/*
 * The very same embed sources as :web, compiled with Strong Skipping OFF
 * (the behaviour before Kotlin 2.0.20). Only the skip lab is meant to be used from this bundle.
 */
plugins {
    alias(libs.plugins.kotlinMultiplatform)
    alias(libs.plugins.composeMultiplatform)
    alias(libs.plugins.composeCompiler)
}

kotlin {
    @OptIn(ExperimentalWasmDsl::class)
    wasmJs {
        outputModuleName = "labsClassic"
        browser { commonWebpackConfig { outputFileName = "labs.js" } }
        binaries.executable()
    }
    sourceSets {
        wasmJsMain {
            kotlin.srcDir("../web/src/wasmJsMain/kotlin")
            kotlin.srcDir("src/mode")
            resources.srcDir("../web/src/wasmJsMain/resources")
            dependencies {
                implementation(libs.compose.runtime)
                implementation(libs.compose.foundation)
                implementation(libs.compose.ui)
            }
        }
    }
    // Gradle DSL ComposeFeatureFlag.StrongSkipping is an ERROR-level deprecation in Kotlin 2.4,
    // so turn it off with the raw compiler-plugin option.
    compilerOptions.freeCompilerArgs.addAll(
        "-P", "plugin:androidx.compose.compiler.plugins.kotlin:featureFlag=-StrongSkipping",
    )
}

composeCompiler {
    reportsDestination = layout.buildDirectory.dir("compose-reports")
}
