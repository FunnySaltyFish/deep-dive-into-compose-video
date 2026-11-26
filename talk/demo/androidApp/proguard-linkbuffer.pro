# Switch the Compose runtime to the LinkBuffer SlotTable in an R8-optimized build.
# In minified builds, assigning ComposeRuntimeFlags.isLinkBufferComposerEnabled at runtime is a no-op:
# only this rule can turn it on (see ComposeRuntimeFlags.kt in compose runtime 1.13.0).
-assumevalues public class androidx.compose.runtime.ComposeRuntimeFlags {
    static boolean isLinkBufferComposerEnabled() return true;
}
