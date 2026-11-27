import org.jetbrains.kotlin.gradle.ExperimentalWasmDsl

/*
 * Compose for Web (Kotlin/Wasm) embeds for the slides. Same Compose compiler as the Android app.
 *   ./gradlew :web:wasmJsBrowserDistribution :webClassic:wasmJsBrowserDistribution
 * then `npm run labs` in talk/slides copies both bundles next to the deck.
 */
plugins {
    alias(libs.plugins.kotlinMultiplatform)
    alias(libs.plugins.composeMultiplatform)
    alias(libs.plugins.composeCompiler)
}

kotlin {
    @OptIn(ExperimentalWasmDsl::class)
    wasmJs {
        outputModuleName = "labs"
        browser { commonWebpackConfig { outputFileName = "labs.js" } }
        binaries.executable()
    }
    sourceSets {
        wasmJsMain {
            kotlin.srcDir("src/mode")
            dependencies {
                implementation(libs.compose.runtime)
                implementation(libs.compose.foundation)
                implementation(libs.compose.ui)
            }
        }
    }
}

composeCompiler {
    reportsDestination = layout.buildDirectory.dir("compose-reports")
}
